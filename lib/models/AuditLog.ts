import mongoose, { Schema, Document, Model } from 'mongoose';
import { IWorkflow } from './Workflow';

// Change detail interface
export interface IChangeDetail {
  field: string;
  oldValue: any;
  newValue: any;
}

// AuditLog interface
export interface IAuditLog extends Document {
  workflowId: mongoose.Types.ObjectId;
  workflowName: string;
  action: 'created' | 'updated' | 'deleted' | 'submitted' | 'approved' | 'rejected' | 'promoted' | 'restored' | 'duplicated';
  userId: mongoose.Types.ObjectId;
  userName: string;
  timestamp: Date;
  
  // Change details
  changes?: IChangeDetail[];
  
  // Version snapshot
  versionSnapshot?: Partial<IWorkflow>;
  
  // Additional context
  comments?: string;
  metadata?: Record<string, any>;
}

// Change detail schema
const ChangeDetailSchema = new Schema({
  field: { type: String, required: true },
  oldValue: { type: Schema.Types.Mixed },
  newValue: { type: Schema.Types.Mixed },
}, { _id: false });

// AuditLog schema
const AuditLogSchema = new Schema<IAuditLog>({
  workflowId: { type: Schema.Types.ObjectId, required: true, ref: 'Workflow' },
  workflowName: { type: String, required: true },
  action: {
    type: String,
    enum: ['created', 'updated', 'deleted', 'submitted', 'approved', 'rejected', 'promoted', 'restored', 'duplicated'],
    required: true,
  },
  userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  userName: { type: String, required: true },
  timestamp: { type: Date, default: Date.now, required: true },
  
  // Change details
  changes: { type: [ChangeDetailSchema] },
  
  // Version snapshot
  versionSnapshot: { type: Schema.Types.Mixed },
  
  // Additional context
  comments: { type: String },
  metadata: { type: Schema.Types.Mixed },
});

// Indexes for performance
AuditLogSchema.index({ workflowId: 1, timestamp: -1 });
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });

// Export model
const AuditLog: Model<IAuditLog> = mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);

export default AuditLog;
