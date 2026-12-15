import mongoose from 'mongoose';
import User from '../models/User.js';
import Earning from '../models/Earning.js';
import Payment from '../models/Payment.js';
import ActivityLog from '../models/ActivityLog.js';
import Setting from '../models/Setting.js';
import {
  computeFinancialTotals,
  getMonthlyChartSeries,
  getOwnerWiseSummaryMap,
  getYearlyChartSeries,
} from '../utils/finance.js';
import { buildDateFilter, getMonthLabel, getTodayDateString, parseDateInput } from '../utils/dateUtils.js';
import { createNotification, recordActivity } from '../utils/logger.js';
import { isValidPhone, normalizePhone } from '../utils/phoneUtils.js';
import { streamStatementPDF } from '../utils/pdfGenerator.js';
import { streamReportExcel } from '../utils/excelGenerator.js';

async function getGlobalSettings() {
  const setting = await Setting.findOne({ key: 'global' }).lean();
  return (
    setting || {
      companyName: 'Autoz Fleet',
      currencySymbol: '₹',
      dateFormat: 'DD MMM YYYY',
      defaultDailyTarget: 1000,
      supportPhone: '+91 98765 43210',
      supportEmail: 'support@autoz.app',
      address: 'Bengaluru, Karnataka, India',
      notificationPrefs: {
        earningAlerts: true,
        paymentAlerts: true,
        securityAlerts: true,
      },
      lastBackupExportAt: null,
    }
  );
}

export async function getDashboard(req, res, next) {
  try {
    const todayStr = getTodayDateString();
    const year = Number(req.query.year) || Number(todayStr.slice(0, 4));

    const [
      totals,
      activeOwners,
      totalOwners,
      monthlyChart,
      yearlyChart,
      recentEarnings,
      recentPayments,
      recentActivity,
      owners,
      ownerSummaryMap,
    ] = await Promise.all([
      computeFinancialTotals({}),
      User.countDocuments({ role: 'owner', isActive: true, isArchived: { $ne: true } }),
      User.countDocuments({ role: 'owner', isArchived: { $ne: true } }),
      getMonthlyChartSeries(year),
      getYearlyChartSeries(),
      Earning.find({ isArchived: { $ne: true } })
        .sort({ dateString: -1, createdAt: -1 })
        .limit(8)
        .populate('ownerId', 'name vehicleNumber')
        .lean(),
      Payment.find({ status: 'confirmed', isArchived: { $ne: true } })
        .sort({ dateString: -1, createdAt: -1 })
        .limit(8)
        .populate('ownerId', 'name vehicleNumber')
        .lean(),
      ActivityLog.find({})
        .sort({ createdAt: -1 })
        .limit(12)
        .populate('actorId', 'name role')
        .populate('targetOwnerId', 'name vehicleNumber')
        .lean(),
      User.find({ role: 'owner', isArchived: { $ne: true } }).sort({ createdAt: -1 }).lean(),
      getOwnerWiseSummaryMap(),
    ]);

    const ownerSummaries = owners
      .map((owner) => {
        const fin = ownerSummaryMap.get(String(owner._id)) || {
          totalEarnings: 0,
          totalReceived: 0,
          pendingBalance: 0,
          earningCount: 0,
          paymentCount: 0,
          lastEarningDate: null,
          lastPaymentDate: null,
        };
        return {
          _id: owner._id,
          name: owner.name,
          email: owner.email,
          phone: owner.phone,
          vehicleNumber: owner.vehicleNumber,
          isActive: owner.isActive,
          ...fin,
        };
      })
      .sort((a, b) => b.pendingBalance - a.pendingBalance);

    res.json({
      year,
      today: todayStr,
      stats: {
        ...totals,
        activeOwners,
        totalOwners,
      },
      monthlyChart,
      yearlyChart,
      recentEarnings,
      recentPayments,
      recentActivity,
      ownerSummaries: ownerSummaries.slice(0, 10),
    });
  } catch (error) {
    next(error);
  }
}

export async function listOwners(req, res, next) {
  try {
    const { search = '', status = 'all', archived = 'active' } = req.query;
    const filter = { role: 'owner' };

    if (archived === 'archived') {
      filter.isArchived = true;
    } else if (archived !== 'all') {
      filter.isArchived = { $ne: true };
    }

    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { vehicleNumber: regex },
        { vehicleModel: regex },
      ];
    }

    const owners = await User.find(filter).sort({ createdAt: -1 }).lean();
    const ownerIds = owners.map((o) => o._id);
    const summaryMap = ownerIds.length ? await getOwnerWiseSummaryMap({}, ownerIds) : new Map();

    const enriched = owners.map((owner) => ({
      ...owner,
      financials: summaryMap.get(String(owner._id)) || {
        totalEarnings: 0,
        totalReceived: 0,
        pendingBalance: 0,
        earningCount: 0,
        paymentCount: 0,
        lastEarningDate: null,
        lastPaymentDate: null,
      },
    }));

    res.json({ owners: enriched });
  } catch (error) {
    next(error);
  }
}

