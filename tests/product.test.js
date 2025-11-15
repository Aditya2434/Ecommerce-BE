const request = require('supertest');
const app = require('../src/app');
const { User, Category, Product } = require('../src/models');
describe('Product Tests', () => {
  let adminToken;
  let customerToken;
  let categoryId;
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
  });
  beforeEach(async () => {
    await Product.destroy({ where: {}, truncate: true, cascade: true });
  });
  describe('POST /api/products', () => {
    it('should create product as admin', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: categoryId
        });
      expect(response.status).toBe(201);
      expect(response.body.product.name).toBe('Laptop');
      expect(response.body.product.price).toBe('999.99');
    });
    it('should not create product as customer', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: categoryId
        });
      expect(response.status).toBe(403);
    });
    it('should not create product with invalid category', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: 9999
        });
      expect(response.status).toBe(404);
      expect(response.body.error).toContain('Category not found');
    });
    it('should not create product with negative price', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          price: -10,
          stock: 50,
          categoryId: categoryId
        });
      expect(response.status).toBe(400);
    });
  });
  describe('GET /api/products', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: categoryId
        });
      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Smartphone',
          description: 'Latest smartphone',
          price: 499.99,
          stock: 100,
          categoryId: categoryId
        });
    });
    it('should get all products', async () => {
      const response = await request(app)
        .get('/api/products');
      expect(response.status).toBe(200);
      expect(response.body.totalProducts).toBe(2);
      expect(response.body.products).toHaveLength(2);
    });
    it('should filter products by price range', async () => {
      const response = await request(app)
        .get('/api/products')
        .query({ minPrice: 500, maxPrice: 1000 });
      expect(response.status).toBe(200);
      expect(response.body.products).toHaveLength(1);
      expect(response.body.products[0].name).toBe('Laptop');
    });
    it('should filter products by category', async () => {
      const response = await request(app)
        .get('/api/products')
        .query({ categoryId: categoryId });
      expect(response.status).toBe(200);
      expect(response.body.totalProducts).toBe(2);
    });
    it('should search products by name', async () => {
      const response = await request(app)
        .get('/api/products')
        .query({ search: 'laptop' });
      expect(response.status).toBe(200);
      expect(response.body.products).toHaveLength(1);
      expect(response.body.products[0].name).toBe('Laptop');
    });
    it('should paginate products', async () => {
      const response = await request(app)
        .get('/api/products')
        .query({ page: 1, limit: 1 });
      expect(response.status).toBe(200);
      expect(response.body.products).toHaveLength(1);
      expect(response.body.page).toBe(1);
      expect(response.body.totalPages).toBe(2);
    });
  });
  describe('GET /api/products/:id', () => {
    let productId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: categoryId
        });
      productId = res.body.product.id;
    });
    it('should get product by id', async () => {
      const response = await request(app)
        .get(`/api/products/${productId}`);
      expect(response.status).toBe(200);
      expect(response.body.product.name).toBe('Laptop');
    });
    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .get('/api/products/9999');
      expect(response.status).toBe(404);
    });
  });
  describe('PUT /api/products/:id', () => {
    let productId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: categoryId
        });
      productId = res.body.product.id;
    });
    it('should update product as admin', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Laptop',
          price: 1099.99
        });
      expect(response.status).toBe(200);
      expect(response.body.product.name).toBe('Updated Laptop');
      expect(response.body.product.price).toBe('1099.99');
    });
    it('should not update product as customer', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Updated Laptop'
        });
      expect(response.status).toBe(403);
    });
  });
  describe('DELETE /api/products/:id', () => {
    let productId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop',
          description: 'High-performance laptop',
          price: 999.99,
          stock: 50,
          categoryId: categoryId
        });
      productId = res.body.product.id;
    });
    it('should delete product as admin', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(response.status).toBe(200);
      const getResponse = await request(app)
        .get(`/api/products/${productId}`);
      expect(getResponse.status).toBe(404);
    });
    it('should not delete product as customer', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(403);
    });
  });
});
