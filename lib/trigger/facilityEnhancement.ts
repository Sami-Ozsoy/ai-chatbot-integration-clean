import { task, metadata } from "@trigger.dev/sdk/v3";
import { generateObject } from "ai";
import { z } from "zod";
import { flashLiteModel, getTrackingHeaders } from "./aiModel";
import {
  extractCompleteFacilityProfile,
  analyzeReviewsForInsights,
  extractConcernsFromFAQs,
  identifyInformationGaps,
} from "./facilityContextHelpers";
import { formatSingleFacilityAsJSON } from "./dataFormatting";

// Types for facility enhancement
type Learning = {
  learning: string;
  followUpQuestions: string[];
};

/**
 * Enhance a single facility with focused AI analysis
 * This runs in parallel for each facility
 */
export const enhanceSingleFacility = async (
  facility: any,
  webLearnings: Learning[], // All web research insights
  userPreferences: any,
  areaContext: any
): Promise<any> => {
  // Extract complete profile for prompt formatting only (not returned to avoid duplication)
  const enrichedFacility = extractCompleteFacilityProfile(facility);

  // Extract insights specific to this facility
  const reviewInsights = analyzeReviewsForInsights(facility.google_reviews);
  const faqConcerns = extractConcernsFromFAQs(facility.faqs);
  const informationGaps = identifyInformationGaps(
    facility,
    userPreferences?.priorities || []
  );

  // Filter web learnings relevant to this facility
  const relevantLearnings = webLearnings.filter(
    (learning) =>
      learning.learning
        .toLowerCase()
        .includes(enrichedFacility.name.toLowerCase()) ||
      learning.learning.toLowerCase().includes("all facilities") ||
      learning.learning.toLowerCase().includes("general")
  );

  // Generate session ID for tracking
  const sessionId = `enhance-facility-${
    facility.basic_info?.slug || "unknown"
  }-${Date.now()}`;
  const trackingHeaders = getTrackingHeaders(
    sessionId,
    "/research/enhance-single",
    undefined,
    "facility-enhancement",
    "flash-lite"
  );

  // Build focused prompt for THIS facility only using shared formatter
  const facilityData = formatSingleFacilityAsJSON(enrichedFacility, {
    webLearnings: relevantLearnings,
    areaContext: areaContext,
    userPreferences: userPreferences,
  });

  const facilityPrompt = `Analyze this specific facility and generate actionable insights.

${facilityData}

ANALYSIS REQUIREMENTS:
Analyze THIS SPECIFIC FACILITY and identify:
1. Quality Assessment: Based on CMS ratings, is this a high-quality facility?
2. Staffing Concerns: Flag if RN hours <0.5/day or turnover >50%
3. Safety Issues: Note if deficiencies >10 or deficiency score high
4. Clinical Concerns: Flag high UTI (>5%), falls (>3%), or restraint use (>2%)
5. Red Flags: Identify substantiated complaints, fines, or ownership changes
6. Value Assessment: Does quality justify the price for this specific facility?
7. Fit for User: How well does this facility match user priorities?
8. Key Strengths: What makes this facility stand out positively?
9. Key Concerns: What are the main risks or downsides?
10. Questions to Ask: What 3-5 critical questions should families ask during a visit? (maximum 7)`;

  // Generate insights for this specific facility
  const { object: facilityInsights } = await generateObject({
    model: flashLiteModel,
    headers: trackingHeaders,
    prompt: facilityPrompt,
    schema: z.object({
      facilityName: z.string().describe("The facility name"),
      overallAssessment: z
        .string()
        .describe("Brief overall quality assessment"),
      qualityScore: z
        .number()
        .min(1)
        .max(10)
        .describe("Overall quality score 1-10"),

      strengths: z
        .array(z.string())
        .describe("Top 3-5 strengths of this facility"),

      concerns: z
        .array(z.string())
        .describe("Major concerns or red flags identified"),

      staffingAnalysis: z
        .object({
          assessment: z.enum(["excellent", "good", "concerning", "critical"]),
          details: z.string(),
        })
        .describe("Staffing quality assessment"),

      safetyAnalysis: z
        .object({
          assessment: z.enum(["excellent", "good", "concerning", "critical"]),
          details: z.string(),
        })
        .describe("Safety record assessment"),

      valueAssessment: z
        .object({
          rating: z.enum([
            "excellent_value",
            "good_value",
            "fair_value",
            "poor_value",
          ]),
          explanation: z.string(),
        })
        .describe("Price-to-quality value assessment"),

      userFit: z
        .object({
          matchScore: z.number().min(0).max(10),
          explanation: z.string(),
        })
        .describe("How well facility matches user needs"),

      questionsToAsk: z
        .array(z.string())
        .min(3)
        .max(7)
        .describe("Critical questions for facility visit (aim for 3-5, max 7)"),

      bottomLine: z.string().describe("One sentence summary recommendation"),
    }),
  });

  // Return only the generated insights, not the duplicated data
  return {
    insights: facilityInsights,
    reviewAnalysis: reviewInsights,
    faqAnalysis: faqConcerns,
  };
};

/**
 * Trigger.dev task wrapper for facility enhancement
 * Provides full observability and error handling for each facility
 */
