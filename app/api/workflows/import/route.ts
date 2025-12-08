import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { ensureDatabaseInitialized } from '@/lib/db';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// POST /api/workflows/import - Import workflow from JSON
export async function POST(request: NextRequest) {
  try {
    // Ensure database is initialized
    await ensureDatabaseInitialized();
    await connectDB();

    const body = await request.json();
    const { workflowData, teamId, userId } = body;

    // Validate required fields
    if (!workflowData) {
      return NextResponse.json(
        { error: 'Workflow data is required' },
        { status: 400 }
      );
    }

    // Validate workflow structure
    if (!workflowData.name) {
      return NextResponse.json(
        { error: 'Workflow name is required in the imported data' },
        { status: 400 }
      );
    }

    // Validate nodes structure
    if (workflowData.nodes && !Array.isArray(workflowData.nodes)) {
      return NextResponse.json(
        { error: 'Nodes must be an array' },
        { status: 400 }
      );
    }

    // Validate edges structure
    if (workflowData.edges && !Array.isArray(workflowData.edges)) {
      return NextResponse.json(
        { error: 'Edges must be an array' },
        { status: 400 }
      );
    }

    // Validate viewport structure if provided
    if (workflowData.viewport) {
      if (
        typeof workflowData.viewport.x !== 'number' ||
        typeof workflowData.viewport.y !== 'number' ||
        typeof workflowData.viewport.zoom !== 'number'
      ) {
        return NextResponse.json(
          { error: 'Viewport must contain x, y, and zoom as numbers' },
          { status: 400 }
        );
      }
    }

    // For now, use default IDs if not provided
    const defaultTeamId = new mongoose.Types.ObjectId();
    const defaultUserId = new mongoose.Types.ObjectId();
    
    const workflowTeamId = teamId ? new mongoose.Types.ObjectId(teamId) : defaultTeamId;
    const workflowUserId = userId ? new mongoose.Types.ObjectId(userId) : defaultUserId;

    // Create new workflow from imported data
    // Always create as draft status
    const workflow = new Workflow({
      name: workflowData.name,
      description: workflowData.description || '',
      teamId: workflowTeamId,
      status: 'draft',
      version: 1, // Start at version 1 for imported workflows
      nodes: workflowData.nodes || [],
      edges: workflowData.edges || [],
      viewport: workflowData.viewport || { x: 0, y: 0, zoom: 1 },
      createdBy: workflowUserId,
      lastModifiedBy: workflowUserId,
      createdAt: new Date(),
      lastModifiedAt: new Date(),
    });

    await workflow.save();

    // Create audit log entry for workflow import
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'created',
        userId: workflow.createdBy,
        userName: 'User', // In production, this would come from the authenticated user's session
        versionSnapshot: createVersionSnapshot(workflow),
        metadata: {
          importedFrom: workflowData.exportedFrom || 'Unknown',
          importedAt: new Date().toISOString(),
          originalVersion: workflowData.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the import if audit logging fails
    }

    return NextResponse.json(
      { 
        workflow,
        message: 'Workflow imported successfully'
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error importing workflow:', error);
    
    // Handle validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      );
    }

    // Handle JSON parsing errors
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to import workflow' },
      { status: 500 }
    );
  }
}
