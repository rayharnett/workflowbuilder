import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseInitialized } from '@/lib/db/ensureInitialized';
import Workflow from '@/lib/models/Workflow';
import Component from '@/lib/models/Component';
import { validateWorkflow } from '@/lib/utils/workflowValidation';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseInitialized();

    const { id: workflowId } = await params;

    // Fetch the workflow
    const workflow = await Workflow.findById(workflowId);

    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Fetch all component definitions
    const components = await Component.find({});
    const componentMap = new Map();
    components.forEach((comp) => {
      componentMap.set(comp.id, {
        id: comp.id,
        name: comp.name,
        category: comp.category,
        description: comp.description,
        icon: comp.icon,
        color: comp.color,
        inputs: comp.inputs,
        outputs: comp.outputs,
        properties: comp.properties,
        validation: comp.validation,
      });
    });

    // Validate the workflow
    const validationResult = validateWorkflow(
      workflow.nodes,
      workflow.edges,
      componentMap
    );

    return NextResponse.json({
      success: true,
      validation: validationResult,
    });
  } catch (error) {
    console.error('Error validating workflow:', error);
    return NextResponse.json(
      {
        error: 'Failed to validate workflow',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
