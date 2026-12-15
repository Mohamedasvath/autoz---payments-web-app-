import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';

export async function recordActivity({
  actorId,
  actorRole,
  targetOwnerId = null,
  action,
  entityType = 'system',
  entityId = null,
  summary,
  metadata = {},
}) {
  try {
    await ActivityLog.create({
      actorId,
      actorRole,
      targetOwnerId,
      action,
      entityType,
      entityId,
      summary,
      metadata,
    });
  } catch (error) {
    console.error('Failed to record activity log:', error.message);
  }
}

export async function createNotification({
  userId,
  title,
  message,
  type = 'system',
  relatedId = null,
}) {
  try {
    await Notification.create({
      userId,
      title,
      message,
      type,
      relatedId,
    });
  } catch (error) {
    console.error('Failed to create notification:', error.message);
  }
}
