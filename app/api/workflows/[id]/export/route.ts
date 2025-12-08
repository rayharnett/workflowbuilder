import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Workflow from '@/lib/models/Workflow';
import mongoose from 'mongoose';

// POST /api/workflows/:id/export - Export workflow as JSON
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

    const workflow = await Workflow.findById(id).lean();

    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Create export data with complete workflow definition
    const exportData = {
      name: workflow.name,
      description: workflow.description,
      nodes: workflow.nodes,
      edges: workflow.edges,
      viewport: workflow.viewport,
      version: workflow.version,
      exportedAt: new Date().toISOString(),
      exportedFrom: 'Workflow Designer',
    };

    // Return the JSON data
    // The client will handle creating the file download
    return NextResponse.json(
      { 
        workflow: exportData,
        filename: `${workflow.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_v${workflow.version}.json`
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error exporting workflow:', error);
    return NextResponse.json(
      { error: 'Failed to export workflow' },
      { status: 500 }
    );
  }
}
