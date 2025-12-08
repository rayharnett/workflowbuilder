import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AuditLog from '@/lib/models/AuditLog';
import mongoose from 'mongoose';

// GET /api/audit-log - Get audit log with filtering
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    
    // Build filter query
    const filter: any = {};

    // Filter by workflow ID
    const workflowId = searchParams.get('workflowId');
    if (workflowId && mongoose.Types.ObjectId.isValid(workflowId)) {
      filter.workflowId = new mongoose.Types.ObjectId(workflowId);
    }

    // Filter by user ID
    const userId = searchParams.get('userId');
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      filter.userId = new mongoose.Types.ObjectId(userId);
    }

    // Filter by action type
    const action = searchParams.get('action');
    if (action) {
      const validActions = ['created', 'updated', 'deleted', 'submitted', 'approved', 'rejected', 'promoted', 'restored', 'duplicated'];
      if (validActions.includes(action)) {
        filter.action = action;
      }
    }

    // Filter by workflow name (partial match)
    const workflowName = searchParams.get('workflowName');
    if (workflowName) {
      filter.workflowName = { $regex: workflowName, $options: 'i' };
    }

    // Filter by date range
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    if (startDate || endDate) {
      filter.timestamp = {};
      
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) {
          filter.timestamp.$gte = start;
        }
      }
      
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
          // Set to end of day
          end.setHours(23, 59, 59, 999);
          filter.timestamp.$lte = end;
        }
      }
    }

    // Pagination
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalCount = await AuditLog.countDocuments(filter);

    // Fetch audit log entries
    const auditEntries = await AuditLog.find(filter)
      .sort({ timestamp: -1 }) // Most recent first
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json(
      {
        auditEntries,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching audit log:', error);
    return NextResponse.json(
      { error: 'Failed to fetch audit log' },
      { status: 500 }
    );
  }
}
