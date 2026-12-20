'use strict';

const express = require('express');
const request = require('supertest');

const mockUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  updateMany: jest.fn(),
};

const mockPrisma = {
  user: mockUser,
  activityLog: { create: jest.fn(async () => ({})) },
};

const mockAuthenticateUsernameOwner = jest.fn();
const mockInvalidateFederationCache = jest.fn();

jest.mock('@stellar/stellar-sdk', () => ({
  StrKey: {
    isValidEd25519PublicKey: (key) => typeof key === 'string' && /^G[A-Z2-7]{55}$/.test(key),
  },
  Keypair: { fromPublicKey: jest.fn() },
  Horizon: { Server: jest.fn() },
}));

jest.mock('../src/db', () => ({
  poolGet: jest.fn(),
  poolRun: jest.fn(),
  poolAll: jest.fn(),
  etagCache: (_req, _res, next) => next(),
}));

jest.mock('../prismaClient', () => ({
  prisma: mockPrisma,
  withTransaction: jest.fn(async (fn) => fn(mockPrisma)),
}));

jest.mock('../src/services/ownershipService', () => ({
  authenticateUsernameOwner: (...args) => mockAuthenticateUsernameOwner(...args),
}));

jest.mock('../src/cache', () => ({
  lookupCached: jest.fn(),
  invalidateFederationCache: (...args) => mockInvalidateFederationCache(...args),
}));

jest.mock('../src/services/activityService', () => ({
  ACTIVITY_ACTIONS: {
    USER_REGISTERED: 'USER_REGISTERED',
    USER_UNREGISTERED: 'USER_UNREGISTERED',
    ALIAS_REMOVED: 'ALIAS_REMOVED',
  },
  recordActivity: jest.fn(async () => ({})),
  listActivity: jest.fn(async () => []),
  parseDateRange: jest.fn(),
  serializeActivity: jest.fn(),
}));

const userRoutes = require('../src/routes/v1/userRoutes');
const { buildErrorHandler } = require('../src/middleware/errorHandler');
const { ApiError } = require('../src/errors');

const OWNER_ADDRESS = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/v1', userRoutes);
  app.use(buildErrorHandler({ isPrismaConnectionError: () => false }));
  return app;
}

describe('Remove one owned alias endpoint (#230)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('removes an owned non-primary alias via DELETE /v1/aliases/:username and invalidates cache', async () => {
    const app = buildTestApp();
    mockAuthenticateUsernameOwner.mockResolvedValueOnce({
      username: 'support',
      address: OWNER_ADDRESS,
      isPrimary: false,
    });
    mockUser.findFirst.mockResolvedValueOnce({
      username: 'support',
      address: OWNER_ADDRESS,
      isPrimary: false,
      deletedAt: null,
    });
    mockUser.updateMany.mockResolvedValueOnce({ count: 1 });

    const res = await request(app)
      .delete('/v1/aliases/support')
      .send({ signature: 'valid-sig', signerAddress: OWNER_ADDRESS });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      username: 'support*localhost',
      address: OWNER_ADDRESS,
      is_primary: false,
      removed: true,
    });
    expect(mockAuthenticateUsernameOwner).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'support*localhost',
        signature: 'valid-sig',
        signerAddress: OWNER_ADDRESS,
        operation: 'remove_alias',
      })
    );
    expect(mockUser.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { username: 'support*localhost', deletedAt: null, isPrimary: false },
        data: { deletedAt: expect.any(Date) },
      })
    );
    expect(mockInvalidateFederationCache).toHaveBeenCalledWith('support*localhost', OWNER_ADDRESS);
  });

  it('supports DELETE /v1/users/:username/alias with X-Signature header', async () => {
    const app = buildTestApp();
    mockAuthenticateUsernameOwner.mockResolvedValueOnce({
      username: 'billing',
      address: OWNER_ADDRESS,
      isPrimary: false,
    });
    mockUser.findFirst.mockResolvedValueOnce({
      username: 'billing',
      address: OWNER_ADDRESS,
      isPrimary: false,
      deletedAt: null,
    });
    mockUser.updateMany.mockResolvedValueOnce({ count: 1 });

    const res = await request(app)
      .delete('/v1/users/billing/alias')
      .set('X-Signature', 'header-sig');

    expect(res.status).toBe(200);
    expect(res.body.removed).toBe(true);
  });

  it('refuses with 409 CONFLICT when attempting to remove the primary username', async () => {
    const app = buildTestApp();
    mockAuthenticateUsernameOwner.mockResolvedValueOnce({
      username: 'main',
      address: OWNER_ADDRESS,
      isPrimary: true,
    });
    mockUser.findFirst.mockResolvedValueOnce({
      username: 'main',
      address: OWNER_ADDRESS,
      isPrimary: true,
      deletedAt: null,
    });

    const res = await request(app)
      .delete('/v1/aliases/main')
      .send({ signature: 'valid-sig' });

    expect(res.status).toBe(409);
    expect(mockUser.updateMany).not.toHaveBeenCalled();
  });

  it('returns 401 when ownership authentication fails', async () => {
    const app = buildTestApp();
    mockAuthenticateUsernameOwner.mockRejectedValueOnce(
      new ApiError('UNAUTHENTICATED', 'Signature verification failed')
    );

    const res = await request(app)
      .delete('/v1/aliases/support')
      .send({ signature: 'bad-sig' });

    expect(res.status).toBe(401);
    expect(mockUser.updateMany).not.toHaveBeenCalled();
  });

  it('returns 404 when alias is missing or already soft-deleted', async () => {
    const app = buildTestApp();
    mockAuthenticateUsernameOwner.mockResolvedValueOnce({
      username: 'gone',
      address: OWNER_ADDRESS,
      isPrimary: false,
    });
    mockUser.findFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .delete('/v1/aliases/gone')
      .send({ signature: 'valid-sig' });

    expect(res.status).toBe(404);
    expect(mockUser.updateMany).not.toHaveBeenCalled();
  });
});
