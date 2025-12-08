import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// POST /api/workflows/:id/submit - Submit workflow for approval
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
    const { userId } = body;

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

    // Check if workflow is in draft status
    if (workflow.status !== 'draft') {
      return NextResponse.json(
        { error: `Cannot submit workflow with status '${workflow.status}'. Only draft workflows can be submitted for approval.` },
        { status: 400 }
      );
    }

    // Update workflow status to pending_approval
    const submittedBy = userId 
      ? new mongoose.Types.ObjectId(userId) 
      : workflow.lastModifiedBy;
    
    const submittedAt = new Date();

    workflow.status = 'pending_approval';
    workflow.submittedAt = submittedAt;
    workflow.submittedBy = submittedBy;

    await workflow.save();

    // Create audit log entry for submission
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'submitted',
        userId: submittedBy,
        userName: 'User', // In production, this would come from the authenticated user's session
        changes: [
          {
            field: 'status',
            oldValue: 'draft',
            newValue: 'pending_approval',
          },
        ],
        versionSnapshot: createVersionSnapshot(workflow),
        metadata: {
          submittedAt: submittedAt.toISOString(),
          version: workflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the submission if audit logging fails
    }

    return NextResponse.json(
      {
        workflow,
        message: 'Workflow submitted for approval successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error submitting workflow:', error);

    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to submit workflow for approval' },
      { status: 500 }
    );
  }
}
