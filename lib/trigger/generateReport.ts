import { task, metadata } from "@trigger.dev/sdk/v3";
import { generateText, generateObject } from "ai";
import { flashModel, flashLiteModel, getTrackingHeaders } from "./aiModel";
import { extractCompleteFacilityProfile } from "./facilityContextHelpers";
import { formatSingleFacilityAsJSON } from "./dataFormatting";
import { generateCMSComparison } from "./cmsComparison";
import { z } from "zod";

const COMPREHENSIVE_PROMPT = `You are an expert healthcare facility analyst. Generate a professional, readable facility report. Today is ${new Date().toISOString()}.

**CRITICAL REQUIREMENTS:**
1. Create a concise yet comprehensive report (aim for 3-5 pages when printed)
2. Synthesize data intelligently - highlight what matters most for decision-making
3. Use ONLY HTML tags - absolutely NO markdown syntax (no -, *, **, etc.)
4. Focus on actionable insights over raw data dumps

**HTML FORMATTING RULES:**
- Use <strong> for emphasis (NOT asterisks)
- Use <ul> and <li> for lists (NOT dash bullets)
- Use <em> for italics (NOT asterisks)
- Use proper HTML tables with <table>, <thead>, <tbody>, <tr>, <th>, <td>
- Use <p> tags for paragraphs
- Use <h1>, <h2>, <h3> for headings
- Use semantic HTML only - NO CSS, NO <style> tags, NO inline styles (e.g., no style="...")
- All visual styling will be applied by the PDF generation system

**REPORT STRUCTURE:**

<h1>[Use the exact title provided above - DO NOT add any prefixes or modify it]</h1>

<!-- NO Executive Summary heading - start directly with the overview paragraphs -->
<p>2-3 paragraph overview with key findings and primary recommendation</p>

<h2>Quick Comparison Table</h2>
<table>
<thead>
  <tr>
    <th>Facility</th>
    <th>Distance</th>
    <th>Rating</th>
    <th>Monthly Cost</th>
    <th>Best For</th>
    <th>Key Concern</th>
  </tr>
</thead>
<tbody>
  <tr>[One concise row per facility with essential data]</tr>
</tbody>
</table>

<h2>Our Recommendations</h2>
<div class="recommendations">
  <h3>🏆 Best Overall</h3>
  <p>[1-2 sentences with specific reasons]</p>
  
  <h3>💰 Best Value</h3>
  <p>[1-2 sentences with cost-benefit analysis]</p>
  
  <h3>📍 Closest Option</h3>
  <p>[1-2 sentences with distance and key features]</p>
</div>

[IF CMS COMPARISON DATA EXISTS, INSERT HERE UNDER:]
<h2>Quality & Safety Comparison</h2>
[CMS comparison table - semantic HTML only, no styles]

<h2>Facility Profiles</h2>
For each facility, create a CONCISE profile wrapped in a container:
<div class="facility-profile">
  <h3>[Facility Name]</h3>
  <p><strong>Overview:</strong> [2-3 sentence summary]</p>
  <p><strong>Pricing:</strong> [Range and what's included]</p>
  <p><strong>Standout Features:</strong></p>
  <ul>
    <li>[Top 3-5 most distinctive amenities/services]</li>
  </ul>
  <p><strong>What Families Say:</strong> [Synthesize reviews into 2-3 key themes with one representative quote]</p>
  <p><strong>Potential Concerns:</strong> [2-3 bullet points from reviews/FAQs]</p>
  <p><strong>Best For:</strong> [1 sentence describing ideal resident]</p>
</div>
<!-- Repeat above structure for each facility -->

<h2>Key Decision Factors</h2>
<ul>
  <li><strong>Quality Indicators:</strong> [Key metrics and ratings]</li>
  <li><strong>Cost Analysis:</strong> [How prices compare to market]</li>
  <li><strong>Red Flags:</strong> [Any serious concerns to investigate]</li>
  <li><strong>Differentiators:</strong> [What makes each facility unique]</li>
</ul>

<h2>Questions for Your Visit</h2>
<div class="questions-grid">
  <!-- IMPORTANT: Use this EXACT structure for EVERY question -->
  <div class="question-item">
    <div class="question-header">
      <div class="question-number">1</div>
      <div class="question-content">
        <div class="question-text">[Specific, actionable question to ask during visit]</div>
        <div class="question-context">[Brief context: why this matters for your decision]</div>
      </div>
    </div>
  </div>
  <!-- Repeat the EXACT same div structure for questions 2-7, only changing the number and content -->
  <!-- CRITICAL: Every question MUST have question-item > question-header > (question-number + question-content) structure -->
</div>

<h2>Your Next Steps</h2>
<div class="action-steps">
  <div class="step">
    <div class="step-header">
      <span class="step-number">1.</span>
      <span class="step-title">[Clear action title]</span>
    </div>
    <div class="step-description">
      [Concise description of what to do and why it's important]
    </div>
  </div>
  <!-- Repeat for 3-4 concrete action items -->
</div>

**CONTENT GUIDELINES:**
- Summarize reviews into themes, don't quote all of them
- List only the most relevant 5-10 amenities/services
- Extract key insights from FAQs, don't reproduce them verbatim
- Focus on differentiators vs market averages
- Prioritize information relevant to user's stated priorities
- Keep language clear, compassionate, and jargon-free
- Make every sentence count - no filler
- CRITICAL: For "Questions for Your Visit" section, maintain EXACT HTML structure for ALL questions
- Each question MUST follow: question-item > question-header > (question-number + question-content)

**REPORT GENERATION INSTRUCTIONS:**
1. Use the condensed facility data provided to create a readable, professional report
2. Synthesize information intelligently - don't copy data verbatim
3. Follow the HTML-only structure specified above
4. Focus on what matters most for the user's specific needs and priorities
5. Keep the entire report to 3-5 pages when printed
6. Make actionable recommendations based on the data provided
7. If CMS comparison table is provided, include it after "Our Recommendations" section under "Quality & Safety Comparison" heading`;