export const enhanceFacilityTask = task({
  id: "enhance-facility",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
  },
  run: async (payload: {
    facility: any;
    webLearnings: Learning[];
    userPreferences: any;
    areaContext: any;
    facilityIndex: number;
    totalFacilities: number;
  }) => {
    const {
      facility,
      webLearnings,
      userPreferences,
      areaContext,
      facilityIndex,
      totalFacilities,
    } = payload;

    // Update parent metadata with progress
    if (metadata.parent) {
      metadata.parent.set("facilityProgress", {
        current: facilityIndex,
        total: totalFacilities,
        facilityName: facility.basic_info?.name || facility.name || "Unknown",
        status: "enhancing",
      });
    }

    console.log(
      `  🏥 Starting enhancement for facility ${facilityIndex}/${totalFacilities}: ${
        facility.basic_info?.name || facility.name || "Unknown"
      }`
    );

    try {
      // Call existing enhancement logic
      const enhanced = await enhanceSingleFacility(
        facility,
        webLearnings,
        userPreferences,
        areaContext
      );

      // Log success with quality score
      console.log(
        `  ✅ Facility ${facilityIndex} enhanced: ${enhanced.insights.facilityName} (Quality: ${enhanced.insights.qualityScore}/10)`
      );

      // Update parent metadata with success
      if (metadata.parent) {
        metadata.parent.set("facilityProgress", {
          current: facilityIndex,
          total: totalFacilities,
          facilityName: enhanced.insights.facilityName,
          status: "completed",
          qualityScore: enhanced.insights.qualityScore,
        });
      }

      // Return only the generated insights, not the entire facility
      return {
        insights: enhanced.insights,
        reviewAnalysis: enhanced.reviewAnalysis,
        faqAnalysis: enhanced.faqAnalysis,
      };
    } catch (error) {
      console.error(`  ❌ Failed to enhance facility ${facilityIndex}:`, error);

      // Update parent metadata with failure
      if (metadata.parent) {
        metadata.parent.set("facilityProgress", {
          current: facilityIndex,
          total: totalFacilities,
          facilityName: facility.basic_info?.name || facility.name || "Unknown",
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }

      // Re-throw to trigger retry logic
      throw error;
    }
  },
});

/**
 * Generate aggregate insights from all individual facility analyses
 * This combines individual insights for the final report
 */
export const generateAggregateInsights = (enhancedFacilities: any[]) => {
  // Sort facilities by quality score
  const sortedByQuality = [...enhancedFacilities].sort(
    (a, b) => (b.insights?.qualityScore || 0) - (a.insights?.qualityScore || 0)
  );

  // Sort by user fit
  const sortedByFit = [...enhancedFacilities].sort(
    (a, b) =>
      (b.insights?.userFit?.matchScore || 0) -
      (a.insights?.userFit?.matchScore || 0)
  );

  // Identify best options
  const bestOverall = sortedByQuality[0];
  const bestValue =
    enhancedFacilities.find(
      (f) => f.insights?.valueAssessment?.rating === "excellent_value"
    ) ||
    enhancedFacilities.find(
      (f) => f.insights?.valueAssessment?.rating === "good_value"
    );
  const bestFit = sortedByFit[0];

  // Collect all concerns across facilities
  const allConcerns = enhancedFacilities.flatMap(
    (f) => f.insights?.concerns || []
  );

  // Identify critical facilities
  const criticalFacilities = enhancedFacilities.filter(
    (f) =>
      f.insights?.staffingAnalysis?.assessment === "critical" ||
      f.insights?.safetyAnalysis?.assessment === "critical"
  );

  return {
    totalFacilities: enhancedFacilities.length,

    recommendations: {
      bestOverall: bestOverall
        ? {
            name: bestOverall.insights.facilityName,
            score: bestOverall.insights.qualityScore,
            reason: bestOverall.insights.bottomLine,
          }
        : null,

      bestValue: bestValue
        ? {
            name: bestValue.insights.facilityName,
            score: bestValue.insights.qualityScore,
            reason: bestValue.insights.valueAssessment.explanation,
          }
        : null,

      bestFit: bestFit
        ? {
            name: bestFit.insights.facilityName,
            matchScore: bestFit.insights.userFit.matchScore,
            reason: bestFit.insights.userFit.explanation,
          }
        : null,
    },

    warnings: {
      criticalIssues: criticalFacilities.map((f) => ({
        facility: f.insights.facilityName,
        issues: f.insights.concerns,
      })),

      majorConcerns: allConcerns.filter(
        (c) =>
          c.toLowerCase().includes("critical") ||
          c.toLowerCase().includes("serious") ||
          c.toLowerCase().includes("dangerous")
      ),
    },

    comparisonSummary: {
      qualityRange: {
        highest: sortedByQuality[0]?.insights?.qualityScore,
        lowest:
          sortedByQuality[sortedByQuality.length - 1]?.insights?.qualityScore,
      },

      priceRange: {
        highest: Math.max(
          ...enhancedFacilities.map((f) => f.pricing?.max || 0)
        ),
        lowest: Math.min(
          ...enhancedFacilities
            .filter((f) => f.pricing?.min)
            .map((f) => f.pricing.min)
        ),
      },

      cmsRatings: {
        fiveStar: enhancedFacilities.filter(
          (f) => f.cms_data?.overview?.ratings?.overall === 5
        ).length,
        oneStar: enhancedFacilities.filter(
          (f) => f.cms_data?.overview?.ratings?.overall === 1
        ).length,
      },
    },
  };
};
