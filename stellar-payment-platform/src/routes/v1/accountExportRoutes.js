'use strict';

const express = require('express');
const { requireAuth } = require('../../utils/jwt');
const { asyncHandler } = require('../../middleware/asyncHandler');
const { ApiError } = require('../../errors');
const { prisma } = require('../../../prismaClient');

const router = express.Router();

/**
 * GET /account/export
 *
 * Self-service data export for the signed-in user. Returns only the account
 * (federation username records) and tag records owned by the authenticated
 * address. The address is taken exclusively from the verified JWT — any
 * `address`/`username` supplied by the caller is ignored, so one user can
 * never read another user's data.
 */
router.get(
  '/account/export',
  requireAuth,
  asyncHandler(async (req, res) => {
    const address = req.user && (req.user.address || req.user.sub);
    if (!address) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Token does not identify an account.');
    }

    const accounts = await prisma.user.findMany({
      where: { address, deletedAt: null },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      select: {
        username: true,
        address: true,
        isPrimary: true,
        memoType: true,
        memo: true,
        createdAt: true,
      },
    });

    const tags = await prisma.user.findMany({
      where: { address, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: {
        username: true,
        isPrimary: true,
        createdAt: true,
      },
    });

    res.json({
      exportedAt: new Date().toISOString(),
      address,
      accounts,
      tags,
    });
  })
);

module.exports = router;
