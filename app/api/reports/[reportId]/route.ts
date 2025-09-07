import { type NextRequest, NextResponse } from 'next/server';
import { runs } from '@trigger.dev/sdk/v3';
import { reportMappingService } from '@/lib/services/report-mapping';
import { logger } from '@/lib/utils/logger';

/**
 * Main report endpoint for getting report information and status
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

  logger.info('REPORT', `Status request for report: ${reportId}`);

  try {
    // Get actual status from Trigger.dev
    const runId = reportMappingService.getRunId(reportId);

    if (!runId) {
      return NextResponse.json({
        success: false,
        message: "Report not found or not yet initialized",
        data: {
          reportId,
          status: "unknown",
          progress: 0,
          currentStep: "Waiting for initialization",
        },
      });
    }

    const run = await runs.retrieve(runId);

    if (!run) {
      return NextResponse.json(
        {
          success: false,
          message: "Task not found",
          data: { reportId, status: "not_found" },
        },
        { status: 404 }
      );
    }

    const statusData = run.metadata?.status || {};
    const pdfName = run.metadata?.pdfName;

    return NextResponse.json({
      success: true,
      message: "Report status retrieved successfully",
      data: {
        reportId,
        runId,
        status: run.status,
        progress: statusData.progress || 0,
        currentStep: statusData.label || "Processing",
        details: statusData.details,
        error: statusData.error,
        startedAt: run.createdAt,
        completedAt: run.finishedAt,
        streamUrl: `/api/reports/${reportId}/stream`,
        downloadUrl: pdfName ? `/api/pdf/${pdfName}` : null,
      },
    });

  } catch (error) {
    logger.error('REPORT', `Error retrieving report status: ${error}`);
    
    return NextResponse.json(
      { 
        error: 'Failed to retrieve report status',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}

/**
 * PUT endpoint for updating report information
 */
export async function PUT(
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
    const { status, progress, currentStep, details, triggerDevRunId } = body;

    logger.info('REPORT', `Updating report ${reportId}: ${status} - ${progress}%`);

    // Here you would typically update your database with the new status
    // For now, we'll just log the update
    
    return NextResponse.json({
      success: true,
      message: 'Report updated successfully',
      data: {
        reportId,
        status,
        progress,
        currentStep,
        details,
        triggerDevRunId,
        updatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('REPORT', `Error updating report: ${error}`);
    
    return NextResponse.json(
      { 
        error: 'Failed to update report',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE endpoint for removing reports
 */
export async function DELETE(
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
    logger.info('REPORT', `Delete request for report: ${reportId}`);

    // Here you would typically:
    // 1. Remove the report from your database
    // 2. Delete associated files from storage
    // 3. Cancel any running Trigger.dev tasks
    
    return NextResponse.json({
      success: true,
      message: 'Report deleted successfully',
      data: {
        reportId,
        deletedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('REPORT', `Error deleting report: ${error}`);
    
    return NextResponse.json(
      { 
        error: 'Failed to delete report',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
} 