import { AuditLog } from '../models/index.js';

// Every admin action on one doctor, lab or complaint, newest first
export const historyFor = async (targetType, targetId) => {
  const history = await AuditLog.find({ targetType, targetId }).sort({ timestamp: -1 }).populate('admin', 'name').lean();
  return history.map((h) => ({
    action: h.action,
    reason: h.reason,
    admin: h.admin?.name || 'Unknown admin',
    timestamp: h.timestamp,
  }));
};
