import mongoose, { Schema, Document, Model } from 'mongoose';
import { ComponentDefinition } from '@/lib/schemas/componentSchema';

// WorkflowNode interface
export interface IWorkflowNode {
  id: string;
  type: string;
  position: {
    x: number;
    y: number;
  };
  data: {
    label: string;
    componentType?: string;
    componentDefinition?: ComponentDefinition;
    properties: Record<string, any>;
  };
}

// WorkflowEdge interface
export interface IWorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type?: string;
}

// Viewport interface
export interface IViewport {
  x: number;
  y: number;
  zoom: number;
}

// Workflow interface
export interface IWorkflow extends Document {
  name: string;
  description?: string;
  teamId: mongoose.Types.ObjectId;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'production';
  version: number;
  
  // Workflow definition
  nodes: IWorkflowNode[];
  edges: IWorkflowEdge[];
  viewport: IViewport;
  
  // Metadata
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  lastModifiedBy: mongoose.Types.ObjectId;
  lastModifiedAt: Date;
  
  // Approval workflow
  submittedAt?: Date;
  submittedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  approvedBy?: mongoose.Types.ObjectId;
  rejectedAt?: Date;
  rejectedBy?: mongoose.Types.ObjectId;
  approvalComments?: string;
  
  // Production
  promotedToProductionAt?: Date;
  promotedBy?: mongoose.Types.ObjectId;
}

// WorkflowNode schema
const WorkflowNodeSchema = new Schema({
  id: { type: String, required: true },
  type: { type: String, required: true },
  position: {
    x: { type: Number, required: true },
    y: { type: Number, required: true },
  },
  data: {
    label: { type: String, required: true },
    componentType: { type: String },
    componentDefinition: { type: Schema.Types.Mixed },
    properties: { type: Schema.Types.Mixed, default: {} },
  },
}, { _id: false });

// WorkflowEdge schema
const WorkflowEdgeSchema = new Schema({
  id: { type: String, required: true },
  source: { type: String, required: true },
  target: { type: String, required: true },
  sourceHandle: { type: String },
  targetHandle: { type: String },
  type: { type: String },
}, { _id: false });

// Viewport schema
const ViewportSchema = new Schema({
  x: { type: Number, required: true, default: 0 },
  y: { type: Number, required: true, default: 0 },
  zoom: { type: Number, required: true, default: 1 },
}, { _id: false });

// Workflow schema
const WorkflowSchema = new Schema<IWorkflow>({
  name: { type: String, required: true },
  description: { type: String },
  teamId: { type: Schema.Types.ObjectId, required: true, ref: 'Team' },
  status: {
    type: String,
    enum: ['draft', 'pending_approval', 'approved', 'rejected', 'production'],
    default: 'draft',
    required: true,
  },
  version: { type: Number, default: 1, required: true },
  
  // Workflow definition
  nodes: { type: [WorkflowNodeSchema], default: [] },
  edges: { type: [WorkflowEdgeSchema], default: [] },
  viewport: { type: ViewportSchema, default: { x: 0, y: 0, zoom: 1 } },
  
  // Metadata
  createdBy: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  createdAt: { type: Date, default: Date.now, required: true },
  lastModifiedBy: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  lastModifiedAt: { type: Date, default: Date.now, required: true },
  
  // Approval workflow
  submittedAt: { type: Date },
  submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  rejectedAt: { type: Date },
  rejectedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvalComments: { type: String },
  
  // Production
  promotedToProductionAt: { type: Date },
  promotedBy: { type: Schema.Types.ObjectId, ref: 'User' },
});

// Indexes for performance
WorkflowSchema.index({ teamId: 1, status: 1 });
WorkflowSchema.index({ teamId: 1, lastModifiedAt: -1 });
WorkflowSchema.index({ name: 'text' });

// Export model
const Workflow: Model<IWorkflow> = mongoose.models.Workflow || mongoose.model<IWorkflow>('Workflow', WorkflowSchema);

export default Workflow;
