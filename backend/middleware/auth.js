import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const COOKIE_NAME = 'autoz_token';

function parseCookies(cookieHeader = '') {
  const map = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      map[key] = decodeURIComponent(val);
    }
  }
  return map;
}

function isCrossOriginHttps(res) {
  if (process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER)) {
    return true;
  }
  const req = res?.req;
  if (!req) return false;
  return Boolean(req.secure || req.headers?.['x-forwarded-proto'] === 'https');
}

export function setAuthCookie(res, token, rememberMe = true) {
  const isCrossSite = isCrossOriginHttps(res);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isCrossSite,
    sameSite: isCrossSite ? 'none' : 'lax',
    path: '/',
    ...(rememberMe ? { maxAge: 30 * 24 * 60 * 60 * 1000 } : {}),
  });
}

export function clearAuthCookie(res) {
  const isCrossSite = isCrossOriginHttps(res);
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isCrossSite,
    sameSite: isCrossSite ? 'none' : 'lax',
    path: '/',
  });
}

export function signAuthToken(user, expiresIn = process.env.JWT_EXPIRES_IN || '7d') {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign(
    {
      id: String(user._id),
      role: user.role,
      sv: user.sessionVersion || 1,
    },
    secret,
    { expiresIn }
  );
}

/**
 * Verifies Bearer JWT token or HttpOnly cookie and loads active user from MongoDB.
 */
export async function protect(req, res, next) {
  try {
    let token = '';
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.headers.cookie) {
      const cookies = parseCookies(req.headers.cookie);
      token = cookies[COOKIE_NAME] || '';
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server authentication configuration error.' });
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'Account not found or no longer exists.' });
    }

    if (!user.isActive || user.isArchived) {
      return res.status(403).json({ message: 'Your account is deactivated. Contact administrator.' });
    }

    if (decoded.sv && user.sessionVersion && decoded.sv !== user.sessionVersion) {
      return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired or invalid token. Please log in again.' });
    }
    return next(error);
  }
}

/**
 * Restricts route access to specified user roles.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: administrator access required.' });
    }
    return next();
  };
}

/**
 * Strictly isolates owner routes to the authenticated owner's ID from JWT.
 * Rejects any attempt to specify another ownerId in params, query, or body with 403.
 */
export function enforceOwnerIsolation(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  if (req.user.role !== 'owner') {
    return res.status(403).json({ message: 'Forbidden: owner access required.' });
  }

  const authenticatedId = String(req.user._id);
  const candidateIds = [
    req.params?.ownerId,
    req.query?.ownerId,
    req.body?.ownerId,
    req.query?.userId,
    req.body?.userId,
  ].filter((val) => val !== undefined && val !== null && String(val).trim() !== '');

  for (const candidate of candidateIds) {
    if (String(candidate).trim() !== authenticatedId) {
      return res.status(403).json({
        message: 'Forbidden: you are not permitted to access another owner’s data.',
      });
    }
  }

  req.ownerId = req.user._id;
  return next();
}
