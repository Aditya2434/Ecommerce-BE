const request = require('supertest');
const app = require('../src/app');
const { User, Category, Product, Cart, CartItem } = require('../src/models');
describe('Cart Tests', () => {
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
    await CartItem.destroy({ where: {}, truncate: true, cascade: true });
    await Cart.destroy({ where: {}, truncate: true, cascade: true });
  });
  describe('POST /api/cart', () => {
    it('should add product to cart as customer', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
      expect(response.status).toBe(200);
      expect(response.body.cart.CartItems).toHaveLength(1);
      expect(response.body.cart.CartItems[0].quantity).toBe(2);
      expect(response.body.cart.CartItems[0].priceAtAdd).toBe('999.99');
    });
    it('should not add product to cart as admin', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
      expect(response.status).toBe(403);
    });
    it('should not add product with insufficient stock', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 100
        });
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Insufficient stock');
    });
    it('should update quantity if product already in cart', async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 3
        });
      expect(response.status).toBe(200);
      expect(response.body.cart.CartItems[0].quantity).toBe(5);
    });
  });
  describe('GET /api/cart', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
    });
    it('should get user cart', async () => {
      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(200);
      expect(response.body.cart.CartItems).toHaveLength(1);
      expect(response.body.total).toBe('1999.98');
    });
    it('should return empty cart for new user', async () => {
      const newCustomerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newcustomer@test.com',
          password: 'customer123',
          role: 'customer'
        });
      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${newCustomerRes.body.token}`);
      expect(response.status).toBe(200);
      expect(response.body.cart.CartItems).toHaveLength(0);
      expect(response.body.total).toBe('0.00');
    });
  });
  describe('DELETE /api/cart/:itemId', () => {
    let cartItemId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 2
        });
      cartItemId = res.body.cart.CartItems[0].id;
    });
    it('should remove item from cart', async () => {
      const response = await request(app)
        .delete(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(200);
      expect(response.body.cart.CartItems).toHaveLength(0);
    });
    it('should not remove item from another user cart', async () => {
      const otherCustomerRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'other@test.com',
          password: 'customer123',
          role: 'customer'
        });
      const response = await request(app)
        .delete(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${otherCustomerRes.body.token}`);
      expect(response.status).toBe(404);
    });
  });
  describe('Persistent Cart Pricing', () => {
    it('should maintain price when product price changes', async () => {
      const addRes = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId: productId,
          quantity: 1
        });
      const originalPrice = addRes.body.cart.CartItems[0].priceAtAdd;
      expect(originalPrice).toBe('999.99');
      await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          price: 1299.99
        });
      const cartRes = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(cartRes.body.cart.CartItems[0].priceAtAdd).toBe('999.99');
      expect(cartRes.body.total).toBe('999.99');
    });
  });
});
