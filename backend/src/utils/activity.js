import ActivityLog from '../models/ActivityLog.js';

export async function logActivity({ projectId, userId, action }) {
  try {
    await ActivityLog.create({
      projectId,
      userId,
      action,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
}
