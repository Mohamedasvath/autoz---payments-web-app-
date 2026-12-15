import { Router } from 'express';
import { body } from 'express-validator';
import {
  changePassword,
  forgotPassword,
  getMe,
  invalidateAllSessions,
  login,
  logout,
  registerOwner,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimiter.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

// Public Owner Registration (assigns role: 'owner' only)
router.post(
  '/register',
  loginLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Full name must be between 2 and 80 characters'),
    body('shopName').optional().trim().isLength({ max: 100 }),
    body('phone').trim().notEmpty().withMessage('Mobile number is required'),
    body('email')
      .optional({ values: 'falsy' })
      .trim()
      .toLowerCase()
      .isEmail()
      .withMessage('Please enter a valid email address'),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters'),
    body('confirmPassword')
      .custom((val, { req }) => val === req.body.password)
      .withMessage('Password and confirm password must match'),
    handleValidation,
  ],
  registerOwner
);

router.post(
  '/login',
  loginLimiter,
  [body('password').notEmpty().withMessage('Password is required'), handleValidation],
  login
);

router.post(
  '/forgot-password',
  loginLimiter,
  [body('identifier').trim().notEmpty().withMessage('Mobile number or email is required'), handleValidation],
  forgotPassword
);

router.post(
  '/reset-password',
  loginLimiter,
  [
    body('identifier').trim().notEmpty().withMessage('Mobile number or email is required'),
    body('code').trim().isLength({ min: 6, max: 6 }).withMessage('Enter the 6-digit recovery code'),
    body('newPassword').isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
    handleValidation,
  ],
  resetPassword
);

router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2 to 80 characters'),
    body('shopName').optional().trim().isLength({ max: 100 }),
    body('email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail().withMessage('Valid email is required'),
    body('phone').optional().trim().isLength({ max: 20 }).withMessage('Phone number is too long'),
    body('vehicleNumber').optional().trim().isLength({ max: 30 }),
    body('vehicleModel').optional().trim().isLength({ max: 60 }),
    handleValidation,
  ],
  updateProfile
);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be at least 8 characters'),
    handleValidation,
  ],
  changePassword
);

router.post('/logout', logout);
router.post('/logout-all', protect, invalidateAllSessions);

export default router;
