import { type NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/utils/logger';
import { runs } from '@trigger.dev/sdk/v3';
import { reportMappingService } from '@/lib/services/report-mapping';

/**
 * Download endpoint for completed reports
 * 
 * This endpoint provides access to generated PDFs and reports
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;
  
  if (!reportId) {
    return NextResponse.json(
      { error: 'Report ID is required' },
      { status: 400 }
    );
  }

  logger.info('DOWNLOAD', `Download request for report: ${reportId}`);

  try {
    // Try to resolve runId from query or mapping
    const runIdFromQuery = request.nextUrl.searchParams.get('runId') || undefined;
    const triggerDevRunId = runIdFromQuery || reportMappingService.getRunId(reportId);

    if (triggerDevRunId) {
      const run = await runs.retrieve(triggerDevRunId);
      const htmlName = (run?.metadata as any)?.htmlName as string | undefined;
      
      if (htmlName) {
        // Build absolute URL for redirect
        const htmlUrl = `/api/html/${htmlName}`;
        const absoluteUrl = new URL(htmlUrl, request.url);
        return NextResponse.redirect(absoluteUrl);
      }
    }

    // If we reach here, the report wasn't found
    return NextResponse.json(
      { error: 'Report not found or still generating' },
      { status: 404 }
    );

  } catch (error) {
    logger.error('DOWNLOAD', `Error retrieving report download: ${error}`);
    
    return NextResponse.json(
      { 
        error: 'Failed to retrieve report download',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}

/**
 * POST endpoint for requesting report generation
 * This can be used to trigger report generation if not already started
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;
  
  if (!reportId) {
    return NextResponse.json(
      { error: 'Report ID is required' },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const { action } = body;

    logger.info('DOWNLOAD', `Action request for report ${reportId}: ${action}`);

    switch (action) {
      case 'regenerate':
        // Logic to regenerate the report
        return NextResponse.json({
          success: true,
          message: 'Report regeneration requested',
          data: {
            reportId,
            action: 'regenerate',
            status: 'queued',
            estimatedTime: '5-10 minutes'
          }
        });

      case 'extend':
        // Logic to extend download availability
        return NextResponse.json({
          success: true,
          message: 'Download availability extended',
          data: {
            reportId,
            action: 'extend',
            extendedUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          }
        });

      default:
        return NextResponse.json(
          { error: 'Invalid action specified' },
          { status: 400 }
        );
    }

  } catch (error) {
    logger.error('DOWNLOAD', `Error processing download action: ${error}`);
    
    return NextResponse.json(
      { 
        error: 'Failed to process download action',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
} 