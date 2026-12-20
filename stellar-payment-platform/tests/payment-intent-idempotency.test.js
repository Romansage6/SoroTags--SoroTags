'use strict';

const express = require('express');
const request = require('supertest');

const mockPaymentIntent = {
  create: jest.fn(),
  findUnique: jest.fn(),
  updateMany: jest.fn(),
};

const mockPrisma = {
  paymentIntent: mockPaymentIntent,
  $transaction: jest.fn(async (arg) =>
    typeof arg === 'function' ? arg(mockPrisma) : Promise.all(arg)
  ),
};

jest.mock('@stellar/stellar-sdk', () => ({
  StrKey: {
    isValidEd25519PublicKey: (key) => typeof key === 'string' && /^G[A-Z2-7]{55}$/.test(key),
  },
}));

jest.mock('../prismaClient', () => ({
  prisma: mockPrisma,
}));

const paymentRoutes = require('../src/routes/v1/paymentRoutes');
const { buildErrorHandler } = require('../src/middleware/errorHandler');

const FROM_KEY = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
const TO_KEY = 'GBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';

function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/v1', paymentRoutes(null));
  app.use(buildErrorHandler({ isPrismaConnectionError: () => false }));
  return app;
}

describe('Payment intent creation idempotency keys (#233)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('replays the original 201 response via Idempotency-Key without creating duplicate intents', async () => {
    const app = buildTestApp();
    mockPaymentIntent.create.mockResolvedValueOnce({
      id: 'pi_idem_1',
      externalId: 'ext_1',
      status: 'pending',
    });

    const payload = {
      external_id: 'ext_1',
      from: FROM_KEY,
      to: TO_KEY,
      amount: '25.00',
      asset: 'XLM',
    };

    const first = await request(app)
      .post('/v1/payments')
      .set('Idempotency-Key', 'idem-key-001')
      .send(payload);

    expect(first.status).toBe(201);
    expect(first.body).toEqual({
      ok: true,
      data: { id: 'pi_idem_1', external_id: 'ext_1', status: 'pending' },
    });
    expect(first.headers['x-idempotent-replay']).toBeUndefined();

    // Retry with identical key (even with reordered JSON keys) replays cached response
    const replay = await request(app)
      .post('/v1/payments')
      .set('Idempotency-Key', 'idem-key-001')
      .send({
        asset: 'XLM',
        amount: '25.00',
        to: TO_KEY,
        from: FROM_KEY,
        external_id: 'ext_1',
      });

    expect(replay.status).toBe(201);
    expect(replay.headers['x-idempotent-replay']).toBe('true');
    expect(replay.body).toEqual(first.body);
    expect(mockPaymentIntent.create).toHaveBeenCalledTimes(1);
  });

  it('returns 409 CONFLICT when the same idempotency key is reused with a different payload', async () => {
    const app = buildTestApp();
    mockPaymentIntent.create.mockResolvedValueOnce({
      id: 'pi_idem_2',
      externalId: 'ext_2',
      status: 'pending',
    });

    const first = await request(app)
      .post('/v1/payments')
      .set('X-Idempotency-Key', 'idem-key-002')
      .send({
        external_id: 'ext_2',
        from: FROM_KEY,
        to: TO_KEY,
        amount: '10.00',
      });
    expect(first.status).toBe(201);

    const conflict = await request(app)
      .post('/v1/payments')
      .set('X-Idempotency-Key', 'idem-key-002')
      .send({
        external_id: 'ext_2',
        from: FROM_KEY,
        to: TO_KEY,
        amount: '99.00',
      });

    expect(conflict.status).toBe(409);
    expect(mockPaymentIntent.create).toHaveBeenCalledTimes(1);
  });

  it('protects POST /v1/payments/bulk against duplicate retries without double-wrapping middleware', async () => {
    const app = buildTestApp();
    mockPaymentIntent.create.mockResolvedValueOnce({ id: 'pi_bulk_1', externalId: 'b1' });

    const bulkPayload = [{ external_id: 'b1', from: FROM_KEY, to: TO_KEY, amount: '5.00' }];

    const res1 = await request(app)
      .post('/v1/payments/bulk')
      .set('Idempotency-Key', 'bulk-idem-1')
      .send(bulkPayload);
    expect(res1.status).toBe(201);

    const res2 = await request(app)
      .post('/v1/payments/bulk')
      .set('Idempotency-Key', 'bulk-idem-1')
      .send(bulkPayload);
    expect(res2.status).toBe(201);
    expect(res2.headers['x-idempotent-replay']).toBe('true');
    expect(res2.body).toEqual(res1.body);
    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('rejects conflicting Idempotency-Key and X-Idempotency-Key headers with 400', async () => {
    const app = buildTestApp();
    const res = await request(app)
      .post('/v1/payments')
      .set('Idempotency-Key', 'key-a')
      .set('X-Idempotency-Key', 'key-b')
      .send({ from: FROM_KEY, to: TO_KEY, amount: '1.00' });

    expect(res.status).toBe(400);
    expect(mockPaymentIntent.create).not.toHaveBeenCalled();
  });
});
