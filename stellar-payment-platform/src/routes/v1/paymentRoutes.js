const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../../prismaClient');
const { validateSchema } = require('../../middleware/validateSchema');
const { requireJson } = require('../../middleware/requireJson');
const { asyncHandler } = require('../../middleware/asyncHandler');
const { paymentIntentSchema, bulkPaymentSchema } = require('../../schemas/paymentSchema');
const { StrKey } = require('@stellar/stellar-sdk');
const { logger } = require('../../logger');
const { idempotencyMiddleware } = require('../../../middleware/idempotency');
const {
  updatePaymentIntentStatus,
  cancelPaymentIntent,
} = require('../../services/paymentIntentStateMachine');

const cancelPaymentIntentParamsSchema = z.object({
  id: z.string().trim().min(1, 'Payment intent id is required').max(128),
});

const cancelPaymentIntentBodySchema = z
  .object({
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .optional();

module.exports = (redisClient) => {
  const router = express.Router();
  
  router.use(idempotencyMiddleware(redisClient));

  // ── Idempotency protection for payment intent creation (POST /payments/bulk).
  // Duplicate submissions within 24h return the originally created intents. ──
  router.use(idempotencyMiddleware(redisClient));

  // POST /payments/bulk

/**
 * @openapi
 * /payments/bulk:
 *   post:
 *     tags:
 *       - v1
 *     description: POST /payments/bulk
 *     responses:
 *       200:
 *         description: Success
 */
  router.post('/payments/bulk', requireJson, validateSchema({ body: bulkPaymentSchema }), asyncHandler(async (req, res, next) => {
  const intents = req.body;

  // Additional per-item validation that requires runtime logic
  for (const idx in intents) {
    const intent = intents[idx];
    if (!StrKey.isValidEd25519PublicKey(intent.from)) {
      const err = new Error(`Invalid Stellar public key for 'from' at index ${idx}`);
      err.statusCode = 400;
      throw err;
    }
    if (!StrKey.isValidEd25519PublicKey(intent.to)) {
      const err = new Error(`Invalid Stellar public key for 'to' at index ${idx}`);
      err.statusCode = 400;
      throw err;
    }
  }

  try {
    const createOps = intents.map((intent) => prisma.paymentIntent.create({
      data: {
        externalId: intent.external_id,
        from: intent.from,
        to: intent.to,
        amount: intent.amount,
        asset: intent.asset,
        memoType: intent.memo_type,
        memo: intent.memo,
        metadata: intent.metadata,
      },
    }));

    const created = await prisma.$transaction(createOps);

    return res.status(201).json({ ok: true, count: created.length, data: created.map((c) => ({ id: c.id, external_id: c.externalId })) });
  } catch (error) {
    logger.error('Bulk payment registration failed:', error);
    const dbErr = new Error('Failed to register payment intents');
    dbErr.statusCode = 500;
    return next(dbErr);
  }
}));

  const cancelHandler = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const reason = req.body && typeof req.body === 'object' ? req.body.reason : undefined;
    const cancelled = await cancelPaymentIntent(prisma, { id, reason });
    return res.status(200).json({
      ok: true,
      data: cancelled,
    });
  });

  /**
   * @openapi
   * /payments/{id}/cancel:
   *   post:
   *     tags:
   *       - v1
   *     summary: Cancel an eligible pending payment intent
   *     description: Transitions a PENDING payment intent to CANCELLED atomically. Returns 404 if not found or 409 if the intent is no longer cancellable.
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Payment intent cancelled
   *       404:
   *         description: Payment intent not found
   *       409:
   *         description: Payment intent is not in a cancellable status
   */
  router.post(
    '/payments/:id/cancel',
    validateSchema({
      params: cancelPaymentIntentParamsSchema,
      body: cancelPaymentIntentBodySchema,
    }),
    cancelHandler,
  );

  router.post(
    '/payment-intents/:id/cancel',
    validateSchema({
      params: cancelPaymentIntentParamsSchema,
      body: cancelPaymentIntentBodySchema,
    }),
    cancelHandler,
  );

  return router;
};
