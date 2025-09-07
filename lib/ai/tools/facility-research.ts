import { tool } from 'ai';
import { z } from 'zod';
import { tasks } from '@trigger.dev/sdk/v3';
import type { deepResearchOrchestrator } from '@/lib/trigger';

export const facilityResearch = tool({
  description: 'Conduct comprehensive facility research including database lookup, web search, and AI analysis',
  inputSchema: z.object({
    prompt: z.string().describe('The research query or topic to investigate'),
    facilities: z.array(z.string()).describe('List of facility names to research'),
    userPreferences: z.object({
      budget: z.object({
        min: z.number().describe('Minimum monthly budget'),
        max: z.number().describe('Maximum monthly budget')
      }),
      careType: z.enum(['assisted_living', 'memory_care', 'skilled_nursing', 'independent_living']).describe('Type of care needed'),
      location: z.string().describe('City and state for location-based search'),
      priorities: z.array(z.string()).describe('List of priorities (e.g., quality, location, price)')
    }),
    conversationId: z.string().optional().describe('Optional conversation ID for tracking')
  }),
  execute: async ({ prompt, facilities, userPreferences, conversationId }) => {
    const researchId = `research_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    console.log('TOOL', `facilityResearch: ${researchId} for "${prompt}"`);
    
    // Parse location string into structured location object
    const parseLocation = (locationStr: string) => {
      // Check if it's a ZIP code (5 digits)
      if (/^\d{5}$/.test(locationStr.trim())) {
        return {
          type: 'zip' as const,
          value: locationStr.trim()
        };
      }
      
      // Parse city, state format
      const parts = locationStr.split(',').map(part => part.trim());
      if (parts.length >= 2) {
        return {
          type: 'city' as const,
          value: parts[0],
          state: parts[1]
        };
      }
      
      // Fallback: assume it's a city without state
      return {
        type: 'city' as const,
        value: locationStr.trim()
      };
    };

    try {
      const location = parseLocation(userPreferences.location);
      
      // Trigger the deep research orchestrator task with properly structured parameters
      const handle = await tasks.trigger<typeof deepResearchOrchestrator>(
        "deep-research",
        {
          prompt,
          conversationId: conversationId || researchId,
          facilities,
          location,
          userPreferences: {
            budget: userPreferences.budget,
            careType: userPreferences.careType,
            priorities: userPreferences.priorities
          }
        }
      );
      
      console.log('TOOL', `Deep research task triggered: ${handle.id}`);
      
      return {
        researchId,
        taskId: handle.id,
        status: 'started',
        prompt,
        facilities,
        userPreferences,
        startedAt: new Date().toISOString(),
        message: 'Comprehensive facility research has been initiated. This will include database lookup, web search, AI analysis, and PDF generation.'
      };
    } catch (error) {
      console.error('TOOL', `Failed to trigger facility research: ${error}`);
      throw new Error(`Failed to start facility research: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },
}); 