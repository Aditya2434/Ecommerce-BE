const request = require('supertest');
const app = require('../src/app');
const { User, Category } = require('../src/models');
describe('Category Tests', () => {
  let adminToken;
  let customerToken;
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
  });
  beforeEach(async () => {
    await Category.destroy({ where: {}, truncate: true, cascade: true });
  });
  describe('POST /api/categories', () => {
    it('should create category as admin', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics',
          description: 'Electronic devices'
        });
      expect(response.status).toBe(201);
      expect(response.body.category.name).toBe('Electronics');
    });
    it('should not create category as customer', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Electronics',
          description: 'Electronic devices'
        });
      expect(response.status).toBe(403);
    });
    it('should not create category without authentication', async () => {
      const response = await request(app)
        .post('/api/categories')
        .send({
          name: 'Electronics',
          description: 'Electronic devices'
        });
      expect(response.status).toBe(401);
    });
    it('should not create duplicate category name', async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics',
          description: 'Electronic devices'
        });
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics',
          description: 'Different description'
        });
      expect(response.status).toBe(400);
    });
  });
  describe('GET /api/categories', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Electronics', description: 'Electronic devices' });
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Clothing', description: 'Apparel' });
    });
    it('should get all categories', async () => {
      const response = await request(app)
        .get('/api/categories');
      expect(response.status).toBe(200);
      expect(response.body.count).toBe(2);
      expect(response.body.categories).toHaveLength(2);
    });
  });
  describe('GET /api/categories/:id', () => {
    let categoryId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Electronics', description: 'Electronic devices' });
      categoryId = res.body.category.id;
    });
    it('should get category by id', async () => {
      const response = await request(app)
        .get(`/api/categories/${categoryId}`);
      expect(response.status).toBe(200);
      expect(response.body.category.name).toBe('Electronics');
    });
    it('should return 404 for non-existent category', async () => {
      const response = await request(app)
        .get('/api/categories/9999');
      expect(response.status).toBe(404);
    });
  });
  describe('PUT /api/categories/:id', () => {
    let categoryId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Electronics', description: 'Electronic devices' });
      categoryId = res.body.category.id;
    });
    it('should update category as admin', async () => {
      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Electronics',
          description: 'Updated description'
        });
      expect(response.status).toBe(200);
      expect(response.body.category.name).toBe('Updated Electronics');
    });
    it('should not update category as customer', async () => {
      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Updated Electronics'
        });
      expect(response.status).toBe(403);
    });
  });
  describe('DELETE /api/categories/:id', () => {
    let categoryId;
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Electronics', description: 'Electronic devices' });
      categoryId = res.body.category.id;
    });
    it('should delete category as admin', async () => {
      const response = await request(app)
        .delete(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(response.status).toBe(200);
      const getResponse = await request(app)
        .get(`/api/categories/${categoryId}`);
      expect(getResponse.status).toBe(404);
    });
    it('should not delete category as customer', async () => {
      const response = await request(app)
        .delete(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(response.status).toBe(403);
    });
  });
});
