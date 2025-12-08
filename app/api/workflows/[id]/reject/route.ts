import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// POST /api/workflows/:id/reject - Reject workflow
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

    const body = await request.json();
    const { userId, comments } = body;

    // Validate userId if provided
    if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400 }
      );
    }

    // Validate that comments are provided
    if (!comments || !comments.trim()) {
      return NextResponse.json(
        { error: 'Rejection comments are required' },
        { status: 400 }
      );
    }

    // Get current workflow
    const workflow = await Workflow.findById(id);

    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Check if workflow is in pending_approval status
    if (workflow.status !== 'pending_approval') {
      return NextResponse.json(
        { error: `Cannot reject workflow with status '${workflow.status}'. Only workflows pending approval can be rejected.` },
        { status: 400 }
      );
    }

    // Update workflow status to draft (rejected)
    const rejectedBy = userId 
      ? new mongoose.Types.ObjectId(userId) 
      : new mongoose.Types.ObjectId();
    
    const rejectedAt = new Date();

    workflow.status = 'draft';
    workflow.rejectedAt = rejectedAt;
    workflow.rejectedBy = rejectedBy;
    workflow.approvalComments = comments;

    await workflow.save();

    // Create audit log entry for rejection
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'rejected',
        userId: rejectedBy,
        userName: 'Approver', // In production, this would come from the authenticated user's session
        changes: [
          {
            field: 'status',
            oldValue: 'pending_approval',
            newValue: 'draft',
          },
        ],
        versionSnapshot: createVersionSnapshot(workflow),
        comments: comments,
        metadata: {
          rejectedAt: rejectedAt.toISOString(),
          version: workflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the rejection if audit logging fails
    }

    return NextResponse.json(
      {
        workflow,
        message: 'Workflow rejected successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error rejecting workflow:', error);

    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to reject workflow' },
      { status: 500 }
    );
  }
}
