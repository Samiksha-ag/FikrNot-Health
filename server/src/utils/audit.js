import { AuditLog } from '../models/index.js';

// Every admin action on one doctor, lab or complaint, newest first.
// scope limits which admins' actions are shown (the demo admin sees only demo admins' actions).
export const historyFor = async (targetType, targetId, scope = {}) => {
  const history = await AuditLog.find({ ...scope, targetType, targetId }).sort({ timestamp: -1 }).populate('admin', 'name').lean();
  return history.map((h) => ({
    action: h.action,
    reason: h.reason,
    admin: h.admin?.name || 'Unknown admin',
    timestamp: h.timestamp,
  }));
};
