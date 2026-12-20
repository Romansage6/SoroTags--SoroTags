'use strict';

const http = require('node:http');
const https = require('node:https');

describe('Horizon HTTP connection pooling in stellarService (#142)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.resetModules();
  });

  function loadServiceWithMocks() {
    const serverCtorSpy = jest.fn(function MockHorizonServer(url, opts) {
      this.serverURL = url;
      this.opts = opts;
      this.httpClient = { defaults: {} };
      this.loadAccount = jest.fn(async (id) => ({ id }));
      this.transactions = jest.fn(() => ({
        transaction: () => ({ call: jest.fn(async () => ({ hash: 'tx1' })) }),
      }));
      this.payments = jest.fn(() => ({
        forTransaction: () => ({ call: jest.fn(async () => ({ records: [] })) }),
        forAccount: () => ({
          order: () => ({
            limit: () => ({
              cursor: () => ({ call: jest.fn(async () => ({ records: [] })) }),
              call: jest.fn(async () => ({ records: [] })),
            }),
          }),
        }),
      }));
    });

    const loggerInfoSpy = jest.fn();

    jest.doMock('@stellar/stellar-sdk', () => ({
      Horizon: { Server: serverCtorSpy },
    }));
    jest.doMock('../src/logger', () => ({
      logger: {
        info: loggerInfoSpy,
        warn: jest.fn(),
        error: jest.fn(),
        debug: jest.fn(),
      },
    }));

    const service = require('../src/services/stellarService');
    return { service, serverCtorSpy, loggerInfoSpy };
  }

  test('configures shared keep-alive HTTP/HTTPS agents with maxSockets=20 and logs startup summary', () => {
    delete process.env.HORIZON_MAX_SOCKETS;
    delete process.env.HORIZON_KEEP_ALIVE;

    const { service, serverCtorSpy, loggerInfoSpy } = loadServiceWithMocks();

    expect(service.HORIZON_KEEP_ALIVE).toBe(true);
    expect(service.HORIZON_MAX_SOCKETS).toBe(20);
    expect(service.horizonHttpAgent).toBeInstanceOf(http.Agent);
    expect(service.horizonHttpsAgent).toBeInstanceOf(https.Agent);
    expect(service.horizonHttpAgent.keepAlive).toBe(true);
    expect(service.horizonHttpAgent.maxSockets).toBe(20);
    expect(service.horizonHttpsAgent.keepAlive).toBe(true);
    expect(service.horizonHttpsAgent.maxSockets).toBe(20);

    expect(serverCtorSpy).toHaveBeenCalledWith(
      service.HORIZON_BASE,
      expect.objectContaining({
        httpAgent: service.horizonHttpAgent,
        httpsAgent: service.horizonHttpsAgent,
      }),
    );

    expect(service.horizon.httpClient.defaults.httpAgent).toBe(service.horizonHttpAgent);
    expect(service.horizon.httpClient.defaults.httpsAgent).toBe(service.horizonHttpsAgent);
    expect(service.horizon.httpClient.defaults.headers.Connection).toBe('keep-alive');

    expect(loggerInfoSpy).toHaveBeenCalledWith(
      'Horizon HTTP agent: keepAlive=true maxSockets=20',
    );

    service.horizonHttpAgent.destroy();
    service.horizonHttpsAgent.destroy();
  });

  test('honors HORIZON_MAX_SOCKETS env override and exposes pool stats', () => {
    process.env.HORIZON_MAX_SOCKETS = '32';

    const { service, loggerInfoSpy } = loadServiceWithMocks();

    expect(service.HORIZON_MAX_SOCKETS).toBe(32);
    expect(service.horizonHttpsAgent.maxSockets).toBe(32);
    expect(loggerInfoSpy).toHaveBeenCalledWith(
      'Horizon HTTP agent: keepAlive=true maxSockets=32',
    );

    const stats = service.getHorizonPoolStats();
    expect(stats).toEqual({
      keepAlive: true,
      maxSockets: 32,
      http: { activeSockets: 0, freeSockets: 0, queuedRequests: 0 },
      https: { activeSockets: 0, freeSockets: 0, queuedRequests: 0 },
    });

    service.horizonHttpAgent.destroy();
    service.horizonHttpsAgent.destroy();
  });

  test('reuses a keep-alive TCP socket across consecutive HTTP requests with the shared agent', async () => {
    const { service } = loadServiceWithMocks();
    const connectionIds = new Set();
    let connSeq = 0;

    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    server.on('connection', (socket) => {
      connSeq += 1;
      socket.__connId = connSeq;
      connectionIds.add(connSeq);
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    const makeRequest = () =>
      new Promise((resolve, reject) => {
        const req = http.get(
          {
            hostname: '127.0.0.1',
            port,
            path: '/',
            agent: service.horizonHttpAgent,
          },
          (res) => {
            res.resume();
            res.on('end', resolve);
          },
        );
        req.on('error', reject);
      });

    try {
      await makeRequest();
      await makeRequest();
      await makeRequest();
      expect(connectionIds.size).toBe(1);
    } finally {
      service.horizonHttpAgent.destroy();
      service.horizonHttpsAgent.destroy();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
