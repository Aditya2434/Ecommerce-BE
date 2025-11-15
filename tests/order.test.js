const request = require('supertest');
const app = require('../src/app');
const { User, Category, Product, Cart, CartItem, Order, OrderItem } = require('../src/models');
describe('Order Tests', () => {
  let adminToken;
  let customerToken;
  let categoryId;
  let productId;
  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'admin@test.com',
        password: 'admin123',
        role: 'admin'
      });
    adminToken = adminRes.body.token;
    const customerRes = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'customer@test.com',
        password: 'customer123',
        role: 'customer'
      });
    customerToken = customerRes.body.token;
    const categoryRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Electronics',
        description: 'Electronic devices'
      });
    categoryId = categoryRes.body.category.id;
    const productRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Laptop',
        description: 'High-performance laptop',
        price: 999.99,
        stock: 50,
        categoryId: categoryId
      });
    productId = productRes.body.product.id;
  });
  beforeEach(async () => {
    await OrderItem.destroy({ where: {}, truncate: true, cascade: true });
    await Order.destroy({ where: {}, truncate: true, cascade: true });
    await CartItem.destroy({ where: {}, truncate: true, cascade: true });
    await Cart.destroy({ where: {}, truncate: true, cascade: true });
    await Product.update({ stock: 50 }, { where: { id: productId } });
  });
  describe('POST /api/orders', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
    });
    it('should create order from cart', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddress: '123 Main St, City, Country'
        });
      expect(response.status).toBe(201);
      expect(response.body.order.totalAmount).toBe('1999.98');
      expect(response.body.order.status).toBe('pending');
      expect(response.body.order.OrderItems).toHaveLength(1);
      expect(response.body.order.OrderItems[0].quantity).toBe(2);
    });
    it('should clear cart after order', async () => {
      await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      const cartRes = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(cartRes.body.cart.CartItems).toHaveLength(0);
    });
    it('should update product stock after order', async () => {
      await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      const productRes = await request(app)
        .get(`/api/products/${productId}`);
      expect(productRes.body.product.stock).toBe(48);
    });
    it('should not create order with empty cart', async () => {
      await CartItem.destroy({ where: {} });
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Cart is empty');
    });
    it('should not create order with insufficient stock', async () => {
      await Product.update({ stock: 1 }, { where: { id: productId } });
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Insufficient stock');
    });
  });
  describe('GET /api/orders', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
      await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
    });
    it('should get user orders', async () => {
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(200);
      expect(response.body.count).toBe(1);
      expect(response.body.orders).toHaveLength(1);
    });
    it('should return empty array for user with no orders', async () => {
      const newCustomerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newcustomer@test.com',
          password: 'customer123',
          role: 'customer'
        });
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${newCustomerRes.body.token}`);
      expect(response.status).toBe(200);
      expect(response.body.count).toBe(0);
    });
  });
  describe('GET /api/orders/:id', () => {
    let orderId;
    beforeEach(async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
      const orderRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      orderId = orderRes.body.order.id;
    });
    it('should get order by id', async () => {
      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(200);
      expect(response.body.order.id).toBe(orderId);
    });
    it('should not get another user order', async () => {
      const otherCustomerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'other@test.com',
          password: 'customer123',
          role: 'customer'
        });
      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${otherCustomerRes.body.token}`);
      expect(response.status).toBe(404);
    });
  });
  describe('Persistent Order Pricing', () => {
    it('should maintain price when product price changes after order', async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 1
        });
      const orderRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);
      const originalPrice = orderRes.body.order.OrderItems[0].priceAtOrder;
      expect(originalPrice).toBe('999.99');
      await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          price: 1299.99
        });
      const getOrderRes = await request(app)
        .get(`/api/orders/${orderRes.body.order.id}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(getOrderRes.body.order.OrderItems[0].priceAtOrder).toBe('999.99');
      expect(getOrderRes.body.order.totalAmount).toBe('999.99');
    });
  });
});