// Helper function to generate facility-specific prompts
const generateFacilityPrompt = (
  topic: string,
  researchData: any,
  reportTitle: string,
  specializedReports?: {
    cmsComparisonTable?: string;
    // Future: Additional specialized reports can be added here
    // costBreakdownTable?: string;
    // amenitiesComparisonMatrix?: any;
  }
) => {
  console.log(
    `🏥 [DEBUG] Generating report for ${
      researchData.facilityData?.length || 0
    } facilities`
  );

  // Use the shared formatter for each facility
  const facilitiesFormatted =
    researchData.facilityData
      ?.map((facility: any, index: number) => {
        const facilityProfile =
          facility.enrichedProfile || extractCompleteFacilityProfile(facility);

        return formatSingleFacilityAsJSON(facilityProfile, {
          facilityNumber: index + 1,
          individualInsights: facility.insights,
          cmsComparisonTable: specializedReports?.cmsComparisonTable,
          // Pass through any other relevant extras if needed
        });
      })
      .join("\n") || "No facility data available";

  return `Generate a professional healthcare facility report on "${topic}".

**IMPORTANT: Use this exact title for the report:** "${reportTitle}"

**FACILITY DATA SUMMARY:**
${facilitiesFormatted}

**MARKET CONTEXT:**
<market-context>
${JSON.stringify(researchData.areaContext || {}, null, 2)}
</market-context>

${
  researchData.aggregateInsights
    ? `**AGGREGATE INSIGHTS FROM PARALLEL ANALYSIS:**
<aggregate-insights>
${JSON.stringify(researchData.aggregateInsights, null, 2)}
</aggregate-insights>
`
    : ""
}

${
  researchData.learnings && researchData.learnings.length > 0
    ? `**WEB RESEARCH INSIGHTS:**
<web-insights>
${JSON.stringify(
  {
    totalLearnings: researchData.learnings.length,
    totalSources: researchData.searchResults?.length || 0,
    insights: researchData.learnings.slice(0, 8).map((learning: any) => ({
      learning: learning.learning,
      followUpQuestions: learning.followUpQuestions,
    })),
  },
  null,
  2
)}
</web-insights>
`
    : ""
}

**USER REQUIREMENTS:**
<user-requirements>
${JSON.stringify(
  {
    budget: researchData.userPreferences?.budget,
    careType: researchData.userPreferences?.careType,
    priorities: researchData.userPreferences?.priorities,
    location: {
      value: researchData.location?.value,
      state: researchData.location?.state,
    },
  },
  null,
  2
)}
</user-requirements>

**COMPARISON MATRIX:**
<comparison-matrix>
${JSON.stringify(researchData.comparisonMatrix || {}, null, 2)}
</comparison-matrix>

${
  specializedReports?.cmsComparisonTable
    ? `**CMS QUALITY COMPARISON TABLE:**
<cms-comparison-table>
${specializedReports.cmsComparisonTable}
</cms-comparison-table>
`
    : ""
}`;
};

