import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import Team from '@/lib/models/Team';
import mongoose from 'mongoose';
import { ensureDatabaseInitialized } from '@/lib/db';

// GET /api/workflows/pending - Get workflows pending approval
export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseInitialized();
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get('teamId');
    const userId = searchParams.get('userId');

    // For now, use a default teamId if not provided
    // In production, this would come from the authenticated user's session
    // Using a fixed ObjectId so all workflows belong to the same default team
    const defaultTeamId = new mongoose.Types.ObjectId('000000000000000000000000');
    const queryTeamId = teamId ? new mongoose.Types.ObjectId(teamId) : defaultTeamId;

    // Check if user has approver permissions (business_approver or delegate)
    let hasApproverPermission = false;
    if (userId) {
      const team = await Team.findById(queryTeamId);
      if (team) {
        const member = team.members.find(
          (m) => m.userId.toString() === userId
        );
        if (member && (member.role === 'business_approver' || member.role === 'delegate')) {
          hasApproverPermission = true;
        }
      }
    }

    // Get all workflows with pending_approval status for the team
    const workflows = await Workflow.find({
      teamId: queryTeamId,
      status: 'pending_approval',
    })
      .sort({ submittedAt: -1 })
      .select('name description status version submittedAt submittedBy createdBy lastModifiedBy lastModifiedAt nodes edges viewport')
      .lean();

    return NextResponse.json(
      {
        workflows,
        hasApproverPermission,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching pending workflows:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pending workflows' },
      { status: 500 }
    );
  }
}
