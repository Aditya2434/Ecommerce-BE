const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models');
describe('Authentication Tests', () => {
  beforeEach(async () => {
    await User.destroy({ where: {}, truncate: true, cascade: true });
  });
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          firstName: 'Test',
          lastName: 'User'
        });
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe('test@example.com');
      expect(response.body.user.role).toBe('customer');
    });
    it('should register an admin user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'admin@example.com',
          password: 'admin123',
          role: 'admin'
        });
      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('admin');
    });
    it('should not register with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'password123'
        });
      expect(response.status).toBe(400);
    });
    it('should not register with short password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: '123'
        });
      expect(response.status).toBe(400);
    });
    it('should not register duplicate email', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password456'
        });
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('already registered');
    });
  });
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });
    });
    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe('test@example.com');
    });
    it('should not login with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'password123'
        });
      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Invalid credentials');
    });
    it('should not login with invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        });
      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Invalid credentials');
    });
  });
  describe('GET /api/auth/profile', () => {
    let token;
    beforeEach(async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });
      token = response.body.token;
    });
    it('should get user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe('test@example.com');
    });
    it('should not get profile without token', async () => {
      const response = await request(app)
        .get('/api/auth/profile');
      expect(response.status).toBe(401);
    });
    it('should not get profile with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalidtoken');
      expect(response.status).toBe(403);
    });
  });
});
