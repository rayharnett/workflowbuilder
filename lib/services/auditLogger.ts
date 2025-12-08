import AuditLog, { IAuditLog, IChangeDetail } from '@/lib/models/AuditLog';
import { IWorkflow } from '@/lib/models/Workflow';
import mongoose from 'mongoose';

/**
 * Create an audit log entry for a workflow action
 */
export async function createAuditLogEntry(params: {
  workflowId: mongoose.Types.ObjectId | string;
  workflowName: string;
  action: IAuditLog['action'];
  userId: mongoose.Types.ObjectId | string;
  userName: string;
  changes?: IChangeDetail[];
  versionSnapshot?: Partial<IWorkflow>;
  comments?: string;
  metadata?: Record<string, any>;
}): Promise<IAuditLog> {
  const auditEntry = new AuditLog({
    workflowId: params.workflowId,
    workflowName: params.workflowName,
    action: params.action,
    userId: params.userId,
    userName: params.userName,
    timestamp: new Date(),
    changes: params.changes,
    versionSnapshot: params.versionSnapshot,
    comments: params.comments,
    metadata: params.metadata,
  });

  await auditEntry.save();
  return auditEntry;
}

/**
 * Calculate changes between old and new workflow states
 */
export function calculateWorkflowChanges(
  oldWorkflow: IWorkflow,
  newWorkflow: Partial<IWorkflow>
): IChangeDetail[] {
  const changes: IChangeDetail[] = [];

  // Check for name changes
  if (newWorkflow.name !== undefined && oldWorkflow.name !== newWorkflow.name) {
    changes.push({
      field: 'name',
      oldValue: oldWorkflow.name,
      newValue: newWorkflow.name,
    });
  }

  // Check for description changes
  if (newWorkflow.description !== undefined && oldWorkflow.description !== newWorkflow.description) {
    changes.push({
      field: 'description',
      oldValue: oldWorkflow.description,
      newValue: newWorkflow.description,
    });
  }

  // Check for status changes
  if (newWorkflow.status !== undefined && oldWorkflow.status !== newWorkflow.status) {
    changes.push({
      field: 'status',
      oldValue: oldWorkflow.status,
      newValue: newWorkflow.status,
    });
  }

  // Check for nodes changes
  if (newWorkflow.nodes !== undefined) {
    const oldNodeCount = oldWorkflow.nodes?.length || 0;
    const newNodeCount = newWorkflow.nodes.length;
    
    if (oldNodeCount !== newNodeCount) {
      changes.push({
        field: 'nodes',
        oldValue: `${oldNodeCount} nodes`,
        newValue: `${newNodeCount} nodes`,
      });
    }
  }

  // Check for edges changes
  if (newWorkflow.edges !== undefined) {
    const oldEdgeCount = oldWorkflow.edges?.length || 0;
    const newEdgeCount = newWorkflow.edges.length;
    
    if (oldEdgeCount !== newEdgeCount) {
      changes.push({
        field: 'edges',
        oldValue: `${oldEdgeCount} connections`,
        newValue: `${newEdgeCount} connections`,
      });
    }
  }

  // Check for viewport changes
  if (newWorkflow.viewport !== undefined) {
    const oldViewport = oldWorkflow.viewport;
    const newViewport = newWorkflow.viewport;
    
    if (
      oldViewport.x !== newViewport.x ||
      oldViewport.y !== newViewport.y ||
      oldViewport.zoom !== newViewport.zoom
    ) {
      changes.push({
        field: 'viewport',
        oldValue: `x:${oldViewport.x}, y:${oldViewport.y}, zoom:${oldViewport.zoom}`,
        newValue: `x:${newViewport.x}, y:${newViewport.y}, zoom:${newViewport.zoom}`,
      });
    }
  }

  return changes;
}

/**
 * Create a version snapshot of a workflow for audit log
 */
export function createVersionSnapshot(workflow: IWorkflow): Partial<IWorkflow> {
  return {
    name: workflow.name,
    description: workflow.description,
    status: workflow.status,
    version: workflow.version,
    nodes: workflow.nodes,
    edges: workflow.edges,
    viewport: workflow.viewport,
    lastModifiedBy: workflow.lastModifiedBy,
    lastModifiedAt: workflow.lastModifiedAt,
  };
}
