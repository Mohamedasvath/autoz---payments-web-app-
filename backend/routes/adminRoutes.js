import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  addEarning,
  archiveEarning,
  archiveOwner,
  archivePayment,
  createOwner,
  deleteEarning,
  deleteOwner,
  deletePayment,
  downloadReportExcel,
  downloadReportPDF,
  editEarning,
  editPayment,
  exportBackupJSON,
  getActivityLogs,
  getBackupSummary,
  getDashboard,
  getOwnerById,
  getReportSummary,
  getSettings,
  listEarnings,
  listOwners,
  listPayments,
  recordPayment,
  resetOwnerPassword,
  toggleOwnerStatus,
  updateOwner,
  updateSettings,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { PAYMENT_METHODS } from '../models/Payment.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);

// Owners CRUD
router.get('/owners', listOwners);

router.post(
  '/owners',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2 to 80 characters'),
    body('phone').trim().notEmpty().withMessage('Mobile number is required'),
    body('email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail().withMessage('Please enter a valid email address'),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters'),
    body('confirmPassword')
      .custom((val, { req }) => val === req.body.password)
      .withMessage('Password and confirm password must match'),
    body('isActive').optional().isBoolean(),
    body('vehicleNumber').optional().trim().isLength({ max: 30 }),
    body('vehicleModel').optional().trim().isLength({ max: 60 }),
    handleValidation,
  ],
  createOwner
);

router.get(
  '/owners/:id',
  [param('id').isMongoId().withMessage('Invalid owner ID'), handleValidation],
  getOwnerById
);

router.put(
  '/owners/:id',
  [
    param('id').isMongoId().withMessage('Invalid owner ID'),
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail(),
    handleValidation,
  ],
  updateOwner
);

router.patch(
  '/owners/:id/status',
  [param('id').isMongoId().withMessage('Invalid owner ID'), handleValidation],
  toggleOwnerStatus
);

router.patch(
  '/owners/:id/archive',
  [param('id').isMongoId().withMessage('Invalid owner ID'), handleValidation],
  archiveOwner
);

router.delete(
  '/owners/:id',
  [param('id').isMongoId().withMessage('Invalid owner ID'), handleValidation],
  deleteOwner
);

router.patch(
  '/owners/:id/reset-password',
  [
    param('id').isMongoId().withMessage('Invalid owner ID'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters'),
    handleValidation,
  ],
  resetOwnerPassword
);

// Earnings CRUD
router.get('/earnings', listEarnings);

router.post(
  '/earnings',
  [
    body('ownerId').isMongoId().withMessage('Please select a valid owner'),
    body('date').notEmpty().withMessage('Earning date is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Earning amount must be greater than zero'),
    body('description').optional().trim().isLength({ max: 240 }),
    handleValidation,
  ],
  addEarning
);

router.put(
  '/earnings/:id',
  [
    param('id').isMongoId().withMessage('Invalid earning ID'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('description').optional().trim().isLength({ max: 240 }),
    body('reason').optional().trim().isLength({ max: 200 }),
    handleValidation,
  ],
  editEarning
);

router.patch(
  '/earnings/:id/archive',
  [param('id').isMongoId().withMessage('Invalid earning ID'), handleValidation],
  archiveEarning
);

router.delete(
  '/earnings/:id',
  [param('id').isMongoId().withMessage('Invalid earning ID'), handleValidation],
  deleteEarning
);

// Payments CRUD
router.get('/payments', listPayments);

router.post(
  '/payments',
  [
    body('ownerId').isMongoId().withMessage('Please select a valid owner'),
    body('amount').isFloat({ gt: 0 }).withMessage('Payment amount must be greater than zero'),
    body('date').notEmpty().withMessage('Payment date is required'),
    body('method')
      .isIn(PAYMENT_METHODS)
      .withMessage('Payment method must be Cash, UPI, or Bank Transfer'),
    body('transactionRef').optional().trim().isLength({ max: 100 }),
    body('description').optional().trim().isLength({ max: 240 }),
    handleValidation,
  ],
  recordPayment
);

router.put(
  '/payments/:id',
  [
    param('id').isMongoId().withMessage('Invalid payment ID'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('method')
      .optional()
      .isIn(PAYMENT_METHODS)
      .withMessage('Payment method must be Cash, UPI, or Bank Transfer'),
    body('transactionRef').optional().trim().isLength({ max: 100 }),
    body('description').optional().trim().isLength({ max: 240 }),
    body('reason').optional().trim().isLength({ max: 200 }),
    handleValidation,
  ],
  editPayment
);

router.patch(
  '/payments/:id/archive',
  [param('id').isMongoId().withMessage('Invalid payment ID'), handleValidation],
  archivePayment
);

router.delete(
  '/payments/:id',
  [param('id').isMongoId().withMessage('Invalid payment ID'), handleValidation],
  deletePayment
);

// Reports
router.get('/reports/summary', getReportSummary);
router.get('/reports/pdf', downloadReportPDF);
router.get('/reports/excel', downloadReportExcel);

// Activity, Settings & Backup
router.get('/activity', getActivityLogs);
router.get('/settings', getSettings);
router.put(
  '/settings',
  [
    body('companyName').optional().trim().isLength({ min: 2, max: 80 }),
    body('currencySymbol').optional().trim().isLength({ min: 1, max: 6 }),
    body('dateFormat').optional().isIn(['DD MMM YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY']),
    body('defaultDailyTarget').optional().isFloat({ min: 0 }),
    body('supportEmail').optional().isEmail(),
    handleValidation,
  ],
  updateSettings
);
router.get('/backup/summary', getBackupSummary);
router.get('/backup/export', exportBackupJSON);

export default router;