// Task to generate dynamic report titles with full traceability
export const generateReportTitle = task({
  id: "generate-report-title",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 5000,
  },
  run: async (payload: {
    topic: string;
    researchData?: any;
    sessionId?: string;
  }) => {
    const { topic, researchData, sessionId } = payload;

    // Update parent metadata if we're a child task
    if (metadata.parent) {
      metadata.parent.set("status", {
        progress: 38,
        label: "Step 2/3: Generating report title...",
        details: "Creating context-aware title"
      });
    }

    // Generate tracking headers for session correlation
    const titleSessionId = sessionId || 
      `title-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 11)}`;
    
    const trackingHeaders = getTrackingHeaders(
      titleSessionId,
      "/report/title",
      undefined,
      "title-generation",
      "flash-lite"
    );

    // Build context for title generation
    const context: any = {
      topic,
      hasFacilities: researchData?.facilityData?.length > 0,
      facilityCount: researchData?.facilityData?.length || 0,
      facilityNames: researchData?.facilityData?.map((f: any) => 
        f.basic_info?.name || f.name || "Unknown"
      ).slice(0, 3), // Include up to 3 facility names for context
      location: researchData?.location ? {
        city: researchData.location.value,
        state: researchData.location.state,
        type: researchData.location.type
      } : null,
      careType: researchData?.userPreferences?.careType,
    };

    try {
      const { object } = await generateObject({
        model: flashLiteModel,  // Changed to flashLiteModel for faster, cheaper title generation
        headers: trackingHeaders,
        prompt: `Generate a concise, specific title for a senior care facility research report.

Context:
${JSON.stringify(context, null, 2)}

The title should:
- Be specific to the facilities or location mentioned if available
- Be under 12 words total
- Sound professional yet approachable
- For single facility: Include facility name and location
- For multiple facilities: Mention count and location
- For general research: Focus on the care type and location

Examples:
- "Atria Kew Gardens: Your Complete Care Guide"
- "Comparing 5 Memory Care Facilities in Brooklyn"
- "Top Assisted Living Options in Queens, NY"
- "Finding Quality Senior Care in ZIP 10001"`,
        schema: z.object({
          title: z.string().describe("A concise, specific title for the report"),
          reasoning: z.string().optional().describe("Brief reasoning for the chosen title"),
        }),
      });

      console.log(`✅ Generated title: "${object.title}"${object.reasoning ? ` (${object.reasoning})` : ''}`);
      
      // Update parent metadata with success
      if (metadata.parent) {
        metadata.parent.set("status", {
          progress: 39,
          label: "Step 2/3: Title ready, preparing report...",
          details: `Title: ${object.title}`
        });
      }
      
      return { title: object.title };
    } catch (error) {
      console.error("Error generating title:", error);
      
      // Update parent metadata about fallback
      if (metadata.parent) {
        metadata.parent.set("status", {
          progress: 39,
          label: "Step 2/3: Using fallback title, preparing report...",
          details: "Title generation failed, using default"
        });
      }
      
      // Simple fallback title
      const fallbackTitle = researchData?.facilityData?.length === 1
        ? `${researchData.facilityData[0].basic_info?.name || topic}: Analysis`
        : `${topic}: Facility Research Report`;
      
      return { title: fallbackTitle };
    }
  },
});

