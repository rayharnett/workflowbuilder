import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/lib/models/Team';
import mongoose from 'mongoose';

/**
 * GET /api/teams/:teamId/members
 * Get all members of a team
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
) {
  try {
    await connectDB();

    const { teamId } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return NextResponse.json(
        { error: 'Invalid team ID' },
        { status: 400 }
      );
    }

    // Find the team
    const team = await Team.findById(teamId);

    if (!team) {
      return NextResponse.json(
        { error: 'Team not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      teamId: team._id,
      teamName: team.name,
      members: team.members.map((member) => ({
        userId: member.userId,
        userName: member.userName,
        email: member.email,
        role: member.role,
        addedAt: member.addedAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching team members:', error);
    return NextResponse.json(
      { error: 'Failed to fetch team members' },
      { status: 500 }
    );
  }
}
