import mongoose from 'mongoose';
import { AUDIT_ACTIONS, AUDIT_TARGET_TYPES } from '../constants.js';

// Every admin action is recorded here. Entries are append-only.
const auditLogSchema = new mongoose.Schema({
  admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  action: { type: String, enum: AUDIT_ACTIONS, required: true, immutable: true },
  targetType: { type: String, enum: AUDIT_TARGET_TYPES, required: true, immutable: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, refPath: 'targetType', required: true, immutable: true },
  reason: {
    type: String,
    trim: true,
    maxlength: 1000,
    immutable: true,
    // Negative actions must always say why
    required: [
      function () {
        return ['reject', 'suspend'].includes(this.action);
      },
      'A reason is required to reject or suspend',
    ],
  },
  timestamp: { type: Date, default: Date.now, immutable: true },
});

// Block edits and deletes through Mongoose so the log can't be rewritten
const blockedOps = [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
];
auditLogSchema.pre(blockedOps, function (next) {
  next(new Error('Audit log entries cannot be changed or deleted'));
});

auditLogSchema.index({ targetType: 1, targetId: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