export const generateReport = task({
  id: "generate-report",
  run: async (payload: {
    topic: string;
    researchData?: any;
  }) => {
    const { topic, researchData } = payload;

    // Update metadata with progress - Step 2 starts at 35%
    metadata.parent.set("status", {
      progress: 37,
      label: "Step 2/3: Starting comprehensive report generation...",
    });

    // Generate dynamic title using the task
    const titleResult = await generateReportTitle.triggerAndWait({
      topic,
      researchData,
      sessionId: `title-${Date.now()}`,
    });

    const reportTitle = titleResult.ok 
      ? titleResult.output.title 
      : `${topic}: Facility Analysis Report`;

    // Progress update before AI processing
    metadata.parent.set("status", {
      progress: 40,
      label: "Step 2/3: AI analyzing research data...",
      details: "Processing facility comparisons and insights",
    });

    // Generate specialized reports as needed
    const specializedReports: { cmsComparisonTable?: string } = {};

    // Generate CMS comparison table if we have multiple facilities with CMS data
    if (researchData?.facilityData && researchData.facilityData.length > 1) {
      // Check if we have facilities with CMS data
      const facilitiesWithCMS = researchData.facilityData.filter(
        (f: any) => f.cms_data?.overview?.ratings?.overall
      );

      if (facilitiesWithCMS.length >= 2) {
        // Use the new CMS comparison task for better reliability and modularity
        const cmsResult = await generateCMSComparison.triggerAndWait({
          facilities: facilitiesWithCMS,
          sessionId: `cms-${Date.now()}`, // Optional session ID for tracking
        });

        if (cmsResult.ok && cmsResult.output?.comparisonTable) {
          specializedReports.cmsComparisonTable =
            cmsResult.output.comparisonTable;
        } else {
          console.warn("CMS comparison generation failed or returned no data");
        }
      }
    }

    // Future: Add more specialized report generation here
    // if (shouldGenerateCostAnalysis) {
    //   const costResult = await generateCostAnalysis.triggerAndWait(...);
    //   if (costResult.ok) specializedReports.costBreakdownTable = costResult.output;
    // }

    // Generate session ID for tracking this report generation
    const sessionId = `report-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 11)}`;
    const trackingHeaders = getTrackingHeaders(
      sessionId,
      "/report/generate",
      undefined, // reportId will be added in orchestrator if available
      "report-generation",
      "flash"
    );

    // Simple progress indication during long AI generation
    let progressTimer: NodeJS.Timeout | undefined;
    if (metadata.parent) {
      let currentProgress = 40;
      progressTimer = setInterval(() => {
        currentProgress = Math.min(currentProgress + 5, 80);
        metadata.parent.set("status", {
          progress: currentProgress,
          label: "Step 2/3: AI generating comprehensive report...",
          details: "Creating personalized facility analysis"
        });
      }, 7000); // Update every 7 seconds
    }

    const { text } = await generateText({
      model: flashModel,
      headers: trackingHeaders,
      prompt: generateFacilityPrompt(
        topic,
        researchData,
        reportTitle,
        specializedReports
      ),
      system: COMPREHENSIVE_PROMPT,
    });

    // Clear the progress timer
    if (progressTimer) {
      clearInterval(progressTimer);
    }

    // Final completion for Step 2
    metadata.parent.set("status", {
      progress: 85,
      label: "Step 2/3: Comprehensive report complete!",
      details: "Full report with executive summary and recommendations ready",
    });

    return {
      report: text,
      topic,
      generatedAt: new Date().toISOString(),
    };
  },
});
