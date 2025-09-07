import { tool as baseTool } from 'ai';
import { z } from 'zod';
import { tasks } from '@trigger.dev/sdk/v3';
import { logger } from '@/lib/utils/logger';
import { reportMappingService } from '@/lib/services/report-mapping';

const tool = baseTool as any;

// This function has been removed in favor of structured input parameters
// The tool now requires explicit facility names and location from the user

export const triggerReportGeneration = tool({
  description: 'Generate comprehensive healthcare facility reports with database search and web enrichment. Requires specific facility names and location for accurate results.',
  inputSchema: z.object({
    facilities: z.array(z.string()).min(1).max(5)
      .describe('Names of healthcare facilities to search and compare (e.g., ["Sunrise Senior Living", "Atria"])'),
    location: z.object({
      type: z.enum(['zip', 'city']).describe('Type of location identifier'),
      value: z.string().describe('ZIP code (e.g., "94087") or city name (e.g., "San Jose")'),
      state: z.string().length(2).optional().describe('Two-letter state code (required for city searches, e.g., "CA")')
    }).describe('Location context for facility search'),
    conversationId: z.string().optional().describe('Optional conversation ID for tracking'),
    preferences: z.object({
      careType: z.enum(['assisted_living', 'skilled_nursing', 'memory_care', 'independent_living']).optional()
        .describe('Specific type of care needed'),
      budget: z.object({
        min: z.number().optional().describe('Minimum monthly budget'),
        max: z.number().optional().describe('Maximum monthly budget'),
      }).optional().describe('Budget range for facility costs'),
      priorities: z.array(z.string()).optional()
        .describe('Key priorities (e.g., ["quality", "proximity", "specialized-care", "cost"])'),
    }).optional().describe('Additional preferences to guide the search'),
  }),
  execute: async ({ facilities, location, conversationId, preferences }: {
    facilities: string[];
    location: { type: 'zip' | 'city'; value: string; state?: string };
    conversationId?: string;
    preferences?: {
      careType?: 'assisted_living' | 'skilled_nursing' | 'memory_care' | 'independent_living';
      budget?: { min?: number; max?: number };
      priorities?: string[];
    };
  }) => {
    const reportId = `report_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const searchContext = `${facilities.join(', ')} in ${location.value}${location.state ? `, ${location.state}` : ''}`;
    logger.info('TOOL', `triggerReportGeneration: ${reportId} for "${searchContext}"`);

    try {
      logger.info('TOOL', `Facilities to search: ${facilities.join(', ')}`);
      logger.info('TOOL', `Location: ${location.type === 'zip' ? `ZIP ${location.value}` : `${location.value}, ${location.state}`}`);

      const handle = await tasks.trigger('deep-research', {
        prompt: searchContext, // For backward compatibility
        conversationId: conversationId || reportId,
        facilities: facilities,
        location: location,
        userPreferences: preferences ? {
          budget: preferences.budget,
          careType: preferences.careType,
          priorities: preferences.priorities,
        } : undefined,
      });

      // Save mapping between report ID and run ID
      reportMappingService.setMapping(reportId, handle.id);
      
      logger.info('TOOL', `Deep research task triggered: ${handle.id}`);
      logger.info('TOOL', `Mapping saved: ${reportId} -> ${handle.id}`);

      const result = {
        reportId,
        triggerDevRunId: handle.id,
        status: 'started',
        searchContext,
        topic: searchContext, // Add topic for UI display
        facilities,
        location,
        startedAt: new Date().toISOString(),
        message: `Healthcare facility research started for ${facilities.length} facilities near ${location.value}. Track progress with run ID: ${handle.id}`,
        deepResearch: true,
        streamUrl: `/api/reports/${reportId}/stream`,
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

      return result;
    } catch (error) {
      logger.error('TOOL', `Failed to trigger deep research: ${error}`);

      return {
        reportId,
        status: 'failed',
        searchContext,
        facilities,
        location,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        startedAt: new Date().toISOString(),
        troubleshooting: [
          'Check if Trigger.dev is properly configured',
          'Verify environment variables are set',
          'Ensure the deep-research task is properly exported',
          'Check Trigger.dev dashboard for any errors'
        ],
      };
    }
  },
}); 