import { metadata, task } from "@trigger.dev/sdk/v3";
import { generateHtmlAndUpload } from "./generateHtmlAndUpload";
import { generateObject } from "ai";
import { generateReport } from "./generateReport";
import { z } from "zod";
import { mainModel, getTrackingHeaders } from "./aiModel";
import { searchWebTask, type SearchResult } from "./searchWeb";
import { facilityLookup } from "./facilityLookup";
import {
  extractCompleteFacilityProfile,
  analyzeReviewsForInsights,
  extractConcernsFromFAQs,
  identifyInformationGaps,
} from "./facilityContextHelpers";
import {
  enhanceFacilityTask,
  generateAggregateInsights,
} from "./facilityEnhancement";
import { formatFacilityDataAsJSON } from "./dataFormatting";

type Learning = {
  learning: string;
  followUpQuestions: string[];
};

type Research = {
  // Processed preferences with defaults applied
  userPreferences: {
    budget: { min: number; max: number };
    careType: string;
    priorities: string[];
  };

  // Database results
  facilityData: any[];
  comparisonMatrix: any;
  areaContext: any;

  // Web enrichment results
  searchResults: SearchResult[];
  learnings: Learning[];
  completedQueries: string[];

  // Combined insights
  summary: {
    totalFacilities: number;
    totalSearchResults: number;
    totalLearnings: number;
    budgetRange: string;
    careTypeSummary: string;
    locationSummary: string;
  };
  insights: {
    keyFindings: string[];
    recommendations: string[];
    keyDifferentiators: string[];
    costAnalysis: string;
    qualityMetrics: string[];
    riskFactors: string[];
  };
  metadata: {
    researchStartTime: Date;
    researchEndTime?: Date;
    searchQueriesUsed: string[];
    dataCompleteness: "full" | "partial" | "minimal";
  };
};

type DeepResearchPayload = {
  prompt: string;
  conversationId?: string;
  facilities: string[];
  location: {
    type: "zip" | "city";
    value: string;
    state?: string;
  };
  userPreferences?: {
    budget?: { min?: number; max?: number };
    careType?: 'assisted_living' | 'skilled_nursing' | 'memory_care' | 'independent_living';
    priorities?: string[];
  };
};

