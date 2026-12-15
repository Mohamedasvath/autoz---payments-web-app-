import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  addEarning,
  archiveEarning,
  archivePayment,
  downloadReportExcel,
  downloadReportPDF,
  editEarning,
  editPayment,
  getDashboard,
  getMonthlyTracking,
  getReportSummary,
  listEarnings,
  listPayments,
  recordPayment,
} from '../controllers/ownerController.js';
import { enforceOwnerIsolation, protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { PAYMENT_METHODS } from '../models/Payment.js';

const router = Router();

router.use(protect, enforceOwnerIsolation);

router.get('/dashboard', getDashboard);

router.get('/earnings', listEarnings);
router.post(
  '/earnings',
  [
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
    handleValidation,
  ],
  editEarning
);
router.patch(
  '/earnings/:id/archive',
  [param('id').isMongoId().withMessage('Invalid earning ID'), handleValidation],
  archiveEarning
);

router.get('/payments', listPayments);
router.post(
  '/payments',
  [
    body('customerName').optional().trim().isLength({ max: 120 }),
    body('amount').isFloat({ gt: 0 }).withMessage('Payment amount must be greater than zero'),
    body('date').optional().trim(),
    body('method')
      .isIn(PAYMENT_METHODS)
      .withMessage('Payment method must be Cash, UPI, Card, or Bank Transfer'),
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
    body('customerName').optional().trim().isLength({ max: 120 }),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('method').optional().isIn(PAYMENT_METHODS),
    handleValidation,
  ],
  editPayment
);
router.patch(
  '/payments/:id/archive',
  [param('id').isMongoId().withMessage('Invalid payment ID'), handleValidation],
  archivePayment
);

router.get('/monthly', getMonthlyTracking);
router.get('/monthly/:ownerId', enforceOwnerIsolation, getMonthlyTracking);

router.get('/reports/summary', getReportSummary);
router.get('/reports/pdf', downloadReportPDF);
router.get('/reports/excel', downloadReportExcel);

// Explicitly catch tampered URLs carrying an ownerId path segment
router.get('/reports/pdf/:ownerId', enforceOwnerIsolation, downloadReportPDF);
router.get('/reports/excel/:ownerId', enforceOwnerIsolation, downloadReportExcel);
router.get('/earnings/:ownerId', enforceOwnerIsolation, listEarnings);
router.get('/payments/:ownerId', enforceOwnerIsolation, listPayments);

export default router;
