import Earning from '../models/Earning.js';
import Payment, { PAYMENT_METHODS } from '../models/Payment.js';
import Setting from '../models/Setting.js';
import {
  computeFinancialTotals,
  getMonthlyChartSeries,
  getYearlyChartSeries,
} from '../utils/finance.js';
import { buildDateFilter, getMonthLabel, getTodayDateString, parseDateInput } from '../utils/dateUtils.js';
import { createNotification, recordActivity } from '../utils/logger.js';
import { streamStatementPDF } from '../utils/pdfGenerator.js';
import { streamReportExcel } from '../utils/excelGenerator.js';

export async function getDashboard(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const todayStr = getTodayDateString();
    const [defaultYear, defaultMonth] = todayStr.split('-').map(Number);

    const chartYear = Number(req.query.year) || defaultYear;
    const calYear = Number(req.query.calendarYear) || defaultYear;
    const calMonth = Number(req.query.calendarMonth) || defaultMonth;

    const [
      stats,
      monthlyChart,
      yearlyChart,
      calendarAgg,
      recentEarnings,
      recentPayments,
      todayPayments,
    ] = await Promise.all([
      computeFinancialTotals({ ownerId }),
      getMonthlyChartSeries(chartYear, ownerId),
      getYearlyChartSeries(ownerId),
      Earning.aggregate([
        { $match: { ownerId, year: calYear, month: calMonth, isArchived: { $ne: true } } },
        {
          $group: {
            _id: '$dateString',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Earning.find({ ownerId, isArchived: { $ne: true } }).sort({ dateString: -1, createdAt: -1 }).limit(8).lean(),
      Payment.find({ ownerId, status: 'confirmed', isArchived: { $ne: true } })
        .sort({ dateString: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      Payment.find({ ownerId, dateString: todayStr, status: 'confirmed', isArchived: { $ne: true } })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.json({
      owner: req.user,
      today: todayStr,
      chartYear,
      calendar: {
        year: calYear,
        month: calMonth,
        days: calendarAgg.map((d) => ({
          dateString: d._id,
          total: Number(d.total.toFixed(2)),
          count: d.count,
        })),
      },
      stats,
      monthlyChart,
      yearlyChart,
      recentEarnings,
      recentPayments,
      todayPayments,
    });
  } catch (error) {
    next(error);
  }
}

export async function listEarnings(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const { startDate, endDate, month, year, search = '', archived = 'active', page = 1, limit = 50 } = req.query;

    const filter = {
      ownerId,
      isArchived: archived === 'archived' ? true : { $ne: true },
      ...buildDateFilter({ startDate, endDate, month, year }),
    };

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ description: regex }, { dateString: regex }];
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const parsedPage = Math.max(Number(page) || 1, 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [earnings, totalCount, agg, dailyTotals] = await Promise.all([
      Earning.find(filter)
        .sort({ dateString: -1, createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Earning.countDocuments(filter),
      Earning.aggregate([
        { $match: filter },
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } },
      ]),
      Earning.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$dateString',
            total: { $sum: '$amount' },
            entries: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 40 },
      ]),
    ]);

    res.json({
      earnings,
      pagination: {
        total: totalCount,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(totalCount / parsedLimit) || 1,
      },
      totalAmount: Number((agg[0]?.totalAmount || 0).toFixed(2)),
      dailyTotals: dailyTotals.map((d) => ({
        dateString: d._id,
        total: Number(d.total.toFixed(2)),
        entries: d.entries,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function addEarning(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const { date, amount, description = '' } = req.body;

    const parsedDate = parseDateInput(date);
    if (!parsedDate) {
      return res.status(400).json({ message: 'Invalid earning date. Use YYYY-MM-DD.' });
    }

    const numericAmount = Number(Number(amount).toFixed(2));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Earning amount must be greater than zero.' });
    }

    const earning = await Earning.create({
      ownerId,
      date: parsedDate.date,
      dateString: parsedDate.dateString,
      year: parsedDate.year,
      month: parsedDate.month,
      amount: numericAmount,
      description: description.trim(),
      createdBy: ownerId,
    });

    await Promise.all([
      createNotification({
        userId: ownerId,
        title: 'Daily Earning Recorded',
        message: `₹${numericAmount.toLocaleString('en-IN')} added for ${parsedDate.dateString}.`,
        type: 'earning',
        relatedId: earning._id,
      }),
      recordActivity({
        actorId: ownerId,
        actorRole: 'owner',
        targetOwnerId: ownerId,
        action: 'ADD_EARNING',
        entityType: 'earning',
        entityId: earning._id,
        summary: `Added ₹${numericAmount.toLocaleString('en-IN')} earning on ${parsedDate.dateString}`,
      }),
    ]);

    return res.status(201).json({
      message: 'Earning added successfully.',
      earning,
    });
  } catch (error) {
    return next(error);
  }
}

export async function editEarning(req, res, next) {
  try {
    const ownerId = req.ownerId;
    // Strict ownership check at DB query level
    const earning = await Earning.findOne({ _id: req.params.id, ownerId });
    if (!earning) {
      return res.status(404).json({ message: 'Earning entry not found.' });
    }

    const { date, amount, description, reason } = req.body;
    const parsedDate = date ? parseDateInput(date) : null;
    if (date && !parsedDate) {
      return res.status(400).json({ message: 'Invalid earning date. Use YYYY-MM-DD.' });
    }

    const numericAmount = amount !== undefined ? Number(Number(amount).toFixed(2)) : earning.amount;
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Earning amount must be greater than zero.' });
    }

    const nextDateString = parsedDate ? parsedDate.dateString : earning.dateString;
    const nextDescription = description !== undefined ? description.trim() : earning.description;

    earning.editHistory.push({
      previousAmount: earning.amount,
      newAmount: numericAmount,
      previousDateString: earning.dateString,
      newDateString: nextDateString,
      previousDescription: earning.description,
      newDescription: nextDescription,
      reason: reason?.trim() || 'Updated by owner',
      editedBy: ownerId,
      editedAt: new Date(),
    });

    if (parsedDate) {
      earning.date = parsedDate.date;
      earning.dateString = parsedDate.dateString;
      earning.year = parsedDate.year;
      earning.month = parsedDate.month;
    }
    earning.amount = numericAmount;
    earning.description = nextDescription;
    earning.updatedBy = ownerId;
    await earning.save();

    return res.json({
      message: 'Earning entry updated.',
      earning,
    });
  } catch (error) {
    return next(error);
  }
}

export async function archiveEarning(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const earning = await Earning.findOne({ _id: req.params.id, ownerId });
    if (!earning) {
      return res.status(404).json({ message: 'Earning entry not found.' });
    }

    const nextArchived = !earning.isArchived;
    earning.isArchived = nextArchived;
    earning.archivedAt = nextArchived ? new Date() : null;
    earning.updatedBy = ownerId;
    await earning.save();

    return res.json({
      message: nextArchived ? 'Earning entry archived.' : 'Earning entry restored.',
      earning,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listPayments(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const { method, startDate, endDate, month, year, search = '', archived = 'active', page = 1, limit = 50 } = req.query;

    const filter = {
      ownerId,
      status: 'confirmed',
      isArchived: archived === 'archived' ? true : { $ne: true },
      ...buildDateFilter({ startDate, endDate, month, year }),
    };

    if (method && PAYMENT_METHODS.includes(method)) {
      filter.method = method;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { customerName: regex },
        { transactionRef: regex },
        { description: regex },
        { dateString: regex },
      ];
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const parsedPage = Math.max(Number(page) || 1, 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [payments, totalCount, filteredAgg, overallStats] = await Promise.all([
      Payment.find(filter)
        .sort({ dateString: -1, createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Payment.countDocuments(filter),
      Payment.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$method',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      computeFinancialTotals({ ownerId }),
    ]);

    const breakdown = { Cash: 0, UPI: 0, Card: 0, 'Bank Transfer': 0 };
    let filteredTotal = 0;
    for (const row of filteredAgg) {
      const val = Number((row.total || 0).toFixed(2));
      if (row._id in breakdown) breakdown[row._id] = val;
      filteredTotal += val;
    }

    res.json({
      payments,
      pagination: {
        total: totalCount,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(totalCount / parsedLimit) || 1,
      },
      filteredTotal: Number(filteredTotal.toFixed(2)),
      breakdown,
      summary: {
        totalEarnings: overallStats.totalEarnings,
        totalReceived: overallStats.totalReceived,
        pendingBalance: overallStats.pendingBalance,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function recordPayment(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const {
      customerName = '',
      amount,
      date,
      method,
      transactionRef = '',
      description = '',
      idempotencyKey,
    } = req.body;

    const parsedDate = parseDateInput(date || getTodayDateString());
    if (!parsedDate) {
      return res.status(400).json({ message: 'Invalid payment date. Use YYYY-MM-DD.' });
    }

    const numericAmount = Number(Number(amount).toFixed(2));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than zero.' });
    }

    const cleanCustomer = String(customerName || '').trim();
    const twentySecondsAgo = new Date(Date.now() - 20 * 1000);
    const duplicateRecent = await Payment.findOne({
      ownerId,
      customerName: cleanCustomer,
      amount: numericAmount,
      dateString: parsedDate.dateString,
      method,
      transactionRef: transactionRef.trim(),
      status: 'confirmed',
      createdAt: { $gte: twentySecondsAgo },
    });

    if (duplicateRecent) {
      return res.status(409).json({
        message: 'A matching payment was just recorded. Duplicate submission prevented.',
      });
    }

    const payment = await Payment.create({
      ownerId,
      customerName: cleanCustomer,
      amount: numericAmount,
      date: parsedDate.date,
      dateString: parsedDate.dateString,
      year: parsedDate.year,
      month: parsedDate.month,
      method,
      transactionRef: transactionRef.trim(),
      description: description.trim(),
      status: 'confirmed',
      ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).trim() } : {}),
      createdBy: ownerId,
    });

    const label = cleanCustomer ? `${cleanCustomer} — ` : '';
    await Promise.all([
      createNotification({
        userId: ownerId,
        title: 'Payment Recorded',
        message: `${label}₹${numericAmount.toLocaleString('en-IN')} (${method}) recorded on ${parsedDate.dateString}.`,
        type: 'payment',
        relatedId: payment._id,
      }),
      recordActivity({
        actorId: ownerId,
        actorRole: 'owner',
        targetOwnerId: ownerId,
        action: 'RECORD_PAYMENT',
        entityType: 'payment',
        entityId: payment._id,
        summary: `Recorded ${label}₹${numericAmount.toLocaleString('en-IN')} (${method}) payment`,
      }),
    ]);

    return res.status(201).json({
      message: 'Payment saved successfully.',
      payment,
    });
  } catch (error) {
    return next(error);
  }
}

export async function editPayment(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const payment = await Payment.findOne({ _id: req.params.id, ownerId });
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    const { customerName, date, amount, method, transactionRef, description, reason } = req.body;
    const parsedDate = date ? parseDateInput(date) : null;
    if (date && !parsedDate) {
      return res.status(400).json({ message: 'Invalid payment date. Use YYYY-MM-DD.' });
    }

    const numericAmount = amount !== undefined ? Number(Number(amount).toFixed(2)) : payment.amount;
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than zero.' });
    }

    const nextCustomer = customerName !== undefined ? String(customerName).trim() : (payment.customerName || '');
    const nextDateString = parsedDate ? parsedDate.dateString : payment.dateString;
    const nextMethod = method || payment.method;
    const nextRef = transactionRef !== undefined ? transactionRef.trim() : payment.transactionRef;
    const nextDesc = description !== undefined ? description.trim() : payment.description;

    payment.editHistory.push({
      previousCustomerName: payment.customerName || '',
      newCustomerName: nextCustomer,
      previousAmount: payment.amount,
      newAmount: numericAmount,
      previousDateString: payment.dateString,
      newDateString: nextDateString,
      previousMethod: payment.method,
      newMethod: nextMethod,
      previousTransactionRef: payment.transactionRef,
      newTransactionRef: nextRef,
      previousDescription: payment.description,
      newDescription: nextDesc,
      reason: reason?.trim() || 'Updated by owner',
      editedBy: ownerId,
      editedAt: new Date(),
    });

    if (parsedDate) {
      payment.date = parsedDate.date;
      payment.dateString = parsedDate.dateString;
      payment.year = parsedDate.year;
      payment.month = parsedDate.month;
    }
    payment.customerName = nextCustomer;
    payment.amount = numericAmount;
    payment.method = nextMethod;
    payment.transactionRef = nextRef;
    payment.description = nextDesc;
    payment.updatedBy = ownerId;
    await payment.save();

    return res.json({
      message: 'Payment record updated.',
      payment,
    });
  } catch (error) {
    return next(error);
  }
}

export async function archivePayment(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const payment = await Payment.findOne({ _id: req.params.id, ownerId });
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    const nextArchived = !payment.isArchived;
    payment.isArchived = nextArchived;
    payment.archivedAt = nextArchived ? new Date() : null;
    payment.updatedBy = ownerId;
    await payment.save();

    return res.json({
      message: nextArchived ? 'Payment archived.' : 'Payment restored.',
      payment,
    });
  } catch (error) {
    return next(error);
  }
}

async function buildOwnerReportPayload(owner, query) {
  const { periodType = 'monthly', month, year, startDate, endDate } = query;
  const todayStr = getTodayDateString();
  const [defaultYear, defaultMonth] = todayStr.split('-').map(Number);

  let dateFilter = {};
  let periodLabel = 'All Time';

  if (periodType === 'monthly') {
    const targetYear = Number(year) || defaultYear;
    const targetMonth = Number(month) || defaultMonth;
    dateFilter = buildDateFilter({ year: targetYear, month: targetMonth });
    periodLabel = `${getMonthLabel(targetMonth)} ${targetYear}`;
  } else if (periodType === 'yearly') {
    const targetYear = Number(year) || defaultYear;
    dateFilter = buildDateFilter({ year: targetYear });
    periodLabel = `Year ${targetYear}`;
  } else if (periodType === 'custom' && (startDate || endDate)) {
    dateFilter = buildDateFilter({ startDate, endDate });
    periodLabel = `${startDate || 'Start'} to ${endDate || 'Present'}`;
  }

  const settingDoc = await Setting.findOne({ key: 'global' }).lean();
  const settings = settingDoc || {
    companyName: 'AUTOZ',
    currencySymbol: '₹',
    supportPhone: '+91 98765 43210',
    supportEmail: 'support@autoz.app',
  };

  const baseFilter = { ownerId: owner._id, isArchived: { $ne: true }, ...dateFilter };

  const [earnings, payments, overallStats] = await Promise.all([
    Earning.find(baseFilter).sort({ dateString: -1, createdAt: -1 }).lean(),
    Payment.find({ ...baseFilter, status: 'confirmed' })
      .sort({ dateString: -1, createdAt: -1 })
      .lean(),
    computeFinancialTotals({ ownerId: owner._id }),
  ]);

  const periodEarnings = Number(earnings.reduce((acc, item) => acc + item.amount, 0).toFixed(2));
  const periodReceived = Number(payments.reduce((acc, item) => acc + item.amount, 0).toFixed(2));
  const periodPending = Number((periodEarnings - periodReceived).toFixed(2));

  return {
    settings,
    periodLabel,
    summary: {
      totalEarnings: periodEarnings,
      totalReceived: periodReceived,
      pendingBalance: periodPending,
      allTimePendingBalance: overallStats.pendingBalance,
      earningCount: earnings.length,
      paymentCount: payments.length,
    },
    earnings,
    payments,
  };
}

export async function getReportSummary(req, res, next) {
  try {
    const payload = await buildOwnerReportPayload(req.user, req.query);
    res.json({
      periodLabel: payload.periodLabel,
      summary: payload.summary,
      earnings: payload.earnings,
      payments: payload.payments,
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadReportPDF(req, res, next) {
  try {
    const payload = await buildOwnerReportPayload(req.user, req.query);
    const safeName = req.user.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    streamStatementPDF(res, {
      title: `${req.user.name} — Personal Statement`,
      companyName: payload.settings.companyName || 'AUTOZ',
      supportEmail: payload.settings.supportEmail,
      supportPhone: payload.settings.supportPhone,
      currencySymbol: payload.settings.currencySymbol,
      periodLabel: payload.periodLabel,
      owner: req.user,
      summary: payload.summary,
      earnings: payload.earnings,
      payments: payload.payments,
      fileName: `autoz-statement-${safeName}.pdf`,
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadReportExcel(req, res, next) {
  try {
    const payload = await buildOwnerReportPayload(req.user, req.query);
    const safeName = req.user.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    await streamReportExcel(res, {
      companyName: payload.settings.companyName || 'AUTOZ',
      periodLabel: payload.periodLabel,
      summary: payload.summary,
      earnings: payload.earnings.map((e) => ({ ...e, ownerId: req.user })),
      payments: payload.payments.map((p) => ({ ...p, ownerId: req.user })),
      fileName: `autoz-statement-${safeName}.xlsx`,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMonthlyTracking(req, res, next) {
  try {
    const ownerId = req.ownerId;
    const todayStr = getTodayDateString();
    const [defaultYear, defaultMonth] = todayStr.split('-').map(Number);

    const year = Math.min(Math.max(Number(req.query.year) || defaultYear, 2000), 2100);
    const month = Math.min(Math.max(Number(req.query.month) || defaultMonth, 1), 12);

    const activePaymentFilter = { ownerId, status: 'confirmed', isArchived: { $ne: true } };

    const [selectedPayments, yearByMonthAgg, allMonthsAgg] = await Promise.all([
      Payment.find({ ...activePaymentFilter, year, month })
        .sort({ dateString: -1, createdAt: -1 })
        .lean(),
      Payment.aggregate([
        { $match: { ...activePaymentFilter, year } },
        {
          $group: {
            _id: '$month',
            totalIncome: { $sum: '$amount' },
            cashTotal: { $sum: { $cond: [{ $eq: ['$method', 'Cash'] }, '$amount', 0] } },
            upiTotal: { $sum: { $cond: [{ $eq: ['$method', 'UPI'] }, '$amount', 0] } },
            cardTotal: { $sum: { $cond: [{ $eq: ['$method', 'Card'] }, '$amount', 0] } },
            customerCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: activePaymentFilter },
        {
          $group: {
            _id: { year: '$year', month: '$month' },
            totalIncome: { $sum: '$amount' },
            cashTotal: { $sum: { $cond: [{ $eq: ['$method', 'Cash'] }, '$amount', 0] } },
            upiTotal: { $sum: { $cond: [{ $eq: ['$method', 'UPI'] }, '$amount', 0] } },
            cardTotal: { $sum: { $cond: [{ $eq: ['$method', 'Card'] }, '$amount', 0] } },
            customerCount: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
      ]),
    ]);

    let totalIncome = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let cardTotal = 0;
    let bankTransferTotal = 0;

    const dayMap = new Map();
    for (const p of selectedPayments) {
      totalIncome += p.amount;
      if (p.method === 'Cash') cashTotal += p.amount;
      else if (p.method === 'UPI') upiTotal += p.amount;
      else if (p.method === 'Card') cardTotal += p.amount;
      else bankTransferTotal += p.amount;

      const ds = p.dateString || '';
      if (ds) {
        if (!dayMap.has(ds)) {
          dayMap.set(ds, {
            dateString: ds,
            day: Number(ds.slice(8, 10)),
            total: 0,
            cashTotal: 0,
            upiTotal: 0,
            cardTotal: 0,
            customerCount: 0,
            payments: [],
          });
        }
        const entry = dayMap.get(ds);
        entry.total = Number((entry.total + p.amount).toFixed(2));
        if (p.method === 'Cash') entry.cashTotal = Number((entry.cashTotal + p.amount).toFixed(2));
        else if (p.method === 'UPI') entry.upiTotal = Number((entry.upiTotal + p.amount).toFixed(2));
        else if (p.method === 'Card') entry.cardTotal = Number((entry.cardTotal + p.amount).toFixed(2));
        entry.customerCount += 1;
        entry.payments.push(p);
      }
    }

    const calendarDays = Array.from(dayMap.values()).sort((a, b) => a.day - b.day);

    const monthMap = new Map(yearByMonthAgg.map((row) => [row._id, row]));
    const monthlyChart = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const row = monthMap.get(m);
      return {
        month: m,
        label: getMonthLabel(m),
        income: Number((row?.totalIncome || 0).toFixed(2)),
        cash: Number((row?.cashTotal || 0).toFixed(2)),
        upi: Number((row?.upiTotal || 0).toFixed(2)),
        card: Number((row?.cardTotal || 0).toFixed(2)),
        customers: row?.customerCount || 0,
      };
    });

    const previousMonths = allMonthsAgg.map((row) => ({
      year: row._id.year,
      month: row._id.month,
      label: `${getMonthLabel(row._id.month)} ${row._id.year}`,
      totalIncome: Number((row.totalIncome || 0).toFixed(2)),
      cashTotal: Number((row.cashTotal || 0).toFixed(2)),
      upiTotal: Number((row.upiTotal || 0).toFixed(2)),
      cardTotal: Number((row.cardTotal || 0).toFixed(2)),
      customerCount: row.customerCount || 0,
    }));

    return res.json({
      selected: {
        year,
        month,
        label: `${getMonthLabel(month)} ${year}`,
        totalIncome: Number(totalIncome.toFixed(2)),
        cashTotal: Number(cashTotal.toFixed(2)),
        upiTotal: Number(upiTotal.toFixed(2)),
        cardTotal: Number(cardTotal.toFixed(2)),
        bankTransferTotal: Number(bankTransferTotal.toFixed(2)),
        customerCount: selectedPayments.length,
      },
      payments: selectedPayments,
      calendarDays,
      monthlyChart,
      previousMonths,
    });
  } catch (error) {
    return next(error);
  }
}
