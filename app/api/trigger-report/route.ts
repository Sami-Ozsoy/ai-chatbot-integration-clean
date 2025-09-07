import { type NextRequest, NextResponse } from 'next/server';
import { tasks } from '@trigger.dev/sdk/v3';
import { logger } from '@/lib/utils/logger';

/**
 * API endpoint for triggering deep research report generation
 * 
 * This endpoint demonstrates how to use Trigger.dev directly to start
 * comprehensive research tasks
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { topic, reportType, conversationId, userPreferences } = body;

    // Validate required fields
    if (!topic || !reportType) {
      return NextResponse.json(
        { error: 'Missing required fields: topic and reportType are required' },
        { status: 400 }
      );
    }

    logger.info('API', `Triggering deep research for topic: ${topic}`);

    // Start Trigger.dev deep research task directly
    const handle = await tasks.trigger('deep-research', {
      prompt: topic,
      conversationId: conversationId || `conv_${Date.now()}`,
      facilities: [], // Empty for general research
      userPreferences: {
        budget: { 
          min: userPreferences?.budget?.min || 0, 
          max: userPreferences?.budget?.max || 1000000 
        },
        careType: userPreferences?.careType || 'general',
        location: userPreferences?.location || 'any',
        priorities: userPreferences?.priorities || ['quality', 'comprehensive'],
      },
    });

    logger.info('API', `Deep research task triggered successfully: ${handle.id}`);

    const result = {
      reportId: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      triggerDevRunId: handle.id,
      status: 'started',
      topic,
      reportType,
      startedAt: new Date().toISOString(),
      message: `Deep research started for "${topic}". You can track progress using the run ID: ${handle.id}`,
      deepResearch: true,
      nextSteps: [
        'Research data collection in progress',
        'AI analysis and insights generation',
        'Comprehensive report creation',
        'Executive summary generation',
        'PDF document creation and storage'
      ],
      estimatedDuration: '5-10 minutes',
      progressTracking: `Monitor progress at: /api/trigger/runs/${handle.id}`,
    };

    return NextResponse.json({
      success: true,
      message: 'Deep research report generation started successfully',
      data: result,
    });

  } catch (error) {
    logger.error('API', `Error in trigger-report endpoint: ${error}`);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to show usage examples
 */
export async function GET() {
  return NextResponse.json({
    message: 'Deep Research Report Generation API',
    usage: {
      method: 'POST',
      endpoint: '/api/trigger-report',
      body: {
        topic: 'string (required) - The research topic',
        reportType: 'string (required) - One of: market-analysis, comparison, research, general',
        conversationId: 'string (optional) - For tracking context',
        userPreferences: {
          budget: { min: 'number (optional)', max: 'number (optional)' },
          careType: 'string (optional) - Type of care to focus on',
          location: 'string (optional) - Geographic location',
          priorities: 'array (optional) - Research priorities'
        }
      }
    },
    examples: [
      {
        name: 'Basic Market Analysis',
        body: {
          topic: 'Market analysis of senior care facilities in California',
          reportType: 'market-analysis'
        }
      },
      {
        name: 'Facility Comparison with Preferences',
        body: {
          topic: 'Comparison of memory care facilities in New York',
          reportType: 'comparison',
          conversationId: 'conv_123',
          userPreferences: {
            budget: { min: 3000, max: 8000 },
            careType: 'memory-care',
            location: 'New York, NY',
            priorities: ['quality', 'location', 'specialized-care']
          }
        }
      },
      {
        name: 'General Research Report',
        body: {
          topic: 'Impact of technology on elderly care services',
          reportType: 'research'
        }
      }
    ],
    features: [
      'Multi-step research process with AI analysis',
      'Real-time progress tracking via Trigger.dev',
      'Comprehensive report generation',
      'Executive summary creation',
      'PDF generation and storage',
      'Facility database integration',
      'Web research and data validation'
    ]
  });
} 