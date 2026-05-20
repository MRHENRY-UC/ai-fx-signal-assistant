// ============================================================
// Signals API Tests
// ============================================================
import request from 'supertest';
import app from '../app';
import { prisma } from '../common/prisma';

let authToken: string;
let userId: string;
let signalId: string;

beforeAll(async () => {
  // Register + login a test user
  const email = `signals-test-${Date.now()}@test-fx.com`;
  const reg = await request(app)
    .post('/auth/register')
    .send({ email, password: 'Test1234!', name: 'Signal Tester' });

  authToken = reg.body.data.accessToken;
  userId    = reg.body.data.user.id;

  // Create a test signal directly in DB
  const signal = await prisma.signal.create({
    data: {
      userId,
      pair:           'EUR_USD',
      timeframe:      'H1',
      strategy:       'BREAKOUT',
      direction:      'BUY',
      entry:          1.08520,
      stopLoss:       1.08200,
      takeProfit:     1.09160,
      rrRatio:        2.0,
      indicators:     { rsi: 58.3, atr: 0.00085 },
      reasons:        ['Test reason'],
      confidenceScore: 72.5,
      riskLevel:      'MEDIUM',
      status:         'NEW',
      aiExplanation:  'Test explanation',
      disclaimer:     'Test disclaimer',
      modelVersion:   '1.0.0',
      expiresAt:      new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  signalId = signal.id;
});

afterAll(async () => {
  await prisma.journalEntry.deleteMany({ where: { userId } });
  await prisma.signal.deleteMany({ where: { userId } });
  await prisma.userSettings.deleteMany({ where: { userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

describe('GET /signals', () => {
  it('should return signals list', async () => {
    const res = await request(app)
      .get('/signals')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toBeDefined();
  });

  it('should filter by pair', async () => {
    const res = await request(app)
      .get('/signals?pair=EUR_USD')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    res.body.data.forEach((s: any) => {
      expect(s.pair).toBe('EUR_USD');
    });
  });

  it('should filter by status', async () => {
    const res = await request(app)
      .get('/signals?status=NEW')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    res.body.data.forEach((s: any) => {
      expect(s.status).toBe('NEW');
    });
  });

  it('should require auth', async () => {
    const res = await request(app).get('/signals');
    expect(res.status).toBe(401);
  });
});

describe('GET /signals/:id', () => {
  it('should return signal by id', async () => {
    const res = await request(app)
      .get(`/signals/${signalId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(signalId);
    expect(res.body.data.pair).toBe('EUR_USD');
    expect(res.body.data.disclaimer).toBeDefined();
  });

  it('should return 404 for unknown id', async () => {
    const res = await request(app)
      .get('/signals/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });
});

describe('POST /signals/:id/confirm', () => {
  it('should confirm a NEW signal', async () => {
    const res = await request(app)
      .post(`/signals/${signalId}/confirm`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ note: 'Looks good' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CONFIRMED');
  });

  it('should reject confirming already-confirmed signal', async () => {
    const res = await request(app)
      .post(`/signals/${signalId}/confirm`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(400);
  });
});

describe('GET /journal', () => {
  it('should return journal entries', async () => {
    const res = await request(app)
      .get('/journal')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].action).toBe('CONFIRMED');
  });
});