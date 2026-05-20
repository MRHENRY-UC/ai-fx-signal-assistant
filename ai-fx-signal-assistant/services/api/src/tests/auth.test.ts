// ============================================================
// Auth API Tests
// ============================================================
import request from 'supertest';
import app from '../app';
import { prisma } from '../common/prisma';

// Clean up test users after tests
afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { contains: '@test-fx.com' } },
  });
  await prisma.$disconnect();
});

describe('POST /auth/register', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({
        email: `user-${Date.now()}@test-fx.com`,
        password: 'Test1234!',
        name: 'Test User',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBeDefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('should reject weak password', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'weak@test-fx.com', password: 'weak' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should reject invalid email', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'not-an-email', password: 'Test1234!' });

    expect(res.status).toBe(400);
  });

  it('should reject duplicate email', async () => {
    const email = `dup-${Date.now()}@test-fx.com`;
    await request(app)
      .post('/auth/register')
      .send({ email, password: 'Test1234!' });

    const res = await request(app)
      .post('/auth/register')
      .send({ email, password: 'Test1234!' });

    expect(res.status).toBe(409);
  });
});

describe('POST /auth/login', () => {
  const testEmail = `login-${Date.now()}@test-fx.com`;

  beforeAll(async () => {
    await request(app)
      .post('/auth/register')
      .send({ email: testEmail, password: 'Test1234!' });
  });

  it('should login with valid credentials', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: testEmail, password: 'Test1234!' });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('should reject wrong password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: testEmail, password: 'WrongPass1!' });

    expect(res.status).toBe(401);
  });

  it('should reject unknown email', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'nobody@test-fx.com', password: 'Test1234!' });

    expect(res.status).toBe(401);
  });
});

describe('GET /me', () => {
  let token: string;

  beforeAll(async () => {
    const email = `me-${Date.now()}@test-fx.com`;
    const res = await request(app)
      .post('/auth/register')
      .send({ email, password: 'Test1234!' });
    token = res.body.data.accessToken;
  });

  it('should return current user', async () => {
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBeDefined();
  });

  it('should reject missing token', async () => {
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(401);
  });

  it('should reject invalid token', async () => {
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(res.status).toBe(401);
  });
});