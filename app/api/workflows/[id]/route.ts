import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { createAuditLogEntry, calculateWorkflowChanges, createVersionSnapshot } from '@/lib/services/auditLogger';

// GET /api/workflows/:id - Get workflow by ID
export async function GET(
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

    const workflow = await Workflow.findById(id);

    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { workflow },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching workflow:', error);
    return NextResponse.json(
      { error: 'Failed to fetch workflow' },
      { status: 500 }
    );
  }
}

// PUT /api/workflows/:id - Update workflow
export async function PUT(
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
    const { nodes, edges, viewport, name, description, userId } = body;

    // Get current workflow first to check if it exists
    const currentWorkflow = await Workflow.findById(id);
    if (!currentWorkflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Validate required fields for canvas state updates
    if (nodes !== undefined || edges !== undefined || viewport !== undefined) {
      if (nodes === undefined || edges === undefined || viewport === undefined) {
        return NextResponse.json(
          { error: 'When updating canvas state, nodes, edges, and viewport must all be provided' },
          { status: 400 }
        );
      }

      // Validate nodes structure
      if (!Array.isArray(nodes)) {
        return NextResponse.json(
          { error: 'Nodes must be an array' },
          { status: 400 }
        );
      }

      // Validate edges structure
      if (!Array.isArray(edges)) {
        return NextResponse.json(
          { error: 'Edges must be an array' },
          { status: 400 }
        );
      }

      // Validate viewport structure
      if (!viewport || typeof viewport.x !== 'number' || typeof viewport.y !== 'number' || typeof viewport.zoom !== 'number') {
        return NextResponse.json(
          { error: 'Viewport must contain x, y, and zoom as numbers' },
          { status: 400 }
        );
      }
    }

    // Build update data with metadata
    const updateData: any = {
      lastModifiedAt: new Date(),
      version: currentWorkflow.version + 1,
    };

    // Update lastModifiedBy if userId is provided
    // For now, we'll use the createdBy as a fallback (in a real app, this would come from auth)
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      updateData.lastModifiedBy = new mongoose.Types.ObjectId(userId);
    } else {
      updateData.lastModifiedBy = currentWorkflow.createdBy;
    }

    // Update canvas state if provided
    if (nodes !== undefined) updateData.nodes = nodes;
    if (edges !== undefined) updateData.edges = edges;
    if (viewport !== undefined) updateData.viewport = viewport;

    // Update workflow metadata if provided
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;

    // Calculate changes before update
    const changes = calculateWorkflowChanges(currentWorkflow, updateData);

    // Log what we're about to save (for debugging)
    console.log('Updating workflow:', {
      id,
      hasNodes: !!updateData.nodes,
      nodeCount: updateData.nodes?.length,
      hasEdges: !!updateData.edges,
      edgeCount: updateData.edges?.length,
      hasViewport: !!updateData.viewport,
      version: updateData.version,
    });

    // Update workflow
    const workflow = await Workflow.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Log successful save (for debugging)
    console.log('Workflow saved successfully:', {
      id: workflow._id,
      name: workflow.name,
      version: workflow.version,
      nodeCount: workflow.nodes?.length,
      edgeCount: workflow.edges?.length,
    });

    // Create audit log entry for workflow update
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'updated',
        userId: workflow.lastModifiedBy,
        userName: 'User', // In production, this would come from the authenticated user's session
        changes: changes,
        versionSnapshot: createVersionSnapshot(workflow),
        metadata: {
          previousVersion: currentWorkflow.version,
          newVersion: workflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the workflow update if audit logging fails
    }

    return NextResponse.json(
      { 
        workflow, 
        message: 'Workflow saved successfully',
        version: workflow.version 
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating workflow:', error);
    
    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      );
    }

    // Handle other errors
    return NextResponse.json(
      { error: 'Failed to save workflow. Please try again.' },
      { status: 500 }
    );
  }
}

// DELETE /api/workflows/:id - Delete workflow
export async function DELETE(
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

    // Get workflow before deletion for audit log
    const workflow = await Workflow.findById(id);

    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Create audit log entry before deletion
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'deleted',
        userId: workflow.lastModifiedBy,
        userName: 'User', // In production, this would come from the authenticated user's session
        versionSnapshot: createVersionSnapshot(workflow),
        metadata: {
          deletedVersion: workflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Continue with deletion even if audit logging fails
    }

    // Delete the workflow
    await Workflow.findByIdAndDelete(id);

    return NextResponse.json(
      { message: 'Workflow deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting workflow:', error);
    return NextResponse.json(
      { error: 'Failed to delete workflow' },
      { status: 500 }
    );
  }
}
