'use strict';

const express = require('express');
const request = require('supertest');

jest.mock('@stellar/stellar-sdk', () => ({
  StrKey: {
    isValidEd25519PublicKey: () => true,
  },
  Keypair: {
    fromPublicKey: () => ({ verify: () => true }),
  },
  Horizon: { Server: jest.fn() },
}));

jest.mock('../src/db', () => ({
  poolRun: jest.fn(),
  poolAll: jest.fn(),
  poolGet: jest.fn(),
}));

const webhookStore = [];
const mockPrisma = {
  webhook: {
    findMany: jest.fn(async ({ where, take, cursor, skip }) => {
      let rows = webhookStore
        .filter((w) => w.username === where.username)
        .sort((a, b) => {
          const dt = b.createdAt.getTime() - a.createdAt.getTime();
          if (dt !== 0) return dt;
          return b.id.localeCompare(a.id);
        });

      if (cursor?.id) {
        const idx = rows.findIndex((r) => r.id === cursor.id);
        rows = idx >= 0 ? rows.slice(idx + (skip || 0)) : [];
      }
      if (typeof take === 'number') {
        rows = rows.slice(0, take);
      }
      return rows;
    }),
  },
};

jest.mock('../prismaClient', () => ({
  prisma: mockPrisma,
}));

const webhookRoutes = require('../src/routes/v1/webhookRoutes');
const { buildErrorHandler } = require('../src/middleware/errorHandler');

function buildApp(apiKeyOwner = null) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    if (apiKeyOwner) {
      req.apiKey = { id: `key-${apiKeyOwner}`, ownerId: apiKeyOwner };
    }
    next();
  });
  app.use('/v1', webhookRoutes(null));
  app.use(buildErrorHandler({ isPrismaConnectionError: () => false }));
  return app;
}

describe('GET /v1/webhooks paginated listing and caller isolation (#141)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    webhookStore.length = 0;
  });

  test('returns an empty list when the caller has no registered webhooks', async () => {
    const app = buildApp('alice*localhost');
    const res = await request(app).get('/v1/webhooks');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      webhooks: [],
      nextCursor: null,
      hasMore: false,
      pagination: { limit: 20, nextCursor: null, hasMore: false },
    });
  });

  test('enforces cross-user isolation and returns expected webhook fields', async () => {
    webhookStore.push(
      {
        id: 'wh-alice-1',
        username: 'alice*localhost',
        url: 'https://alice.example.com/hook',
        events: ['payment.received'],
        createdAt: new Date('2026-12-20T10:00:00.000Z'),
        lastSentAt: null,
        failingSince: null,
      },
      {
        id: 'wh-bob-1',
        username: 'bob*localhost',
        url: 'https://bob.example.com/hook',
        events: ['*'],
        createdAt: new Date('2026-12-20T11:00:00.000Z'),
        lastSentAt: null,
        failingSince: null,
      },
    );

    const aliceApp = buildApp('alice*localhost');
    const res = await request(aliceApp).get('/v1/webhooks');

    expect(res.status).toBe(200);
    expect(res.body.webhooks).toHaveLength(1);
    expect(res.body.webhooks[0]).toMatchObject({
      id: 'wh-alice-1',
      url: 'https://alice.example.com/hook',
      events: ['payment.received'],
      createdAt: '2026-12-20T10:00:00.000Z',
    });
    expect(res.body.webhooks.some((w) => w.id === 'wh-bob-1')).toBe(false);
  });

  test('supports cursor pagination across multiple pages', async () => {
    for (let i = 1; i <= 5; i += 1) {
      webhookStore.push({
        id: `wh-${i}`,
        username: 'alice*localhost',
        url: `https://alice.example.com/hook-${i}`,
        events: ['*'],
        createdAt: new Date(Date.parse('2026-12-20T10:00:00.000Z') + i * 1000),
        lastSentAt: null,
        failingSince: null,
      });
    }

    const app = buildApp('alice*localhost');

    const page1 = await request(app).get('/v1/webhooks?limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.webhooks.map((w) => w.id)).toEqual(['wh-5', 'wh-4']);
    expect(page1.body.hasMore).toBe(true);
    expect(page1.body.nextCursor).toBe('wh-4');

    const page2 = await request(app).get(
      `/v1/webhooks?limit=2&cursor=${page1.body.nextCursor}`,
    );
    expect(page2.status).toBe(200);
    expect(page2.body.webhooks.map((w) => w.id)).toEqual(['wh-3', 'wh-2']);
    expect(page2.body.hasMore).toBe(true);
    expect(page2.body.nextCursor).toBe('wh-2');

    const page3 = await request(app).get(
      `/v1/webhooks?limit=2&cursor=${page2.body.nextCursor}`,
    );
    expect(page3.status).toBe(200);
    expect(page3.body.webhooks.map((w) => w.id)).toEqual(['wh-1']);
    expect(page3.body.hasMore).toBe(false);
    expect(page3.body.nextCursor).toBeNull();
  });

  test('rejects invalid limit parameter with 400', async () => {
    const app = buildApp('alice*localhost');
    const res = await request(app).get('/v1/webhooks?limit=0');
    expect(res.status).toBe(400);
  });
});
