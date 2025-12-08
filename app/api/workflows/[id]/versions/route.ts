import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AuditLog from '@/lib/models/AuditLog';
import mongoose from 'mongoose';

// GET /api/workflows/:id/versions - Get version history for a workflow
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

    // Get all audit log entries for this workflow that have version snapshots
    // These represent the version history
    const versions = await AuditLog.find({
      workflowId: id,
      versionSnapshot: { $exists: true },
    })
      .sort({ timestamp: -1 }) // Most recent first
      .select('action userId userName timestamp versionSnapshot changes metadata comments')
      .lean();

    if (!versions || versions.length === 0) {
      return NextResponse.json(
        { versions: [] },
        { status: 200 }
      );
    }

    // Format versions for response
    const formattedVersions = versions.map((version) => ({
      _id: version._id,
      version: version.versionSnapshot?.version || 0,
      action: version.action,
      editor: version.userName,
      editorId: version.userId,
      timestamp: version.timestamp,
      changes: version.changes || [],
      comments: version.comments,
      metadata: version.metadata,
      snapshot: version.versionSnapshot,
    }));

    return NextResponse.json(
      { versions: formattedVersions },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching version history:', error);
    return NextResponse.json(
      { error: 'Failed to fetch version history' },
      { status: 500 }
    );
  }
}
