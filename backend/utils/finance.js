import mongoose from 'mongoose';
import Earning from '../models/Earning.js';
import Payment from '../models/Payment.js';
import { getMonthLabel, getTodayDateString } from './dateUtils.js';

function toObjectId(id) {
  return typeof id === 'string' ? new mongoose.Types.ObjectId(id) : id;
}

/**
 * Computes financial totals for a single owner or the entire fleet.
 * Excludes archived entries and cancelled payments.
 * Pending Balance = Total Earnings - Total Received (confirmed payments).
 */
export async function computeFinancialTotals(matchFilter = {}) {
  const todayStr = getTodayDateString();
  const [currentYearStr, currentMonthStr] = todayStr.split('-');
  const currentYear = Number(currentYearStr);
  const currentMonth = Number(currentMonthStr);

  const prevMonthDate = new Date(Date.UTC(currentYear, currentMonth - 2, 1));
  const prevYear = prevMonthDate.getUTCFullYear();
  const prevMonth = prevMonthDate.getUTCMonth() + 1;

  const earningMatch = { ...matchFilter, isArchived: { $ne: true } };
  const paymentMatch = { ...matchFilter, status: 'confirmed', isArchived: { $ne: true } };

  const [earningAgg, paymentAgg] = await Promise.all([
    Earning.aggregate([
      { $match: earningMatch },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$amount' },
          todayEarnings: {
            $sum: { $cond: [{ $eq: ['$dateString', todayStr] }, '$amount', 0] },
          },
          monthEarnings: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$year', currentYear] }, { $eq: ['$month', currentMonth] }] },
                '$amount',
                0,
              ],
            },
          },
          previousMonthEarnings: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$year', prevYear] }, { $eq: ['$month', prevMonth] }] },
                '$amount',
                0,
              ],
            },
          },
          earningCount: { $sum: 1 },
        },
      },
    ]),
    Payment.aggregate([
      { $match: paymentMatch },
      {
        $group: {
          _id: null,
          totalReceived: { $sum: '$amount' },
          todayReceived: {
            $sum: { $cond: [{ $eq: ['$dateString', todayStr] }, '$amount', 0] },
          },
          todayPaymentCount: {
            $sum: { $cond: [{ $eq: ['$dateString', todayStr] }, 1, 0] },
          },
          monthReceived: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$year', currentYear] }, { $eq: ['$month', currentMonth] }] },
                '$amount',
                0,
              ],
            },
          },
          monthPaymentCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$year', currentYear] }, { $eq: ['$month', currentMonth] }] },
                1,
                0,
              ],
            },
          },
          monthCash: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$year', currentYear] },
                    { $eq: ['$month', currentMonth] },
                    { $eq: ['$method', 'Cash'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          monthUpi: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$year', currentYear] },
                    { $eq: ['$month', currentMonth] },
                    { $eq: ['$method', 'UPI'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          monthCard: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$year', currentYear] },
                    { $eq: ['$month', currentMonth] },
                    { $eq: ['$method', 'Card'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          paymentCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const e = earningAgg[0] || {
    totalEarnings: 0,
    todayEarnings: 0,
    monthEarnings: 0,
    previousMonthEarnings: 0,
    earningCount: 0,
  };
  const p = paymentAgg[0] || {
    totalReceived: 0,
    todayReceived: 0,
    todayPaymentCount: 0,
    monthReceived: 0,
    monthPaymentCount: 0,
    monthCash: 0,
    monthUpi: 0,
    monthCard: 0,
    paymentCount: 0,
  };

  const totalEarnings = Number(e.totalEarnings.toFixed(2));
  const totalReceived = Number(p.totalReceived.toFixed(2));
  const pendingBalance = Number((totalEarnings - totalReceived).toFixed(2));
  const monthEarnings = Number(e.monthEarnings.toFixed(2));
  const previousMonthEarnings = Number(e.previousMonthEarnings.toFixed(2));

  let monthChangePercent = 0;
  if (previousMonthEarnings > 0) {
    monthChangePercent = Number(
      (((monthEarnings - previousMonthEarnings) / previousMonthEarnings) * 100).toFixed(1)
    );
  } else if (monthEarnings > 0) {
    monthChangePercent = 100;
  }

  return {
    totalEarnings,
    todayEarnings: Number(e.todayEarnings.toFixed(2)),
    monthEarnings,
    previousMonthEarnings,
    monthChangePercent,
    totalReceived,
    todayReceived: Number(p.todayReceived.toFixed(2)),
    todayPaymentCount: p.todayPaymentCount,
    monthReceived: Number(p.monthReceived.toFixed(2)),
    monthPaymentCount: p.monthPaymentCount,
    monthBreakdown: {
      Cash: Number((p.monthCash || 0).toFixed(2)),
      UPI: Number((p.monthUpi || 0).toFixed(2)),
      Card: Number((p.monthCard || 0).toFixed(2)),
    },
    pendingBalance,
    earningCount: e.earningCount,
    paymentCount: p.paymentCount,
  };
}

/**
 * Builds monthly chart series (1..12) for a given year and optional ownerId.
 */
export async function getMonthlyChartSeries(year, ownerId = null) {
  const earningMatch = { year: Number(year), isArchived: { $ne: true } };
  const paymentMatch = { year: Number(year), status: 'confirmed', isArchived: { $ne: true } };

  if (ownerId) {
    const oid = toObjectId(ownerId);
    earningMatch.ownerId = oid;
    paymentMatch.ownerId = oid;
  }

  const [earningsByMonth, paymentsByMonth] = await Promise.all([
    Earning.aggregate([
      { $match: earningMatch },
      { $group: { _id: '$month', earnings: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: paymentMatch },
      { $group: { _id: '$month', received: { $sum: '$amount' } } },
    ]),
  ]);

  const eMap = new Map(earningsByMonth.map((item) => [item._id, item.earnings]));
  const pMap = new Map(paymentsByMonth.map((item) => [item._id, item.received]));

  return Array.from({ length: 12 }, (_, idx) => {
    const monthNum = idx + 1;
    const earnings = Number((eMap.get(monthNum) || 0).toFixed(2));
    const received = Number((pMap.get(monthNum) || 0).toFixed(2));
    return {
      month: monthNum,
      label: getMonthLabel(monthNum),
      earnings,
      received,
    };
  });
}

/**
 * Builds yearly chart series across available years.
 */
export async function getYearlyChartSeries(ownerId = null) {
  const earningMatch = ownerId
    ? { ownerId: toObjectId(ownerId), isArchived: { $ne: true } }
    : { isArchived: { $ne: true } };
  const paymentMatch = ownerId
    ? { ownerId: toObjectId(ownerId), status: 'confirmed', isArchived: { $ne: true } }
    : { status: 'confirmed', isArchived: { $ne: true } };

  const [earningsByYear, paymentsByYear] = await Promise.all([
    Earning.aggregate([
      { $match: earningMatch },
      { $group: { _id: '$year', earnings: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate([
      { $match: paymentMatch },
      { $group: { _id: '$year', received: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const yearSet = new Set([
    ...earningsByYear.map((y) => y._id),
    ...paymentsByYear.map((y) => y._id),
  ]);

  if (yearSet.size === 0) {
    const currentYear = Number(getTodayDateString().slice(0, 4));
    yearSet.add(currentYear);
  }

  const eMap = new Map(earningsByYear.map((item) => [item._id, item.earnings]));
  const pMap = new Map(paymentsByYear.map((item) => [item._id, item.received]));

  return Array.from(yearSet)
    .sort((a, b) => a - b)
    .map((yr) => ({
      year: yr,
      label: String(yr),
      earnings: Number((eMap.get(yr) || 0).toFixed(2)),
      received: Number((pMap.get(yr) || 0).toFixed(2)),
    }));
}

/**
 * Computes per-owner aggregated financial summaries for a list of owner IDs or all owners.
 */
export async function getOwnerWiseSummaryMap(dateFilter = {}, ownerIds = null) {
  const earningMatch = { ...dateFilter, isArchived: { $ne: true } };
  const paymentMatch = { ...dateFilter, status: 'confirmed', isArchived: { $ne: true } };

  if (ownerIds && ownerIds.length > 0) {
    const objectIds = ownerIds.map(toObjectId);
    earningMatch.ownerId = { $in: objectIds };
    paymentMatch.ownerId = { $in: objectIds };
  }

  const [earningsAgg, paymentsAgg] = await Promise.all([
    Earning.aggregate([
      { $match: earningMatch },
      {
        $group: {
          _id: '$ownerId',
          totalEarnings: { $sum: '$amount' },
          earningCount: { $sum: 1 },
          lastEarningDate: { $max: '$dateString' },
        },
      },
    ]),
    Payment.aggregate([
      { $match: paymentMatch },
      {
        $group: {
          _id: '$ownerId',
          totalReceived: { $sum: '$amount' },
          paymentCount: { $sum: 1 },
          lastPaymentDate: { $max: '$dateString' },
        },
      },
    ]),
  ]);

  const map = new Map();

  for (const row of earningsAgg) {
    const key = String(row._id);
    map.set(key, {
      totalEarnings: Number(row.totalEarnings.toFixed(2)),
      totalReceived: 0,
      pendingBalance: Number(row.totalEarnings.toFixed(2)),
      earningCount: row.earningCount,
      paymentCount: 0,
      lastEarningDate: row.lastEarningDate || null,
      lastPaymentDate: null,
    });
  }

  for (const row of paymentsAgg) {
    const key = String(row._id);
    const existing = map.get(key) || {
      totalEarnings: 0,
      totalReceived: 0,
      pendingBalance: 0,
      earningCount: 0,
      paymentCount: 0,
      lastEarningDate: null,
      lastPaymentDate: null,
    };
    const totalReceived = Number(row.totalReceived.toFixed(2));
    existing.totalReceived = totalReceived;
    existing.pendingBalance = Number((existing.totalEarnings - totalReceived).toFixed(2));
    existing.paymentCount = row.paymentCount;
    existing.lastPaymentDate = row.lastPaymentDate || null;
    map.set(key, existing);
  }

  return map;
}
