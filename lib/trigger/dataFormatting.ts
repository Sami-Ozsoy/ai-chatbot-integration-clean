/**
 * Data formatting utilities for facility research pipeline
 * Contains functions for converting facility data into clean JSON formats
 * with semantic tagging for better LLM comprehension
 */

/**
 * Format a single facility's data as clean JSON with semantic tags
 * This is the single source of truth for facility JSON formatting
 *
 * @param facility - The enriched facility profile from extractCompleteFacilityProfile
 * @param extras - Optional additional data to include in the formatting
 * @returns Formatted string with JSON blocks for AI consumption
 */
export const formatSingleFacilityAsJSON = (
  facility: any,
  extras?: {
    facilityNumber?: number; // For "Facility 1:", "Facility 2:", etc.
    reviewInsights?: any; // From analyzeReviewsForInsights
    faqConcerns?: any; // From extractConcernsFromFAQs
    informationGaps?: any; // From identifyInformationGaps
    webLearnings?: any[]; // Relevant web research findings
    areaContext?: any; // Market context data
    userPreferences?: any; // User requirements
    individualInsights?: any; // AI insights from enhanceSingleFacility
    cmsComparisonTable?: string; // If present, skip inline quality measures
    // Future: Additional specialized reports/analyses can be added here
  }
): string => {
  const parts: string[] = [];

  // Header
  if (extras?.facilityNumber) {
    parts.push(`Facility ${extras.facilityNumber}: ${facility.name}`);
  } else {
    parts.push(`**FACILITY: ${facility.name}**`);
  }
  parts.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  // Basic Info
  parts.push("BASIC INFO:");
  parts.push(
    `- Location: ${facility.location?.fullAddress || "N/A"} (${
      facility.location?.distanceMiles || "N/A"
    } miles away)`
  );
  parts.push(`- Type: ${facility.type || "N/A"}`);
  if (facility.contact?.phone) {
    parts.push(`- Phone: ${facility.contact.phone}`);
  }
  if (facility.contact?.website) {
    parts.push(`- Website: ${facility.contact.website}`);
  }

  // Ratings - ALWAYS include
  parts.push("\nRATINGS:");
  parts.push("<ratings>");
  parts.push(JSON.stringify(facility.ratings, null, 2));
  parts.push("</ratings>");

  // Staffing Metrics - conditional
  if (facility.staffing) {
    parts.push("\nSTAFFING METRICS:");
    parts.push("<staffing>");
    parts.push(JSON.stringify(facility.staffing, null, 2));
    parts.push("</staffing>");
  }

  // Inspections - conditional
  if (facility.inspections) {
    parts.push("\nINSPECTIONS:");
    parts.push("<inspections>");
    parts.push(JSON.stringify(facility.inspections, null, 2));
    parts.push("</inspections>");
  }

  // Quality Measures - conditional (skip if CMS comparison table exists)
  if (facility.qualityMeasures && !extras?.cmsComparisonTable) {
    parts.push("\nQUALITY MEASURES:");
    parts.push("<quality-measures>");
    parts.push(JSON.stringify(facility.qualityMeasures, null, 2));
    parts.push("</quality-measures>");
  } else if (extras?.cmsComparisonTable) {
    parts.push("\n[Quality metrics included in comprehensive CMS comparison table]");
  }

  // Complaints - conditional
  if (facility.complaints) {
    parts.push("\nCOMPLAINTS & PENALTIES:");
    parts.push("<complaints>");
    parts.push(JSON.stringify(facility.complaints, null, 2));
    parts.push("</complaints>");
  }

  // Ownership - conditional
  if (facility.ownership) {
    parts.push("\nOWNERSHIP:");
    parts.push("<ownership>");
    parts.push(JSON.stringify(facility.ownership, null, 2));
    parts.push("</ownership>");
  }

  // Pricing
  if (facility.pricing) {
    parts.push("\nPRICING:");
    parts.push(
      `- Range: ${facility.pricing.formatted || "Contact for pricing"}`
    );
    if (facility.pricing.min) {
      parts.push(`- Min: $${facility.pricing.min}`);
    }
    if (facility.pricing.max) {
      parts.push(`- Max: $${facility.pricing.max}`);
    }
  }

  // Recent Reviews
  if (facility.reviews?.length > 0) {
    parts.push("\nRECENT REVIEWS (Last 3):");
    parts.push("<reviews>");
    parts.push(JSON.stringify(facility.reviews.slice(0, 3), null, 2));
    parts.push("</reviews>");
  }

  // Review Insights - if provided
  if (extras?.reviewInsights) {
    parts.push("\nREVIEW INSIGHTS:");
    parts.push("<review-insights>");
    parts.push(JSON.stringify(extras.reviewInsights, null, 2));
    parts.push("</review-insights>");
  }

  // Services & Amenities
  if (facility.services) {
    parts.push("\nSERVICES & AMENITIES:");
    parts.push("<services>");
    parts.push(
      JSON.stringify(
        {
          keyFeatures: facility.services.keyFeatures || [],
          careServicesCount: facility.services.careServices?.length || 0,
          careServicesSample:
            facility.services.careServices?.slice(0, 10) || [],
          amenitiesCount: facility.services.amenities?.length || 0,
          amenitiesSample: facility.services.amenities?.slice(0, 10) || [],
          activitiesCount: facility.services.activities?.length || 0,
          activitiesSample: facility.services.activities?.slice(0, 10) || [],
          dining: facility.services.dining || [],
          petPolicy: facility.services.petPolicy || null,
        },
        null,
        2
      )
    );
    parts.push("</services>");
  }

  // FAQs - if provided
  if (extras?.faqConcerns) {
    parts.push("\nFREQUENTLY ASKED QUESTIONS:");
    parts.push("<faqs>");
    parts.push(
      JSON.stringify(
        Array.isArray(extras.faqConcerns)
          ? extras.faqConcerns.slice(0, 5)
          : extras.faqConcerns,
        null,
        2
      )
    );
    parts.push("</faqs>");
  }

  // Facility Descriptions (only include long, or short as fallback)
  if (facility.descriptions) {
    const description = facility.descriptions.long || facility.descriptions.short;
    if (description) {
      parts.push("\nFACILITY DESCRIPTION:");
      parts.push("<description>");
      parts.push(JSON.stringify(description, null, 2));
      parts.push("</description>");
    }
  }

  // Pros & Cons
  if (facility.descriptions?.pros || facility.descriptions?.cons) {
    parts.push("\nPROS & CONS:");
    parts.push("<pros-cons>");
    parts.push(
      JSON.stringify(
        {
          pros: facility.descriptions.pros?.slice(0, 3) || [],
          cons: facility.descriptions.cons?.slice(0, 3) || [],
        },
        null,
        2
      )
    );
    parts.push("</pros-cons>");
  }

  // Individual AI Insights - if provided (from enhanceSingleFacility)
  if (extras?.individualInsights) {
    parts.push("\nAI ANALYSIS FOR THIS FACILITY:");
    parts.push("<individual-insights>");
    parts.push(JSON.stringify({
      qualityScore: extras.individualInsights.qualityScore,
      overallAssessment: extras.individualInsights.overallAssessment,
      strengths: extras.individualInsights.strengths,
      concerns: extras.individualInsights.concerns,
      staffingAnalysis: extras.individualInsights.staffingAnalysis,
      safetyAnalysis: extras.individualInsights.safetyAnalysis,
      valueAssessment: extras.individualInsights.valueAssessment,
      userFit: extras.individualInsights.userFit,
      questionsToAsk: extras.individualInsights.questionsToAsk,
      bottomLine: extras.individualInsights.bottomLine
    }, null, 2));
    parts.push("</individual-insights>");
  }

  // Information Gaps - if provided
  if (extras?.informationGaps) {
    parts.push("\nINFORMATION GAPS:");
    parts.push("<gaps>");
    parts.push(JSON.stringify(extras.informationGaps, null, 2));
    parts.push("</gaps>");
  }

  // Web Research Findings - if provided
  if (extras?.webLearnings && extras.webLearnings.length > 0) {
    parts.push("\nWEB RESEARCH FINDINGS FOR THIS FACILITY:");
    parts.push("<web-insights>");
    parts.push(
      JSON.stringify(
        extras.webLearnings.map((l: any) =>
          typeof l === "string" ? l : l.learning
        ),
        null,
        2
      )
    );
    parts.push("</web-insights>");
  }

  // Market Context - if provided
  if (extras?.areaContext) {
    parts.push("\nMARKET CONTEXT:");
    parts.push("<market-context>");
    parts.push(
      JSON.stringify(
        {
          avgGoogleRating: extras.areaContext.summary?.avg_google_rating,
          avgPriceRange: extras.areaContext.price_ranges,
          totalFacilities: extras.areaContext.summary?.total_facilities,
        },
        null,
        2
      )
    );
    parts.push("</market-context>");
  }

  // User Requirements - if provided
  if (extras?.userPreferences) {
    parts.push("\nUSER REQUIREMENTS:");
    parts.push("<user-preferences>");
    parts.push(JSON.stringify(extras.userPreferences, null, 2));
    parts.push("</user-preferences>");
  }

  return parts.join("\n");
};

/**
 * Format multiple facilities' data as clean JSON with semantic tags
 * Used by generateEnrichmentQuestions for web research context
 */
export const formatFacilityDataAsJSON = (
  enrichedFacilities: any[],
  reviewInsights: any[],
  faqConcerns: any[],
  informationGaps: any[]
): string => {
  return enrichedFacilities
    .map((facility, index) =>
      formatSingleFacilityAsJSON(facility, {
        facilityNumber: index + 1,
        reviewInsights: reviewInsights[index],
        faqConcerns: faqConcerns[index],
        informationGaps: informationGaps[index],
      })
    )
    .join("\n\n");
};
