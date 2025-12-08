import { NextResponse } from 'next/server';
import { loadComponentDefinitions } from '@/lib/services/componentLoader';

/**
 * GET /api/components
 * Returns all component definitions
 */
export async function GET() {
  try {
    const components = loadComponentDefinitions();
    
    return NextResponse.json({
      success: true,
      data: components,
      count: components.length,
    });
  } catch (error) {
    console.error('Error fetching components:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to load component definitions',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