export const deepResearchOrchestrator = task({
  id: "deep-research",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
  },
  run: async (payload: DeepResearchPayload) => {
    // Store metadata for persistence across page refreshes
    metadata.set("topic", payload.prompt);

    metadata.set("status", {
      progress: 0,
      label: `Starting facility research for: ${payload.prompt}`,
    });

    // Define variables here
    let researchResult: any = null;
    let reportContent = "";
    let htmlResult: any = null;

    try {
      // Step 1: Get research data
      console.log("🚀 Starting Step 1: Getting research data...");
      metadata.set("status", {
        progress: 2,
        label: "Step 1/3: Initializing research...",
      });
      // Animation removed - real progress from child task will be shown via metadata.parent.set()
      metadata.set("status", {
        progress: 3,
        label: "Step 1/3: Starting data collection...",
      });

      researchResult = await deepResearch.triggerAndWait(payload);

      if (!researchResult.ok) {
        // Don't advance to 35% on failure
        metadata.set("status", {
          progress: 33,
          label: "Step 1/3: Partial data collected",
          details: "Some data sources unavailable",
        });
      } else {
        metadata.set("status", {
          progress: 35,
          label: "Step 1/3: Research data ready",
        });
      }

      // Enhance facility data with parallel individual analysis
      if (
        researchResult.output &&
        researchResult.output.facilityData?.length > 0
      ) {
        console.log(
          `📊 Enhancing ${researchResult.output.facilityData.length} facilities in parallel...`
        );

        const startTime = Date.now();

        // Prepare batch payloads for parallel enhancement
        const enhancementPayloads = researchResult.output.facilityData.map(
          (facility: any, index: number) => ({
            payload: {
              facility,
              webLearnings: researchResult.output.learnings || [],
              userPreferences: researchResult.output.userPreferences,
              areaContext: researchResult.output.areaContext,
              facilityIndex: index + 1,
              totalFacilities: researchResult.output.facilityData.length
            }
          })
        );

        // Execute batch enhancement using Trigger.dev's batchTriggerAndWait
        const batchResults = await enhanceFacilityTask.batchTriggerAndWait(
          enhancementPayloads
        );

        // Process results with proper error handling
        const enhancedFacilities = [];
        for (let i = 0; i < batchResults.runs.length; i++) {
          const run = batchResults.runs[i];
          const originalFacility = researchResult.output.facilityData[i];
          
          if (run.ok) {
            // Merge the enhancement data with the original facility
            enhancedFacilities.push({
              ...originalFacility,
              ...run.output  // This now contains only insights, reviewAnalysis, etc.
            });
          } else {
            console.error(
              `  ❌ Batch enhancement failed for facility ${i + 1}:`,
              run.error
            );
            // Fallback to original facility if enhancement fails
            enhancedFacilities.push(originalFacility);
          }
        }

        const duration = Math.floor((Date.now() - startTime) / 1000);
        console.log(
          `✅ All ${enhancedFacilities.length} facilities enhanced in ${duration} seconds`
        );

        // Generate aggregate insights from all individual analyses
        const aggregateInsights = generateAggregateInsights(enhancedFacilities);

        // Update research with enhanced facilities
        researchResult.output.facilityData = enhancedFacilities;
        researchResult.output.aggregateInsights = aggregateInsights;

        console.log("✅ Research enhanced with individual facility insights");
      }

      console.log("✅ Step 1 COMPLETE");

      // Step 2: Generate report
      console.log("🚀 Starting Step 2: Generating report...");
      metadata.set("status", {
        progress: 37,
        label: "Step 2/3: Initializing comprehensive report generation...",
      });

      const report = await generateReport.triggerAndWait({
        topic: payload.prompt,
        researchData: researchResult.output,
      });

      metadata.set("status", {
        progress: 85,
        label: "Step 2/3: Comprehensive report complete",
      });

      if (!report.ok) {
        throw new Error("Failed to generate report");
      }

      reportContent = report.output.report;
      console.log("✅ Step 2 COMPLETE");

      // Step 3 removed - summary now included in comprehensive report

      // Step 3: Create HTML report file
      console.log("🚀 Starting Step 3: Creating HTML report...");
      metadata.set("status", {
        progress: 85,
        label: "Step 3/3: Generating HTML report...",
      });

      const reportName = `facility_research_summary_${Date.now()}`;
      // Use the comprehensive report directly
      const completeContent = `
<div class="comprehensive-report">
  ${reportContent}
</div>`.trim();

      const html = await generateHtmlAndUpload.triggerAndWait({
        report: completeContent,
        name: reportName,
      });

      metadata.set("status", {
        progress: 92,
        label: "Step 3/3: Uploading HTML to storage...",
      });

      if (!html.ok) {
        throw new Error("Failed to generate HTML report");
      }

      htmlResult = html.output;
      metadata.set("htmlName", html.output.key);
      metadata.set("status", {
        progress: 100,
        label: "Complete! Report ready for viewing",
      });

      console.log("🎉 ALL 3 STEPS COMPLETE! SUCCESS!");
    } catch (error) {
      console.error("Error in orchestrator:", error);
      // Preserve last known progress instead of resetting to 0
      const currentStatus = metadata.get("status") as
        | { progress?: number; label?: string }
        | undefined;
      const lastProgress = currentStatus?.progress || 0;

      metadata.set("status", {
        progress: lastProgress,
        label: `Error: ${
          error instanceof Error
            ? error.message.substring(0, 50)
            : "Unknown error"
        }...`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }

    try {
      const htmlName = metadata.get("htmlName");
      const status = metadata.get("status");

      return {
        message: "🎉 SUCCESS! All 3 steps completed. Report ready for viewing!",
        htmlKey: htmlName,
        status: status,
        research: researchResult?.output || researchResult,
        report: reportContent,
        html: htmlResult,
      };
    } catch (error) {
      console.error("Error in final return:", error);
      throw error;
    }
  },
});

export const deepResearch = task({
  id: "deep-research-helper",
  run: async (payload: {
    prompt: string;
    facilities: string[];
    location: {
      type: "zip" | "city";
      value: string;
      state?: string;
    };
    userPreferences?: {
      budget?: { min?: number; max?: number };
      careType?: 'assisted_living' | 'skilled_nursing' | 'memory_care' | 'independent_living';
      priorities?: string[];
    };
  }) => {
    const researchStartTime = new Date();

    // Set default values for userPreferences
    const userPreferences = {
      budget: {
        min: payload.userPreferences?.budget?.min ?? 0,
        max: payload.userPreferences?.budget?.max ?? 1000000
      },
      careType: payload.userPreferences?.careType ?? 'assisted_living',
      priorities: payload.userPreferences?.priorities ?? ['quality', 'proximity', 'cost']
    };

    const research: Research = {
      userPreferences: userPreferences,
      facilityData: [],
      comparisonMatrix: null,
      areaContext: null,
      searchResults: [],
      learnings: [],
      completedQueries: [],
      summary: {
        totalFacilities: 0,
        totalSearchResults: 0,
        totalLearnings: 0,
        budgetRange: `$${userPreferences.budget.min.toLocaleString()} - $${userPreferences.budget.max.toLocaleString()}`,
        careTypeSummary: userPreferences.careType,
        locationSummary: `${payload.location.value}${
          payload.location.state ? `, ${payload.location.state}` : ""
        }`,
      },
      insights: {
        keyFindings: [],
        recommendations: [],
        keyDifferentiators: [],
        costAnalysis: "",
        qualityMetrics: [],
        riskFactors: [],
      },
      metadata: {
        researchStartTime,
        searchQueriesUsed: [],
        dataCompleteness: "minimal",
      },
    };

    try {
      // Step 1: Get facility data from database
      await executeFacilityLookup(research, payload);

      // Step 2: Execute enrichment web research based on found facilities
      await executeEnrichmentResearch(research, payload);

      // Step 3: Finalize research data
      await finalizeResearchData(research, researchStartTime);
    } catch (error) {
      console.error("Error in deepResearch:", error);
      // Preserve last progress and add error context
      // Read the last known local status
      const currentStatus = metadata.get("localStatus") as
        | { progress?: number; label?: string }
        | undefined;
      const lastProgress = currentStatus?.progress || 33; // Default to 33% if no local status

      const errorStatus = {
        progress: lastProgress,
        label: `Continuing with partial data after error`,
        details: error instanceof Error ? error.message : String(error),
      };
      metadata.parent.set("status", errorStatus);
      metadata.set("localStatus", errorStatus);
      // Continue with partial data
    }

    return research;
  },
});

const executeFacilityLookup = async (research: Research, payload: any) => {
  const statusUpdate = {
    progress: 2,
    label: "Searching facility database...",
  };
  metadata.parent.set("status", statusUpdate);
  metadata.set("localStatus", statusUpdate);

  try {
    const facilityLookupResult = await facilityLookup.triggerAndWait({
      facilityNames: payload.facilities,
      location: payload.location,
      careType: research.userPreferences.careType as any,
      maxPrice: research.userPreferences.budget.max,
      limit: 5,
    });

    if (facilityLookupResult.ok && facilityLookupResult.output) {
      const output = facilityLookupResult.output;

      // Extract facility data from the new structure
      const foundFacilities =
        output.searchedFacilities?.filter((r: any) => r.found && r.facility) ||
        [];

      // Preserve distance_miles when extracting facilities
      research.facilityData = foundFacilities.map((r: any) => {
        console.log(`📏 Distance for ${r.facility.basic_info?.name}: ${r.distance_miles} miles`);
        return {
          ...r.facility,
          distance_miles: r.distance_miles
        };
      });
      research.comparisonMatrix = output.comparisonMatrix;
      research.areaContext = output.areaOverview;
      research.summary.totalFacilities = research.facilityData.length;

      console.log(
        `✅ Found ${research.facilityData.length}/${payload.facilities.length} facilities`
      );

      if (research.comparisonMatrix) {
        console.log("✅ Comparison matrix generated");
      }

      // Update data completeness based on what we found
      if (research.facilityData.length >= payload.facilities.length * 0.8) {
        research.metadata.dataCompleteness = "full";
      } else if (research.facilityData.length > 0) {
        research.metadata.dataCompleteness = "partial";
      }

      const statusUpdate = {
        progress: 12,
        label: `Found ${research.facilityData.length} of ${payload.facilities.length} facilities`,
      };
      metadata.parent.set("status", statusUpdate);
      metadata.set("localStatus", statusUpdate);
    } else {
      console.error("❌ Facility lookup failed or returned no data");
      research.facilityData = [];

      const statusUpdate = {
        progress: 5,
        label: "Limited facility data, enhancing with web search",
        details: "Database lookup incomplete - using web enrichment",
      };
      metadata.parent.set("status", statusUpdate);
      metadata.set("localStatus", statusUpdate);
    }
  } catch (error) {
    console.error("💥 Facility lookup exception:", error);
    research.facilityData = [];

    const statusUpdate = {
      progress: 5,
      label: "Facility search error, proceeding with web enrichment",
      details: error instanceof Error ? error.message : "Unknown error",
    };
    metadata.parent.set("status", statusUpdate);
    metadata.set("localStatus", statusUpdate);
  }
};

const generateEnrichmentQuestions = async (
  research: Research,
  payload: any
): Promise<string[]> => {
  // Generate session ID for tracking question generation
  const sessionId = `questions-${Date.now()}-${Math.random()
    .toString(36)
    .substring(2, 11)}`;
  const trackingHeaders = getTrackingHeaders(
    sessionId,
    "/research/questions",
    undefined,
    "question-generation",
    "flash-lite"
  );

  // Extract complete profiles for all facilities
  const enrichedFacilities = research.facilityData.map((facility) =>
    extractCompleteFacilityProfile(facility)
  );

  // Analyze reviews for patterns
  const reviewInsights = research.facilityData.map((facility) =>
    analyzeReviewsForInsights(facility.google_reviews)
  );

  // Extract FAQ concerns
  const faqConcerns = research.facilityData.map((facility) =>
    extractConcernsFromFAQs(facility.faqs)
  );

  // Identify information gaps
  const informationGaps = research.facilityData.map((facility) =>
    identifyInformationGaps(facility, research.userPreferences.priorities)
  );

  // Build RICH context with cleaner JSON serialization
  const facilitiesContext = formatFacilityDataAsJSON(
    enrichedFacilities,
    reviewInsights,
    faqConcerns,
    informationGaps
  );

  const locationStr = `${payload.location.value}${
    payload.location.state ? `, ${payload.location.state}` : ""
  }`;

  const { object } = await generateObject({
    model: mainModel,
    headers: trackingHeaders,
    prompt: `Generate 5-8 highly specific, actionable questions for web research based on the comprehensive facility data below.

**CONTEXT:**
Original Query: "${payload.prompt}"
Location: ${locationStr}
Care Type: ${research.userPreferences.careType}
Budget: $${research.userPreferences.budget.min} - $${
      research.userPreferences.budget.max
    }
User Priorities: ${research.userPreferences.priorities.join(", ")}

**DETAILED FACILITY PROFILES WITH INSIGHTS:**
${facilitiesContext}

**AREA MARKET CONTEXT:**
<market-context>
${JSON.stringify(
  {
    totalFacilities: research.areaContext?.summary?.total_facilities,
    avgRating: research.areaContext?.summary?.avg_google_rating,
    priceDistribution: research.areaContext?.price_ranges,
  },
  null,
  2
)}
</market-context>

**INSTRUCTIONS FOR QUESTION GENERATION:**

1. ADDRESS SPECIFIC CONCERNS from reviews and FAQs:
   - If reviews mention staffing issues, ask about recent staffing changes
   - If FAQs ask about costs, investigate hidden fees
   - If cons mention specific problems, research current status

2. FILL INFORMATION GAPS:
   - Focus on missing critical information identified above
   - Update outdated information (reviews older than 6 months)
   - Verify claims that seem inconsistent

3. INVESTIGATE RECENT CHANGES:
   - Ask about changes since the oldest review date
   - Research any recent inspections or violations
   - Check for management or ownership changes

4. ALIGN WITH USER PRIORITIES:
   - For "staff-to-resident ratio": Get specific current numbers
   - For "quality of care": Find recent inspection reports
   - For "amenities": Verify what's actually included vs. extra cost

5. GENERATE COMPARATIVE INSIGHTS:
   - How does this facility compare to area averages?
   - What makes this facility unique in the market?
   - Are the prices justified by the amenities offered?

Generate questions that web search can definitively answer with current information.`,
    schema: z.object({
      questions: z
        .array(
          z.object({
            question: z
              .string()
              .describe(
                "A specific, actionable question that web search could answer"
              ),
            rationale: z
              .string()
              .describe("Why this question matters for family decision-making"),
            category: z
              .enum([
                "facility_quality",
                "safety_compliance",
                "costs_pricing",
                "family_experience",
              ])
              .describe("Category for organizing results"),
            targetedInsight: z
              .string()
              .describe("What specific unknown we're trying to uncover"),
          })
        )
        .min(5)
        .max(8),
    }),
  });

  console.log(`✅ Generated ${object.questions.length} research questions`);

  return object.questions.map((q) => q.question);
};

const executeEnrichmentResearch = async (research: Research, payload: any) => {
  // Start at 15% after facility search
  const startProgress = 15;

  const initialStatus = {
    progress: startProgress,
    label: "Generating enrichment queries...",
  };
  metadata.parent.set("status", initialStatus);
  metadata.set("localStatus", initialStatus);

  // Generate intelligent research questions using LLM
  const enrichmentQueries = await generateEnrichmentQuestions(
    research,
    payload
  );

  // Update progress after question generation
  const questionStatus = {
    progress: 14,
    label: `Generated ${enrichmentQueries.length} intelligent research questions`,
  };
  metadata.parent.set("status", questionStatus);
  metadata.set("localStatus", questionStatus);

  research.completedQueries = enrichmentQueries;
  research.metadata.searchQueriesUsed = enrichmentQueries;

  console.log(
    `📋 Generated ${enrichmentQueries.length} questions for web research`
  );

  const searchStartStatus = {
    progress: 15,
    label: `Starting web research for ${enrichmentQueries.length} questions...`,
  };
  metadata.parent.set("status", searchStartStatus);
  metadata.set("localStatus", searchStartStatus);

  // Dynamic progress allocation for enrichment searches (15-35%)
  const searchStartProgress = 15;
  const searchEndProgress = 35;
  const searchRange = searchEndProgress - searchStartProgress;

  if (enrichmentQueries.length === 0) {
    console.warn("No research questions generated; skipping web search.");
    return;
  }

  // Execute web research in parallel using batch operations
  console.log(`🚀 Executing ${enrichmentQueries.length} searches in parallel`);

  // Update progress to show batch execution starting
  const batchStartStatus = {
    progress: Math.floor(searchStartProgress + searchRange * 0.2),
    label: `Executing ${enrichmentQueries.length} searches in parallel...`,
  };
  metadata.parent.set("status", batchStartStatus);
  metadata.set("localStatus", batchStartStatus);

  // Execute all searches in parallel using batchTriggerAndWait
  const batchResults = await searchWebTask.batchTriggerAndWait(
    enrichmentQueries.map((query) => ({
      payload: { query, numResults: 2 },
    }))
  );

  console.log(`✅ Completed ${batchResults.runs.length} searches`);

  // Update progress after batch completion
  const batchCompleteStatus = {
    progress: Math.floor(searchStartProgress + searchRange * 0.8),
    label: `Processing ${batchResults.runs.length} search results...`,
  };
  metadata.parent.set("status", batchCompleteStatus);
  metadata.set("localStatus", batchCompleteStatus);

  // Step 1: Collect all search results that need processing
  const allProcessingTasks = [];
  for (let i = 0; i < batchResults.runs.length; i++) {
    const run = batchResults.runs[i];
    const query = enrichmentQueries[i];

    if (run.ok && run.output.results?.length > 0) {
      allProcessingTasks.push({
        queryIndex: i,
        query: query,
        searchResults: run.output.results,
      });
    } else if (!run.ok) {
      console.warn(
        `❌ Search ${i + 1}/${
          enrichmentQueries.length
        } failed for query: "${query}"`,
        run.error
      );
    }
  }

  // Update status for parallel processing
  const parallelProcessStatus = {
    progress: Math.floor(searchStartProgress + searchRange * 0.85),
    label: `Processing ${allProcessingTasks.length} search queries in parallel...`,
  };
  metadata.parent.set("status", parallelProcessStatus);
  metadata.set("localStatus", parallelProcessStatus);

  // Step 2: Process all relevance evaluations in parallel
  const processedResults = await Promise.all(
    allProcessingTasks.map(async ({ queryIndex, query, searchResults }) => {
      const filteredResults = await processSearchResults(query, searchResults);
      return { queryIndex, query, filteredResults };
    })
  );

  // Step 3: Collect all learning generation tasks
  const learningTasks = [];
  for (const { queryIndex, query, filteredResults } of processedResults) {
    for (const searchResult of filteredResults) {
      learningTasks.push({
        queryIndex,
        query,
        searchResult,
        userPreferences: research.userPreferences,
        location: payload.location,
      });
    }
  }

  console.log(`Generating learnings for ${learningTasks.length} results`);

  // Step 4: Generate all learnings in parallel
  const learningPromises = learningTasks.map((task) =>
    generateLearnings(
      task.query,
      task.searchResult,
      task.userPreferences,
      task.location
    ).catch((error) => {
      console.error(`Learning generation failed for "${task.query}":`, error);
      return null;
    })
  );

  const allLearnings = await Promise.all(learningPromises);

  // Step 5: Process results and update research object
  for (const { filteredResults } of processedResults) {
    // Update research object
    research.searchResults.push(...filteredResults);
    research.summary.totalSearchResults += filteredResults.length;
    // Note: searchResults already contains the sources, no need for duplicate tracking
  }

  // Add all valid learnings to research
  for (const learning of allLearnings) {
    if (learning?.learning && learning?.followUpQuestions) {
      research.learnings.push(learning as Learning);
      research.summary.totalLearnings++;
    }
  }

  console.log(
    `✅ Web enrichment complete: ${research.searchResults.length} results, ${research.learnings.length} insights`
  );

  // Final progress update
  const finalProcessStatus = {
    progress: searchEndProgress - 2,
    label: `Processed all ${enrichmentQueries.length} search results`,
  };
  metadata.parent.set("status", finalProcessStatus);
  metadata.set("localStatus", finalProcessStatus);

  // Final analysis phase - only advance if we actually found data
  const finalProgress =
    research.searchResults.length > 0 ? 33 : searchEndProgress;

  const finalStatus = {
    progress: finalProgress,
    label:
      research.searchResults.length > 0
        ? `Analyzing ${research.searchResults.length} sources...`
        : `Limited data found - ${research.searchResults.length} sources`,
  };
  metadata.parent.set("status", finalStatus);
  metadata.set("localStatus", finalStatus);
};

const finalizeResearchData = async (research: Research, startTime: Date) => {
  // Only report 35% if we have meaningful data
  const completionProgress =
    research.facilityData.length > 0 || research.searchResults.length > 3
      ? 35
      : 33;

  const completionStatus = {
    progress: completionProgress,
    label: `Step 1 complete: ${research.facilityData.length} facilities, ${research.searchResults.length} sources`,
  };
  metadata.parent.set("status", completionStatus);
  metadata.set("localStatus", completionStatus);

  // Update metadata with timing information
  const endTime = new Date();
  research.metadata.researchEndTime = endTime;
  // Sources are already tracked in searchResults

  // Calculate and log duration
  const durationMs = endTime.getTime() - startTime.getTime();
  const durationSec = Math.floor(durationMs / 1000);
  console.log(`Research completed in ${durationSec} seconds`);
};

// generateSearchQueries has been removed - we now generate enrichment queries directly based on found facilities

// Process search results from batch execution
const processSearchResults = async (
  query: string,
  searchResults: SearchResult[]
): Promise<SearchResult[]> => {
  // Parallel evaluation of all results
  const evaluationPromises = searchResults.map((result) =>
    evaluateResult(query, result)
      .then((isRelevant) => ({ result, isRelevant }))
      .catch((error) => {
        console.error(`Evaluation failed for ${result.title}:`, error);
        return { result, isRelevant: false };
      })
  );

  const evaluations = await Promise.all(evaluationPromises);

  // Filter and return only relevant results
  const relevantResults = evaluations
    .filter(({ isRelevant }) => isRelevant)
    .map(({ result }) => result);

  return relevantResults;
};

// Helper function to evaluate relevance
const evaluateResult = async (
  query: string,
  result: SearchResult
): Promise<boolean> => {
  // Skip evaluation if content is too short or looks like navigation
  if (!result.content || result.content.length < 100) {
    return false;
  }

  try {
    // Generate session ID for tracking result evaluation
    const sessionId = `eval-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 11)}`;
    const trackingHeaders = getTrackingHeaders(
      sessionId,
      "/research/evaluate",
      undefined,
      "result-evaluation",
      "flash-lite"
    );

    const { object: evaluation } = await generateObject({
      model: mainModel,
      headers: trackingHeaders,
      prompt: `Evaluate if this search result DEFINITIVELY ANSWERS the query: "${query}"

<search_result>
Title: ${result.title}
URL: ${result.url}
Content: ${(result.content ?? "").slice(0, 3000)}
</search_result>

Critical evaluation criteria:
1. Does the content contain SPECIFIC, FACTUAL information that directly answers the query?
2. For cost queries: Are actual dollar amounts or price ranges provided?
3. For facility queries: Are specific facility names, addresses, or details included?
4. For location queries: Is information specific to the exact location mentioned?

If the content is just navigation menus, state lists, or generic information without specific answers, mark as IRRELEVANT.

Only mark as "relevant" if the content contains concrete, actionable information that directly addresses the query.
Return "irrelevant" for partial matches, vague content, or pages requiring further navigation.`,
      schema: z.object({
        evaluation: z.enum(["relevant", "irrelevant"]),
      }),
    });

    return evaluation.evaluation === "relevant";
  } catch (error) {
    console.error(`Error evaluating result for query "${query}":`, error);
    // Default to irrelevant if evaluation fails to avoid including junk content
    return false;
  }
};

const generateLearnings = async (
  query: string,
  searchResult: SearchResult,
  userPreferences: {
    budget: { min: number; max: number };
    careType: string;
    priorities: string[];
  },
  location: { type: "zip" | "city"; value: string; state?: string }
) => {
  try {
    // Generate session ID for tracking learning generation
    const sessionId = `learning-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 11)}`;
    const trackingHeaders = getTrackingHeaders(
      sessionId,
      "/research/learning",
      undefined,
      "learning-generation",
      "flash-lite"
    );

    const { object } = await generateObject({
      model: mainModel,
      headers: trackingHeaders,
      prompt: `The user is researching "${query}" for facility information. The following search result was deemed relevant.
        
User preferences:
- Budget: $${userPreferences.budget.min} - $${userPreferences.budget.max}
- Care type: ${userPreferences.careType}
- Location: ${
        location.type === "zip"
          ? location.value
          : `${location.value}${location.state ? `, ${location.state}` : ""}`
      }
- Priorities: ${userPreferences.priorities.join(", ")}

Generate a learning and follow-up questions from the following search result:
   
<search_result>
Title: ${searchResult.title}
URL: ${searchResult.url}
Content: ${(searchResult.content ?? "").slice(0, 4000)}
</search_result>

Extract key insights and create 2-3 follow-up questions that would help the user make informed decisions.`,
      schema: z.object({
        learning: z.string(),
        followUpQuestions: z.array(z.string()).min(2).max(3),
      }),
    });
    return object;
  } catch (error) {
    console.error(`Error generating learnings for query "${query}":`, error);
    return {
      learning: `Found relevant information about "${query}" from ${searchResult.url}`,
      followUpQuestions: [
        `What are the key implications of ${query} for the user's needs?`,
        `How does this information affect the user's facility selection?`,
      ],
    };
  }
};
