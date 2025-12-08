import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import AuditLog from '@/lib/models/AuditLog';
import mongoose from 'mongoose';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// POST /api/workflows/:id/restore - Restore a previous version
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
    const { versionNumber, userId } = body;

    // Validate required fields
    if (versionNumber === undefined || versionNumber === null) {
      return NextResponse.json(
        { error: 'Version number is required' },
        { status: 400 }
      );
    }

    // Get current workflow
    const currentWorkflow = await Workflow.findById(id);
    if (!currentWorkflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Find the audit log entry with the requested version snapshot
    const versionEntry = await AuditLog.findOne({
      workflowId: id,
      'versionSnapshot.version': versionNumber,
    }).sort({ timestamp: -1 }); // Get the most recent entry with this version

    if (!versionEntry || !versionEntry.versionSnapshot) {
      return NextResponse.json(
        { error: 'Version not found' },
        { status: 404 }
      );
    }

    const snapshot = versionEntry.versionSnapshot;

    // Restore the workflow from the snapshot
    const updateData: any = {
      name: snapshot.name,
      description: snapshot.description,
      nodes: snapshot.nodes,
      edges: snapshot.edges,
      viewport: snapshot.viewport,
      lastModifiedAt: new Date(),
      version: currentWorkflow.version + 1, // Increment version for the restoration
    };

    // Update lastModifiedBy if userId is provided
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      updateData.lastModifiedBy = new mongoose.Types.ObjectId(userId);
    } else {
      updateData.lastModifiedBy = currentWorkflow.createdBy;
    }

    // Update the workflow
    const restoredWorkflow = await Workflow.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!restoredWorkflow) {
      return NextResponse.json(
        { error: 'Failed to restore workflow' },
        { status: 500 }
      );
    }

    // Create audit log entry for restoration
    try {
      await createAuditLogEntry({
        workflowId: restoredWorkflow._id,
        workflowName: restoredWorkflow.name,
        action: 'restored',
        userId: restoredWorkflow.lastModifiedBy,
        userName: 'User', // In production, this would come from the authenticated user's session
        versionSnapshot: createVersionSnapshot(restoredWorkflow),
        comments: `Restored from version ${versionNumber}`,
        metadata: {
          restoredFromVersion: versionNumber,
          previousVersion: currentWorkflow.version,
          newVersion: restoredWorkflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the restoration if audit logging fails
    }

    return NextResponse.json(
      {
        workflow: restoredWorkflow,
        message: `Successfully restored workflow to version ${versionNumber}`,
        version: restoredWorkflow.version,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error restoring workflow version:', error);

    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to restore workflow version' },
      { status: 500 }
    );
  }
}
