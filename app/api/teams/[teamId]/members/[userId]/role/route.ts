import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/lib/models/Team';
import mongoose from 'mongoose';

/**
 * PUT /api/teams/:teamId/members/:userId/role
 * Update a team member's role
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ teamId: string; userId: string }> }
) {
  try {
    await connectDB();

    const { teamId, userId } = await params;
    const body = await request.json();
    const { role } = body;

    // Validate role
    const validRoles = ['member', 'business_approver', 'delegate'];
    if (!role || !validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be one of: member, business_approver, delegate' },
        { status: 400 }
      );
    }

    // Validate ObjectIds
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return NextResponse.json(
        { error: 'Invalid team ID' },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400 }
      );
    }

    // Find the team and update the member's role
    const team = await Team.findById(teamId);

    if (!team) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    // Find the member in the team
    const memberIndex = team.members.findIndex(
      (member) => member.userId.toString() === userId
    );

    if (memberIndex === -1) {
      return NextResponse.json(
        { error: 'User is not a member of this team' },
        { status: 404 }
      );
    }

    // Update the role
    team.members[memberIndex].role = role;

    // Save the team
    await team.save();

    return NextResponse.json({
      success: true,
      member: {
        userId: team.members[memberIndex].userId,
        userName: team.members[memberIndex].userName,
        email: team.members[memberIndex].email,
        role: team.members[memberIndex].role,
        addedAt: team.members[memberIndex].addedAt,
      },
    });
  } catch (error) {
    console.error('Error updating team member role:', error);
    return NextResponse.json(
      { error: 'Failed to update team member role' },
      { status: 500 }
    );
  }
}
