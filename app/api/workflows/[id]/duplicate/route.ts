import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// POST /api/workflows/:id/duplicate - Duplicate workflow
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid workflow ID' },
        { status: 400 }
      );
    }

    // Get the original workflow
    const originalWorkflow = await Workflow.findById(id);

    if (!originalWorkflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Get userId from request body (in production, this would come from auth)
    const body = await request.json().catch(() => ({}));
    const { userId } = body;

    // Use provided userId or fallback to original creator
    const currentUserId = userId && mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : originalWorkflow.createdBy;

    // Create new workflow with duplicated data
    const duplicatedWorkflow = new Workflow({
      name: `${originalWorkflow.name} (Copy)`,
      description: originalWorkflow.description,
      teamId: originalWorkflow.teamId,
      status: 'draft',
      version: 1,
      
      // Preserve all nodes, connections, and properties
      nodes: originalWorkflow.nodes,
      edges: originalWorkflow.edges,
      viewport: originalWorkflow.viewport,
      
      // Set creator to current user
      createdBy: currentUserId,
      lastModifiedBy: currentUserId,
      createdAt: new Date(),
      lastModifiedAt: new Date(),
    });

    await duplicatedWorkflow.save();

    // Create audit log entry for duplication
    try {
      await createAuditLogEntry({
        workflowId: duplicatedWorkflow._id,
        workflowName: duplicatedWorkflow.name,
        action: 'duplicated',
        userId: currentUserId,
        userName: 'User', // In production, this would come from the authenticated user's session
        versionSnapshot: createVersionSnapshot(duplicatedWorkflow),
        metadata: {
          originalWorkflowId: originalWorkflow._id.toString(),
          originalWorkflowName: originalWorkflow.name,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the duplication if audit logging fails
    }

    return NextResponse.json(
      { 
        workflow: duplicatedWorkflow,
        message: 'Workflow duplicated successfully'
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error duplicating workflow:', error);
    return NextResponse.json(
      { error: 'Failed to duplicate workflow' },
      { status: 500 }
    );
  }
}
