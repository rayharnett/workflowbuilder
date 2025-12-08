import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';
import { ensureDatabaseInitialized } from '@/lib/db';
import { createAuditLogEntry, createVersionSnapshot } from '@/lib/services/auditLogger';

// GET /api/workflows - List all workflows with optional filters
export async function GET(request: NextRequest) {
  try {
    // Ensure database is initialized (creates collections and indices)
    await ensureDatabaseInitialized();
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get('teamId');
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');

    // For now, use a default teamId if not provided
    // In production, this would come from the authenticated user's session
    // Using a fixed ObjectId so all workflows belong to the same default team
    const defaultTeamId = new mongoose.Types.ObjectId('000000000000000000000000');
    const queryTeamId = teamId ? new mongoose.Types.ObjectId(teamId) : defaultTeamId;

    // Build query
    const query: any = { teamId: queryTeamId };

    // Add search filter (search across name only, as creator/editor are ObjectIds)
    // In a real application, you would populate these fields and search on user names
    if (search && search.trim()) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Add status filter
    if (status && status !== 'all') {
      query.status = status;
    }

    // Add date range filter
    if (startDate || endDate) {
      query.lastModifiedAt = {};
      if (startDate) {
        query.lastModifiedAt.$gte = new Date(startDate);
      }
      if (endDate) {
        // Set to end of day for inclusive range
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        query.lastModifiedAt.$lte = endDateTime;
      }
    }

    // Get total count for pagination
    const totalCount = await Workflow.countDocuments(query);

    // Parse pagination parameters
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    // Build query with pagination
    let workflowQuery = Workflow.find(query)
      .sort({ lastModifiedAt: -1 })
      .select('name status version createdBy lastModifiedBy lastModifiedAt createdAt promotedToProductionAt');

    // Apply pagination if limit is provided
    if (limitNum !== undefined) {
      workflowQuery = workflowQuery.skip(offsetNum).limit(limitNum);
    }

    const workflows = await workflowQuery.lean();

    return NextResponse.json({ 
      workflows, 
      totalCount,
      limit: limitNum,
      offset: offsetNum
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching workflows:', error);
    return NextResponse.json(
      { error: 'Failed to fetch workflows' },
      { status: 500 }
    );
  }
}

// POST /api/workflows - Create new workflow
export async function POST(request: NextRequest) {
  try {
    // Ensure database is initialized (creates collections and indices)
    await ensureDatabaseInitialized();
    await connectDB();

    const body = await request.json();
    const { name, description, teamId, userId } = body;

    // Validate required fields
    if (!name) {
      return NextResponse.json(
        { error: 'Workflow name is required' },
        { status: 400 }
      );
    }

    // For now, use default IDs if not provided
    // In production, these would come from the authenticated user's session
    // Using fixed ObjectIds so all workflows belong to the same default team/user
    const defaultTeamId = new mongoose.Types.ObjectId('000000000000000000000000');
    const defaultUserId = new mongoose.Types.ObjectId('111111111111111111111111');
    
    const workflowTeamId = teamId ? new mongoose.Types.ObjectId(teamId) : defaultTeamId;
    const workflowUserId = userId ? new mongoose.Types.ObjectId(userId) : defaultUserId;

    const workflow = new Workflow({
      name,
      description,
      teamId: workflowTeamId,
      status: 'draft',
      version: 1,
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
      createdBy: workflowUserId,
      lastModifiedBy: workflowUserId,
      createdAt: new Date(),
      lastModifiedAt: new Date(),
    });

    await workflow.save();

    // Create audit log entry for workflow creation
    try {
      await createAuditLogEntry({
        workflowId: workflow._id,
        workflowName: workflow.name,
        action: 'created',
        userId: workflow.createdBy,
        userName: 'User', // In production, this would come from the authenticated user's session
        versionSnapshot: createVersionSnapshot(workflow),
        metadata: {
          initialVersion: workflow.version,
        },
      });
    } catch (auditError) {
      console.error('Error creating audit log entry:', auditError);
      // Don't fail the workflow creation if audit logging fails
    }

    return NextResponse.json({ workflow }, { status: 201 });
  } catch (error) {
    console.error('Error creating workflow:', error);
    return NextResponse.json(
      { error: 'Failed to create workflow' },
      { status: 500 }
    );
  }
}
