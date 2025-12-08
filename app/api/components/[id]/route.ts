import { NextResponse } from 'next/server';
import { getComponentById } from '@/lib/services/componentLoader';

/**
 * GET /api/components/:id
 * Returns a specific component definition by ID
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const component = getComponentById(id);
    
    if (!component) {
      return NextResponse.json(
        {
          success: false,
          error: 'Component not found',
          message: `No component found with id: ${id}`,
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: component,
    });
  } catch (error) {
    console.error('Error fetching component:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to load component definition',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