export async function createOwner(req, res, next) {
  try {
    const {
      name,
      email = '',
      phone,
      password,
      confirmPassword,
      isActive = true,
      vehicleNumber,
      vehicleModel,
      notes,
    } = req.body;

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit Indian mobile number.' });
    }

    if (!password || String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password do not match.' });
    }

    const normalizedPhone = normalizePhone(phone);
    const existingPhone = await User.findOne({ phone: normalizedPhone });
    if (existingPhone) {
      return res.status(409).json({ message: 'An owner with this mobile number already exists.' });
    }

    const trimmedEmail = String(email || '').trim().toLowerCase();
    if (trimmedEmail) {
      const existingEmail = await User.findOne({ email: trimmedEmail });
      if (existingEmail) {
        return res.status(409).json({ message: 'An account with this email address already exists.' });
      }
    }

    const passwordHash = await User.hashPassword(password);
    const owner = await User.create({
      name: name.trim(),
      phone: normalizedPhone,
      ...(trimmedEmail ? { email: trimmedEmail } : {}),
      passwordHash,
      role: 'owner',
      vehicleNumber: vehicleNumber?.trim().toUpperCase() || '',
      vehicleModel: vehicleModel?.trim() || '',
      notes: notes?.trim() || '',
      isActive: Boolean(isActive),
      isArchived: false,
      createdBy: req.user._id,
    });

    await Promise.all([
      createNotification({
        userId: req.user._id,
        title: 'Owner Account Created',
        message: `Created Auto Owner ${owner.name} (${owner.phone}).`,
        type: 'account',
        relatedId: owner._id,
      }),
      createNotification({
        userId: owner._id,
        title: 'Welcome to Autoz',
        message: 'Your Auto Owner account has been created by the administrator.',
        type: 'account',
        relatedId: owner._id,
      }),
      recordActivity({
        actorId: req.user._id,
        actorRole: 'admin',
        targetOwnerId: owner._id,
        action: 'CREATE_OWNER',
        entityType: 'user',
        entityId: owner._id,
        summary: `Created owner account for ${owner.name} (${owner.phone})`,
      }),
    ]);

    return res.status(201).json({
      message: 'Auto Owner account created successfully.',
      owner: owner.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOwnerById(req, res, next) {
  try {
    const owner = await User.findOne({ _id: req.params.id, role: 'owner' }).lean();
    if (!owner) {
      return res.status(404).json({ message: 'Owner not found.' });
    }

    const [financials, earnings, payments] = await Promise.all([
      computeFinancialTotals({ ownerId: owner._id }),
      Earning.find({ ownerId: owner._id, isArchived: { $ne: true } })
        .sort({ dateString: -1, createdAt: -1 })
        .limit(30)
        .lean(),
      Payment.find({ ownerId: owner._id, status: 'confirmed', isArchived: { $ne: true } })
        .sort({ dateString: -1, createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

    res.json({ owner, financials, earnings, payments });
  } catch (error) {
    next(error);
  }
}

export async function updateOwner(req, res, next) {
  try {
    const owner = await User.findOne({ _id: req.params.id, role: 'owner' });
    if (!owner) {
      return res.status(404).json({ message: 'Owner not found.' });
    }

    const { name, email, phone, vehicleNumber, vehicleModel, notes, isActive } = req.body;

    if (email !== undefined) {
      const trimmedEmail = String(email || '').trim().toLowerCase();
      if (trimmedEmail && trimmedEmail !== owner.email) {
        const duplicate = await User.findOne({
          email: trimmedEmail,
          _id: { $ne: owner._id },
        });
        if (duplicate) {
          return res.status(409).json({ message: 'Another account already uses this email.' });
        }
        owner.email = trimmedEmail;
      } else if (!trimmedEmail) {
        owner.email = undefined;
      }
    }

    if (phone !== undefined) {
      const trimmedPhone = String(phone || '').trim();
      if (!isValidPhone(trimmedPhone)) {
        return res.status(400).json({ message: 'Please enter a valid mobile number.' });
      }
      const normalizedPhone = normalizePhone(trimmedPhone);
      if (normalizedPhone !== owner.phone) {
        const dupPhone = await User.findOne({
          phone: normalizedPhone,
          _id: { $ne: owner._id },
        });
        if (dupPhone) {
          return res.status(409).json({ message: 'Another owner already uses this mobile number.' });
        }
      }
      owner.phone = normalizedPhone;
    }

    if (name !== undefined) owner.name = name.trim();
    if (vehicleNumber !== undefined) owner.vehicleNumber = vehicleNumber.trim().toUpperCase();
    if (vehicleModel !== undefined) owner.vehicleModel = vehicleModel.trim();
    if (notes !== undefined) owner.notes = notes.trim();
    if (typeof isActive === 'boolean') owner.isActive = isActive;

    await owner.save();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: owner._id,
      action: 'UPDATE_OWNER',
      entityType: 'user',
      entityId: owner._id,
      summary: `Updated owner record for ${owner.name}`,
    });

    res.json({
      message: 'Owner updated successfully.',
      owner: owner.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleOwnerStatus(req, res, next) {
  try {
    const owner = await User.findOne({ _id: req.params.id, role: 'owner' });
    if (!owner) {
      return res.status(404).json({ message: 'Owner not found.' });
    }

    owner.isActive = !owner.isActive;
    await owner.save();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: owner._id,
      action: owner.isActive ? 'ACTIVATE_OWNER' : 'DEACTIVATE_OWNER',
      entityType: 'user',
      entityId: owner._id,
      summary: `${owner.isActive ? 'Activated' : 'Deactivated'} owner account for ${owner.name}`,
    });

    res.json({
      message: `Owner account ${owner.isActive ? 'activated' : 'deactivated'}.`,
      owner: owner.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

export async function archiveOwner(req, res, next) {
  try {
    const owner = await User.findOne({ _id: req.params.id, role: 'owner' });
    if (!owner) {
      return res.status(404).json({ message: 'Owner not found.' });
    }

    const nextArchived = !owner.isArchived;
    owner.isArchived = nextArchived;
    owner.archivedAt = nextArchived ? new Date() : null;
    if (nextArchived) {
      owner.isActive = false;
    }
    await owner.save();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: owner._id,
      action: nextArchived ? 'ARCHIVE_OWNER' : 'RESTORE_OWNER',
      entityType: 'user',
      entityId: owner._id,
      summary: `${nextArchived ? 'Archived' : 'Restored'} owner ${owner.name} (financial history preserved)`,
    });

    res.json({
      message: nextArchived
        ? 'Owner archived. All earnings and payments remain preserved.'
        : 'Owner restored from archive.',
      owner: owner.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteOwner(req, res, next) {
  try {
    const owner = await User.findOne({ _id: req.params.id, role: 'owner' });
    if (!owner) {
      return res.status(404).json({ message: 'Owner not found.' });
    }

    const [earningCount, paymentCount] = await Promise.all([
      Earning.countDocuments({ ownerId: owner._id }),
      Payment.countDocuments({ ownerId: owner._id }),
    ]);

    if (earningCount > 0 || paymentCount > 0) {
      return res.status(409).json({
        message:
          'Cannot permanently delete an owner with existing financial records. Archive or deactivate this owner instead to preserve history.',
      });
    }

    await User.deleteOne({ _id: owner._id });

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      action: 'DELETE_OWNER',
      entityType: 'user',
      entityId: owner._id,
      summary: `Safely deleted owner record ${owner.name} (had 0 financial records)`,
    });

    res.json({ message: 'Owner record deleted.' });
  } catch (error) {
    next(error);
  }
}

export async function resetOwnerPassword(req, res, next) {
  try {
    const owner = await User.findOne({ _id: req.params.id, role: 'owner' }).select('+passwordHash');
    if (!owner) {
      return res.status(404).json({ message: 'Owner not found.' });
    }

    owner.passwordHash = await User.hashPassword(req.body.newPassword);
    owner.failedLoginAttempts = 0;
    owner.lockUntil = null;
    owner.sessionVersion = (owner.sessionVersion || 1) + 1;
    await owner.save();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: owner._id,
      action: 'RESET_OWNER_PASSWORD',
      entityType: 'user',
      entityId: owner._id,
      summary: `Reset credential password for owner ${owner.name}`,
    });

    res.json({ message: 'Owner password reset successfully.' });
  } catch (error) {
    next(error);
  }
}

export async function listEarnings(req, res, next) {
  try {
    const {
      ownerId,
      startDate,
      endDate,
      month,
      year,
      search = '',
      archived = 'active',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {
      ...buildDateFilter({ startDate, endDate, month, year }),
    };

    if (archived === 'archived') {
      filter.isArchived = true;
    } else if (archived !== 'all') {
      filter.isArchived = { $ne: true };
    }

    if (ownerId && mongoose.Types.ObjectId.isValid(ownerId)) {
      filter.ownerId = new mongoose.Types.ObjectId(ownerId);
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchingOwners = await User.find({
        role: 'owner',
        $or: [{ name: regex }, { vehicleNumber: regex }],
      })
        .select('_id')
        .lean();
      const ownerIds = matchingOwners.map((o) => o._id);
      filter.$or = [{ description: regex }, { dateString: regex }, { ownerId: { $in: ownerIds } }];
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const parsedPage = Math.max(Number(page) || 1, 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [earnings, totalCount, agg] = await Promise.all([
      Earning.find(filter)
        .sort({ dateString: -1, createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .populate('ownerId', 'name email vehicleNumber')
        .populate('createdBy', 'name')
        .lean(),
      Earning.countDocuments(filter),
      Earning.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    const dailyTotals = await Earning.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$dateString',
          total: { $sum: '$amount' },
          entries: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 31 },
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
    const { ownerId, date, amount, description = '' } = req.body;
    const owner = await User.findOne({ _id: ownerId, role: 'owner' });
    if (!owner) {
      return res.status(404).json({ message: 'Selected auto owner not found.' });
    }

    const parsedDate = parseDateInput(date);
    if (!parsedDate) {
      return res.status(400).json({ message: 'Invalid earning date. Use YYYY-MM-DD.' });
    }

    const numericAmount = Number(Number(amount).toFixed(2));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Earning amount must be greater than zero.' });
    }

    const earning = await Earning.create({
      ownerId: owner._id,
      date: parsedDate.date,
      dateString: parsedDate.dateString,
      year: parsedDate.year,
      month: parsedDate.month,
      amount: numericAmount,
      description: description.trim(),
      createdBy: req.user._id,
    });

    const populated = await Earning.findById(earning._id)
      .populate('ownerId', 'name email vehicleNumber')
      .lean();

    await Promise.all([
      createNotification({
        userId: req.user._id,
        title: 'Earning Recorded',
        message: `Added ₹${numericAmount.toLocaleString('en-IN')} for ${owner.name} on ${parsedDate.dateString}.`,
        type: 'earning',
        relatedId: earning._id,
      }),
      createNotification({
        userId: owner._id,
        title: 'Daily Earning Added',
        message: `₹${numericAmount.toLocaleString('en-IN')} earning recorded for ${parsedDate.dateString}${description ? ` (${description.trim()})` : ''}.`,
        type: 'earning',
        relatedId: earning._id,
      }),
      recordActivity({
        actorId: req.user._id,
        actorRole: 'admin',
        targetOwnerId: owner._id,
        action: 'ADD_EARNING',
        entityType: 'earning',
        entityId: earning._id,
        summary: `Added ₹${numericAmount.toLocaleString('en-IN')} earning for ${owner.name} on ${parsedDate.dateString}`,
        metadata: { amount: numericAmount, dateString: parsedDate.dateString },
      }),
    ]);

    return res.status(201).json({
      message: 'Earning added successfully.',
      earning: populated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function editEarning(req, res, next) {
  try {
    const earning = await Earning.findById(req.params.id);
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
      reason: reason?.trim() || 'Edited by admin',
      editedBy: req.user._id,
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
    earning.updatedBy = req.user._id;

    await earning.save();

    const populated = await Earning.findById(earning._id)
      .populate('ownerId', 'name email vehicleNumber')
      .lean();

    const ownerName = populated?.ownerId?.name || 'Owner';

    await Promise.all([
      createNotification({
        userId: earning.ownerId,
        title: 'Earning Entry Updated',
        message: `Earning on ${earning.dateString} was updated to ₹${numericAmount.toLocaleString('en-IN')}.`,
        type: 'earning',
        relatedId: earning._id,
      }),
      recordActivity({
        actorId: req.user._id,
        actorRole: 'admin',
        targetOwnerId: earning.ownerId,
        action: 'EDIT_EARNING',
        entityType: 'earning',
        entityId: earning._id,
        summary: `Updated earning for ${ownerName} on ${earning.dateString} to ₹${numericAmount.toLocaleString('en-IN')}`,
        metadata: { amount: numericAmount, reason: reason || 'Edited by admin' },
      }),
    ]);

    return res.json({
      message: 'Earning entry updated with audit trail.',
      earning: populated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function archiveEarning(req, res, next) {
  try {
    const earning = await Earning.findById(req.params.id).populate('ownerId', 'name');
    if (!earning) {
      return res.status(404).json({ message: 'Earning entry not found.' });
    }

    const nextArchived = !earning.isArchived;
    earning.isArchived = nextArchived;
    earning.archivedAt = nextArchived ? new Date() : null;
    earning.updatedBy = req.user._id;
    await earning.save();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: earning.ownerId?._id || earning.ownerId,
      action: nextArchived ? 'ARCHIVE_EARNING' : 'RESTORE_EARNING',
      entityType: 'earning',
      entityId: earning._id,
      summary: `${nextArchived ? 'Archived' : 'Restored'} ₹${earning.amount.toLocaleString('en-IN')} earning (${earning.dateString})`,
    });

    res.json({
      message: nextArchived ? 'Earning entry archived.' : 'Earning entry restored.',
      earning,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteEarning(req, res, next) {
  try {
    const earning = await Earning.findById(req.params.id).populate('ownerId', 'name');
    if (!earning) {
      return res.status(404).json({ message: 'Earning entry not found.' });
    }

    const snapshot = {
      ownerId: earning.ownerId?._id || earning.ownerId,
      ownerName: earning.ownerId?.name || 'Owner',
      amount: earning.amount,
      dateString: earning.dateString,
      description: earning.description,
    };

    await Earning.deleteOne({ _id: earning._id });

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: snapshot.ownerId,
      action: 'DELETE_EARNING',
      entityType: 'earning',
      entityId: earning._id,
      summary: `Deleted ₹${snapshot.amount.toLocaleString('en-IN')} earning for ${snapshot.ownerName} (${snapshot.dateString})`,
      metadata: snapshot,
    });

    res.json({ message: 'Earning entry deleted.' });
  } catch (error) {
    next(error);
  }
}

export async function listPayments(req, res, next) {
  try {
    const {
      ownerId,
      method,
      startDate,
      endDate,
      month,
      year,
      search = '',
      archived = 'active',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {
      status: 'confirmed',
      ...buildDateFilter({ startDate, endDate, month, year }),
    };

    if (archived === 'archived') {
      filter.isArchived = true;
    } else if (archived !== 'all') {
      filter.isArchived = { $ne: true };
    }

    if (ownerId && mongoose.Types.ObjectId.isValid(ownerId)) {
      filter.ownerId = new mongoose.Types.ObjectId(ownerId);
    }

    if (method && ['Cash', 'UPI', 'Bank Transfer'].includes(method)) {
      filter.method = method;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchingOwners = await User.find({
        role: 'owner',
        $or: [{ name: regex }, { vehicleNumber: regex }],
      })
        .select('_id')
        .lean();
      const ownerIds = matchingOwners.map((o) => o._id);
      filter.$or = [
        { transactionRef: regex },
        { description: regex },
        { dateString: regex },
        { ownerId: { $in: ownerIds } },
      ];
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const parsedPage = Math.max(Number(page) || 1, 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [payments, totalCount, agg] = await Promise.all([
      Payment.find(filter)
        .sort({ dateString: -1, createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .populate('ownerId', 'name email vehicleNumber')
        .populate('createdBy', 'name')
        .lean(),
      Payment.countDocuments(filter),
      Payment.aggregate([
        { $match: filter },
        { $group: { _id: null, totalReceived: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      payments,
      pagination: {
        total: totalCount,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(totalCount / parsedLimit) || 1,
      },
      totalReceived: Number((agg[0]?.totalReceived || 0).toFixed(2)),
    });
  } catch (error) {
    next(error);
  }
}

export async function recordPayment(req, res, next) {
  try {
    const {
      ownerId,
      amount,
      date,
      method,
      transactionRef = '',
      description = '',
      idempotencyKey,
    } = req.body;

    const owner = await User.findOne({ _id: ownerId, role: 'owner' });
    if (!owner) {
      return res.status(404).json({ message: 'Selected auto owner not found.' });
    }

    const parsedDate = parseDateInput(date);
    if (!parsedDate) {
      return res.status(400).json({ message: 'Invalid payment date. Use YYYY-MM-DD.' });
    }

    const numericAmount = Number(Number(amount).toFixed(2));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than zero.' });
    }

    const twentySecondsAgo = new Date(Date.now() - 20 * 1000);
    const duplicateRecent = await Payment.findOne({
      ownerId: owner._id,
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
      ownerId: owner._id,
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
      createdBy: req.user._id,
    });

    const populated = await Payment.findById(payment._id)
      .populate('ownerId', 'name email vehicleNumber')
      .lean();

    await Promise.all([
      createNotification({
        userId: req.user._id,
        title: 'Payment Recorded',
        message: `₹${numericAmount.toLocaleString('en-IN')} (${method}) recorded from ${owner.name}.`,
        type: 'payment',
        relatedId: payment._id,
      }),
      createNotification({
        userId: owner._id,
        title: 'Payment Recorded',
        message: `₹${numericAmount.toLocaleString('en-IN')} payment via ${method} recorded on ${parsedDate.dateString}.`,
        type: 'payment',
        relatedId: payment._id,
      }),
      recordActivity({
        actorId: req.user._id,
        actorRole: 'admin',
        targetOwnerId: owner._id,
        action: 'RECORD_PAYMENT',
        entityType: 'payment',
        entityId: payment._id,
        summary: `Recorded ₹${numericAmount.toLocaleString('en-IN')} (${method}) payment from ${owner.name}`,
        metadata: { amount: numericAmount, method, dateString: parsedDate.dateString },
      }),
    ]);

    return res.status(201).json({
      message: 'Payment recorded successfully.',
      payment: populated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function editPayment(req, res, next) {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    const { date, amount, method, transactionRef, description, reason } = req.body;
    const parsedDate = date ? parseDateInput(date) : null;
    if (date && !parsedDate) {
      return res.status(400).json({ message: 'Invalid payment date. Use YYYY-MM-DD.' });
    }

    const numericAmount = amount !== undefined ? Number(Number(amount).toFixed(2)) : payment.amount;
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than zero.' });
    }

    const nextDateString = parsedDate ? parsedDate.dateString : payment.dateString;
    const nextMethod = method || payment.method;
    const nextRef = transactionRef !== undefined ? transactionRef.trim() : payment.transactionRef;
    const nextDesc = description !== undefined ? description.trim() : payment.description;

    payment.editHistory.push({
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
      reason: reason?.trim() || 'Edited by admin',
      editedBy: req.user._id,
      editedAt: new Date(),
    });

    if (parsedDate) {
      payment.date = parsedDate.date;
      payment.dateString = parsedDate.dateString;
      payment.year = parsedDate.year;
      payment.month = parsedDate.month;
    }
    payment.amount = numericAmount;
    payment.method = nextMethod;
    payment.transactionRef = nextRef;
    payment.description = nextDesc;
    payment.updatedBy = req.user._id;

    await payment.save();

    const populated = await Payment.findById(payment._id)
      .populate('ownerId', 'name email vehicleNumber')
      .lean();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: payment.ownerId,
      action: 'EDIT_PAYMENT',
      entityType: 'payment',
      entityId: payment._id,
      summary: `Updated payment for ${populated?.ownerId?.name || 'Owner'} on ${payment.dateString} to ₹${numericAmount.toLocaleString('en-IN')} (${nextMethod})`,
      metadata: { amount: numericAmount, method: nextMethod, reason: reason || 'Edited by admin' },
    });

    return res.json({
      message: 'Payment record updated with audit trail.',
      payment: populated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function archivePayment(req, res, next) {
  try {
    const payment = await Payment.findById(req.params.id).populate('ownerId', 'name');
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    const nextArchived = !payment.isArchived;
    payment.isArchived = nextArchived;
    payment.archivedAt = nextArchived ? new Date() : null;
    payment.updatedBy = req.user._id;
    await payment.save();

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: payment.ownerId?._id || payment.ownerId,
      action: nextArchived ? 'ARCHIVE_PAYMENT' : 'RESTORE_PAYMENT',
      entityType: 'payment',
      entityId: payment._id,
      summary: `${nextArchived ? 'Archived' : 'Restored'} ₹${payment.amount.toLocaleString('en-IN')} (${payment.method}) payment`,
    });

    res.json({
      message: nextArchived ? 'Payment archived.' : 'Payment restored.',
      payment,
    });
  } catch (error) {
    next(error);
  }
}

export async function deletePayment(req, res, next) {
  try {
    const payment = await Payment.findById(req.params.id).populate('ownerId', 'name');
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    const snapshot = {
      ownerId: payment.ownerId?._id || payment.ownerId,
      ownerName: payment.ownerId?.name || 'Owner',
      amount: payment.amount,
      method: payment.method,
      dateString: payment.dateString,
    };

    await Payment.deleteOne({ _id: payment._id });

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      targetOwnerId: snapshot.ownerId,
      action: 'DELETE_PAYMENT',
      entityType: 'payment',
      entityId: payment._id,
      summary: `Deleted ₹${snapshot.amount.toLocaleString('en-IN')} (${snapshot.method}) payment for ${snapshot.ownerName}`,
      metadata: snapshot,
    });

    res.json({ message: 'Payment record deleted.' });
  } catch (error) {
    next(error);
  }
}

async function buildAdminReportPayload(query) {
  const { ownerId, periodType = 'all', month, year, startDate, endDate } = query;
  const settings = await getGlobalSettings();

  let effectiveDateFilter = {};
  let periodLabel = 'All Time';

  if (periodType === 'monthly' && year && month) {
    effectiveDateFilter = buildDateFilter({ year, month });
    periodLabel = `${getMonthLabel(Number(month))} ${year}`;
  } else if (periodType === 'yearly' && year) {
    effectiveDateFilter = buildDateFilter({ year });
    periodLabel = `Year ${year}`;
  } else if (periodType === 'custom' && (startDate || endDate)) {
    effectiveDateFilter = buildDateFilter({ startDate, endDate });
    periodLabel = `${startDate || 'Start'} to ${endDate || 'Present'}`;
  } else if (startDate || endDate || month || year) {
    effectiveDateFilter = buildDateFilter({ startDate, endDate, month, year });
    if (month && year) periodLabel = `${getMonthLabel(Number(month))} ${year}`;
    else if (year) periodLabel = `Year ${year}`;
    else periodLabel = `${startDate || 'Start'} to ${endDate || 'Present'}`;
  }

  let selectedOwner = null;
  const baseFilter = { ...effectiveDateFilter, isArchived: { $ne: true } };
  if (ownerId && ownerId !== 'all' && mongoose.Types.ObjectId.isValid(ownerId)) {
    selectedOwner = await User.findOne({ _id: ownerId, role: 'owner' }).lean();
    if (selectedOwner) {
      baseFilter.ownerId = selectedOwner._id;
    }
  }

  const [earnings, payments, owners] = await Promise.all([
    Earning.find(baseFilter)
      .sort({ dateString: -1, createdAt: -1 })
      .populate('ownerId', 'name email vehicleNumber')
      .lean(),
    Payment.find({ ...baseFilter, status: 'confirmed' })
      .sort({ dateString: -1, createdAt: -1 })
      .populate('ownerId', 'name email vehicleNumber')
      .lean(),
    selectedOwner
      ? Promise.resolve([selectedOwner])
      : User.find({ role: 'owner', isArchived: { $ne: true } }).sort({ name: 1 }).lean(),
  ]);

  const totalEarnings = Number(earnings.reduce((acc, item) => acc + item.amount, 0).toFixed(2));
  const totalReceived = Number(payments.reduce((acc, item) => acc + item.amount, 0).toFixed(2));
  const pendingBalance = Number((totalEarnings - totalReceived).toFixed(2));

  let ownerBreakdown = [];
  if (!selectedOwner && owners.length > 0) {
    const summaryMap = await getOwnerWiseSummaryMap(
      effectiveDateFilter,
      owners.map((o) => o._id)
    );
    ownerBreakdown = owners.map((owner) => {
      const fin = summaryMap.get(String(owner._id)) || {
        totalEarnings: 0,
        totalReceived: 0,
        pendingBalance: 0,
      };
      return {
        ownerId: owner._id,
        name: owner.name,
        email: owner.email,
        vehicleNumber: owner.vehicleNumber,
        totalEarnings: fin.totalEarnings,
        totalReceived: fin.totalReceived,
        pendingBalance: fin.pendingBalance,
      };
    });
  }

  return {
    settings,
    periodLabel,
    owner: selectedOwner,
    summary: {
      totalEarnings,
      totalReceived,
      pendingBalance,
      earningCount: earnings.length,
      paymentCount: payments.length,
    },
    ownerBreakdown,
    earnings,
    payments,
  };
}

export async function getReportSummary(req, res, next) {
  try {
    const payload = await buildAdminReportPayload(req.query);
    res.json({
      periodLabel: payload.periodLabel,
      owner: payload.owner,
      summary: payload.summary,
      ownerBreakdown: payload.ownerBreakdown,
      earnings: payload.earnings,
      payments: payload.payments,
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadReportPDF(req, res, next) {
  try {
    const payload = await buildAdminReportPayload(req.query);
    const title = payload.owner ? `${payload.owner.name} Statement` : 'Autoz Fleet Financial Report';
    const fileSlug = payload.owner
      ? `autoz-${payload.owner.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      : 'autoz-fleet-report';

    streamStatementPDF(res, {
      title,
      companyName: payload.settings.companyName,
      supportEmail: payload.settings.supportEmail,
      supportPhone: payload.settings.supportPhone,
      currencySymbol: payload.settings.currencySymbol,
      periodLabel: payload.periodLabel,
      owner: payload.owner,
      summary: payload.summary,
      earnings: payload.earnings,
      payments: payload.payments,
      ownerBreakdown: payload.ownerBreakdown,
      fileName: `${fileSlug}.pdf`,
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadReportExcel(req, res, next) {
  try {
    const payload = await buildAdminReportPayload(req.query);
    const fileSlug = payload.owner
      ? `autoz-${payload.owner.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      : 'autoz-fleet-report';

    await streamReportExcel(res, {
      companyName: payload.settings.companyName,
      periodLabel: payload.periodLabel,
      summary: payload.summary,
      earnings: payload.earnings,
      payments: payload.payments,
      ownerBreakdown: payload.ownerBreakdown,
      fileName: `${fileSlug}.xlsx`,
    });
  } catch (error) {
    next(error);
  }
}

export async function getActivityLogs(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 150);
    const logs = await ActivityLog.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('actorId', 'name role')
      .populate('targetOwnerId', 'name vehicleNumber')
      .lean();

    res.json({ logs });
  } catch (error) {
    next(error);
  }
}

export async function getSettings(_req, res, next) {
  try {
    const settings = await getGlobalSettings();
    res.json({ settings });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const {
      companyName,
      currencySymbol,
      dateFormat,
      defaultDailyTarget,
      supportPhone,
      supportEmail,
      address,
      notificationPrefs,
    } = req.body;

    const updateSet = { updatedBy: req.user._id };
    if (companyName !== undefined) updateSet.companyName = companyName.trim();
    if (currencySymbol !== undefined) updateSet.currencySymbol = currencySymbol.trim();
    if (dateFormat !== undefined) updateSet.dateFormat = dateFormat;
    if (defaultDailyTarget !== undefined) updateSet.defaultDailyTarget = Number(defaultDailyTarget);
    if (supportPhone !== undefined) updateSet.supportPhone = supportPhone.trim();
    if (supportEmail !== undefined) updateSet.supportEmail = supportEmail.trim();
    if (address !== undefined) updateSet.address = address.trim();
    if (notificationPrefs && typeof notificationPrefs === 'object') {
      updateSet.notificationPrefs = {
        earningAlerts: Boolean(notificationPrefs.earningAlerts),
        paymentAlerts: Boolean(notificationPrefs.paymentAlerts),
        securityAlerts: Boolean(notificationPrefs.securityAlerts),
      };
    }

    const settings = await Setting.findOneAndUpdate(
      { key: 'global' },
      { $set: updateSet },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      action: 'UPDATE_SETTINGS',
      entityType: 'setting',
      entityId: settings._id,
      summary: 'Updated application preferences and settings',
    });

    res.json({
      message: 'Settings saved successfully.',
      settings,
    });
  } catch (error) {
    next(error);
  }
}

export async function getBackupSummary(_req, res, next) {
  try {
    const [ownersCount, archivedOwnersCount, earningsCount, paymentsCount, activityCount, settings] =
      await Promise.all([
        User.countDocuments({ role: 'owner', isArchived: { $ne: true } }),
        User.countDocuments({ role: 'owner', isArchived: true }),
        Earning.countDocuments({ isArchived: { $ne: true } }),
        Payment.countDocuments({ isArchived: { $ne: true } }),
        ActivityLog.countDocuments({}),
        getGlobalSettings(),
      ]);

    res.json({
      backup: {
        ownersCount,
        archivedOwnersCount,
        earningsCount,
        paymentsCount,
        activityCount,
        databaseStatus: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        lastBackupExportAt: settings.lastBackupExportAt || null,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function exportBackupJSON(req, res, next) {
  try {
    const [owners, earnings, payments, settings, activityLogs] = await Promise.all([
      User.find({ role: 'owner' }).lean(),
      Earning.find({}).lean(),
      Payment.find({}).lean(),
      Setting.findOne({ key: 'global' }).lean(),
      ActivityLog.find({}).sort({ createdAt: -1 }).limit(500).lean(),
    ]);

    const sanitizedOwners = owners.map(({ passwordHash, failedLoginAttempts, lockUntil, ...rest }) => rest);

    await Setting.findOneAndUpdate(
      { key: 'global' },
      { $set: { lastBackupExportAt: new Date(), updatedBy: req.user._id } },
      { upsert: true }
    );

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'admin',
      action: 'EXPORT_BACKUP',
      entityType: 'system',
      summary: 'Exported full JSON fleet data backup',
    });

    const timestamp = getTodayDateString();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="autoz-backup-${timestamp}.json"`);
    res.send(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          version: '1.0',
          settings,
          owners: sanitizedOwners,
          earnings,
          payments,
          activityLogs,
        },
        null,
        2
      )
    );
  } catch (error) {
    next(error);
  }
}
