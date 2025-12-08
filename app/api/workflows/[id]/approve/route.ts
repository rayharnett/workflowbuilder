import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// POST /api/workflows/:id/approve - Approve workflow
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
        { error: `Cannot approve workflow with status '${workflow.status}'. Only workflows pending approval can be approved.` },
        { status: 400 }
      );
    }

    // Update workflow status to approved
    const approvedBy = userId 
      ? new mongoose.Types.ObjectId(userId) 
      : new mongoose.Types.ObjectId();
    
    const approvedAt = new Date();

    workflow.status = 'approved';
    workflow.approvedAt = approvedAt;
    workflow.approvedBy = approvedBy;
    workflow.approvalComments = comments || '';

    await workflow.save();

    // Create audit log entry for approval
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'approved',
        userId: approvedBy,
        userName: 'Approver', // In production, this would come from the authenticated user's session
        changes: [
          {
            field: 'status',
            oldValue: 'pending_approval',
            newValue: 'approved',
          },
        ],
        versionSnapshot: createVersionSnapshot(workflow),
        comments: comments || undefined,
        metadata: {
          approvedAt: approvedAt.toISOString(),
          version: workflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the approval if audit logging fails
    }

    return NextResponse.json(
      {
        workflow,
        message: 'Workflow approved successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error approving workflow:', error);

    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to approve workflow' },
      { status: 500 }
    );
  }
}
