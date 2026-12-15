import crypto from 'node:crypto';
import User from '../models/User.js';
import Setting from '../models/Setting.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/auth.js';
import { createNotification, recordActivity } from '../utils/logger.js';
import { isValidPhone, normalizePhone } from '../utils/phoneUtils.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const RESET_EXPIRY_MS = 10 * 60 * 1000;

async function findOwnerByIdentifier(rawIdentifier) {
  const trimmed = String(rawIdentifier || '').trim();
  if (!trimmed) return { error: 'Mobile number or email address is required.' };

  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return { error: 'Please enter a valid email address.' };
    }
    const user = await User.findOne({ email }).select(
      '+passwordHash +failedLoginAttempts +lockUntil +resetTokenHash +resetTokenExpiresAt'
    );
    return { user };
  }

  if (!isValidPhone(trimmed)) {
    return { error: 'Please enter a valid 10-digit Indian mobile number or email.' };
  }

  const normalizedPhone = normalizePhone(trimmed);
  const user = await User.findOne({
    $or: [{ phone: normalizedPhone }, { phone: trimmed }],
  }).select('+passwordHash +failedLoginAttempts +lockUntil +resetTokenHash +resetTokenExpiresAt');

  return { user };
}

export async function registerOwner(req, res, next) {
  try {
    const {
      name,
      shopName = '',
      phone,
      email = '',
      password,
      confirmPassword,
      acceptedTerms,
    } = req.body;

    if (acceptedTerms === false) {
      return res
        .status(400)
        .json({ message: 'You must agree to the Terms & Conditions and Privacy Policy.' });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit Indian mobile number.' });
    }

    if (!password || String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password do not match.' });
    }

    const normalizedPhone = normalizePhone(phone);
    const existingPhone = await User.findOne({ phone: normalizedPhone });
    if (existingPhone) {
      return res.status(409).json({ message: 'An account with this mobile number already exists.' });
    }

    const trimmedEmail = String(email || '').trim().toLowerCase();
    if (trimmedEmail) {
      const existingEmail = await User.findOne({ email: trimmedEmail });
      if (existingEmail) {
        return res.status(409).json({ message: 'An account with this email address already exists.' });
      }
    }

    const passwordHash = await User.hashPassword(password);
    // Single application role: always 'owner'
    const owner = await User.create({
      name: name.trim(),
      shopName: String(shopName || '').trim(),
      phone: normalizedPhone,
      ...(trimmedEmail ? { email: trimmedEmail } : {}),
      passwordHash,
      role: 'owner',
      isActive: true,
      isArchived: false,
      termsAcceptedAt: acceptedTerms ? new Date() : null,
      lastLoginAt: new Date(),
    });

    await Setting.findOneAndUpdate(
      { key: 'global' },
      { $setOnInsert: { key: 'global', companyName: 'AUTOZ' } },
      { upsert: true, returnDocument: 'after' }
    );

    const token = signAuthToken(owner);
    setAuthCookie(res, token, true);

    await Promise.all([
      createNotification({
        userId: owner._id,
        title: 'Welcome to AUTOZ',
        message: `Hi ${owner.name}, your AUTOZ owner account is ready.`,
        type: 'account',
        relatedId: owner._id,
      }),
      recordActivity({
        actorId: owner._id,
        actorRole: 'owner',
        targetOwnerId: owner._id,
        action: 'OWNER_REGISTER',
        entityType: 'user',
        entityId: owner._id,
        summary: `${owner.name} created an owner account`,
      }),
    ]);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: owner.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const rawIdentifier = String(req.body.identifier ?? req.body.email ?? '').trim();
    const { password, rememberMe } = req.body;

    const { user, error } = await findOwnerByIdentifier(rawIdentifier);
    if (error) {
      return res.status(400).json({ message: error });
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid mobile number, email, or password.' });
    }

    if (user.isLocked()) {
      const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(429).json({
        message: `Account temporarily locked due to failed attempts. Try again in ${minutesLeft} minute(s).`,
      });
    }

    if (user.role !== 'owner') {
      return res.status(403).json({
        message: 'This application supports Owner accounts only.',
      });
    }

    if (!user.isActive || user.isArchived) {
      return res.status(403).json({
        message: 'Your account is currently inactive.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const attempts = (user.failedLoginAttempts || 0) + 1;
      const update = { failedLoginAttempts: attempts };
      if (attempts >= MAX_FAILED_ATTEMPTS) {
        update.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      }
      await User.updateOne({ _id: user._id }, { $set: update });

      return res.status(401).json({ message: 'Invalid mobile number, email, or password.' });
    }

    await User.updateOne(
      { _id: user._id },
      { $set: { failedLoginAttempts: 0, lockUntil: null, lastLoginAt: new Date() } }
    );

    const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRES_IN || '7d';
    const token = signAuthToken(user, expiresIn);
    setAuthCookie(res, token, Boolean(rememberMe));

    await recordActivity({
      actorId: user._id,
      actorRole: 'owner',
      targetOwnerId: user._id,
      action: 'LOGIN',
      entityType: 'user',
      entityId: user._id,
      summary: `${user.name} signed in`,
    });

    const safeUser = user.toJSON();
    safeUser.lastLoginAt = new Date();

    return res.json({
      token,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const rawIdentifier = String(req.body.identifier || '').trim();
    const { user, error } = await findOwnerByIdentifier(rawIdentifier);
    if (error) {
      return res.status(400).json({ message: error });
    }

    if (user && user.role === 'owner' && user.isActive && !user.isArchived) {
      const code = String(crypto.randomInt(100000, 1000000));
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            resetTokenHash: codeHash,
            resetTokenExpiresAt: new Date(Date.now() + RESET_EXPIRY_MS),
          },
        }
      );

      if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
        console.info(`[AUTOZ Password Recovery] Recovery code for ${user.phone || user.email}: ${code}`);
      }
    }

    return res.json({
      message:
        'If a registered owner account matches those details, a 6-digit password recovery code has been issued (valid for 10 minutes).',
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { identifier, code, newPassword, confirmPassword } = req.body;

    if (!newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters.' });
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const { user, error } = await findOwnerByIdentifier(identifier);
    if (error) {
      return res.status(400).json({ message: error });
    }

    if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired recovery code.' });
    }

    if (user.resetTokenExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ message: 'Recovery code has expired. Please request a new one.' });
    }

    const suppliedHash = crypto.createHash('sha256').update(String(code || '').trim()).digest('hex');
    if (suppliedHash !== user.resetTokenHash) {
      return res.status(400).json({ message: 'Invalid recovery code.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.sessionVersion = (user.sessionVersion || 1) + 1;
    await user.save();

    await recordActivity({
      actorId: user._id,
      actorRole: 'owner',
      targetOwnerId: user._id,
      action: 'PASSWORD_RESET',
      entityType: 'user',
      entityId: user._id,
      summary: `${user.name} reset their password`,
    });

    return res.json({
      message: 'Password reset successful. You can now sign in with your new password.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    let settings = await Setting.findOne({ key: 'global' }).lean();
    if (!settings) {
      settings = {
        companyName: 'AUTOZ',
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
      };
    }

    res.json({
      user: req.user,
      settings: {
        companyName: settings.companyName,
        currencySymbol: settings.currencySymbol,
        dateFormat: settings.dateFormat || 'DD MMM YYYY',
        defaultDailyTarget: settings.defaultDailyTarget,
        supportPhone: settings.supportPhone,
        supportEmail: settings.supportEmail,
        address: settings.address || '',
        notificationPrefs: settings.notificationPrefs || {
          earningAlerts: true,
          paymentAlerts: true,
          securityAlerts: true,
        },
        lastBackupExportAt: settings.lastBackupExportAt || null,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, shopName, phone, email, vehicleNumber, vehicleModel } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name.trim();
    if (shopName !== undefined) updates.shopName = String(shopName).trim();
    if (vehicleNumber !== undefined) updates.vehicleNumber = vehicleNumber.trim().toUpperCase();
    if (vehicleModel !== undefined) updates.vehicleModel = vehicleModel.trim();

    if (phone !== undefined) {
      const trimmedPhone = phone.trim();
      if (!isValidPhone(trimmedPhone)) {
        return res.status(400).json({ message: 'Please provide a valid 10-digit Indian mobile number.' });
      }
      const normalizedPhone = normalizePhone(trimmedPhone);
      if (normalizedPhone !== req.user.phone) {
        const dupPhone = await User.findOne({ phone: normalizedPhone, _id: { $ne: req.user._id } });
        if (dupPhone) {
          return res.status(409).json({ message: 'This mobile number is already registered.' });
        }
        updates.phone = normalizedPhone;
      }
    }

    if (email !== undefined) {
      const normalized = email.toLowerCase().trim();
      if (normalized && normalized !== req.user.email) {
        const existing = await User.findOne({ email: normalized, _id: { $ne: req.user._id } });
        if (existing) {
          return res.status(409).json({ message: 'Another account already uses this email.' });
        }
        updates.email = normalized;
      } else if (!normalized) {
        updates.email = undefined;
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'owner',
      targetOwnerId: req.user._id,
      action: 'UPDATE_PROFILE',
      entityType: 'user',
      entityId: req.user._id,
      summary: `${updatedUser.name} updated profile details`,
    });

    return res.json({
      message: 'Profile updated successfully.',
      user: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const valid = await user.comparePassword(currentPassword);
    if (!valid) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from current password.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.sessionVersion = (user.sessionVersion || 1) + 1;
    await user.save();

    const freshToken = signAuthToken(user);
    setAuthCookie(res, freshToken, true);

    await Promise.all([
      createNotification({
        userId: user._id,
        title: 'Password Updated',
        message: 'Your account password was changed successfully.',
        type: 'account',
      }),
      recordActivity({
        actorId: user._id,
        actorRole: 'owner',
        targetOwnerId: user._id,
        action: 'CHANGE_PASSWORD',
        entityType: 'user',
        entityId: user._id,
        summary: `${user.name} changed account password`,
      }),
    ]);

    return res.json({
      message: 'Password updated successfully.',
      token: freshToken,
    });
  } catch (error) {
    return next(error);
  }
}

export async function invalidateAllSessions(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { sessionVersion: 1 } },
      { returnDocument: 'after' }
    );

    await recordActivity({
      actorId: req.user._id,
      actorRole: 'owner',
      targetOwnerId: req.user._id,
      action: 'REVOKE_SESSIONS',
      entityType: 'user',
      entityId: req.user._id,
      summary: `${user.name} signed out all other sessions`,
    });

    const freshToken = signAuthToken(user);
    setAuthCookie(res, freshToken, true);
    return res.json({
      message: 'All other sessions have been signed out.',
      token: freshToken,
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.json({ message: 'Signed out successfully.' });
}
