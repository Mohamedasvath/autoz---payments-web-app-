import { Router } from 'express';
import { param } from 'express-validator';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch(
  '/:id/read',
  [param('id').isMongoId().withMessage('Invalid notification ID'), handleValidation],
  markNotificationRead
);

export default router;
