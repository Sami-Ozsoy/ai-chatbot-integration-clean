import { task, metadata } from "@trigger.dev/sdk/v3";
import { generateText } from "ai";
import { flashLiteModel, getTrackingHeaders } from "./aiModel";

/**
 * Generate a CMS Medicare quality comparison table for multiple facilities
 * This is extracted from generateReport.ts for modularity and reusability
 */
export const generateCMSComparison = task({
  id: "generate-cms-comparison",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
  },
  run: async (payload: { facilities: any[]; sessionId?: string }) => {
    const { facilities, sessionId } = payload;

    // Filter for facilities with CMS data
    const facilitiesWithCMS = facilities.filter(
      (f: any) => f.cms_data?.overview?.ratings?.overall
    );

    if (facilitiesWithCMS.length < 2) {
      console.log("Not enough facilities with CMS data for comparison");
      return { comparisonTable: null };
    }

    // Update progress if we're part of a parent task
    if (metadata.parent) {
      metadata.parent.set("status", {
        progress: 45,
        label: "Step 2/3: Generating CMS quality comparison table...",
        details: "Analyzing Medicare ratings and safety measures",
      });
    }

    // Generate session ID for tracking
    const comparisonSessionId =
      sessionId ||
      `cms-comparison-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 11)}`;

    const comparisonHeaders = getTrackingHeaders(
      comparisonSessionId,
      "/report/cms-comparison",
      undefined,
      "cms-comparison-generation",
      "flash-lite"
    );

    try {
      // Format facility data with clear delimiters
      const formattedData = facilitiesWithCMS
        .map(
          (f: any) =>
            `========== ${f.basic_info?.name || f.name} ==========
${JSON.stringify(
  {
    name: f.basic_info?.name || f.name,
    cmsData: f.cms_data,
  },
  null,
  2
)}`
        )
        .join("\n\n");

      const { text: comparisonText } = await generateText({
        model: flashLiteModel,
        headers: comparisonHeaders,
        prompt: `Create a comprehensive CMS Medicare quality comparison for these facilities:

FACILITY DATA:
${formattedData}`,
        system: `You are a healthcare data analyst creating clear comparison tables.

FORMATTING RULES:
- Use semantic HTML elements ONLY (<table>, <thead>, <tbody>, <tr>, <th>, <td>, <h3>, <p>)
- NO styles, colors, or CSS - the report generator handles visual formatting
- Round percentages to nearest integer (55.6% → 56%)
- Round decimals to 1 decimal place (0.702 → 0.7)
- For null/missing values, show "Not reported" or "N/A"
- Use ⭐ symbols for star ratings
- Use indicators: ⚠️ for concerning values, ❌ for critical thresholds

CREATE THESE SECTIONS:
1. Executive Summary - One paragraph highlighting key differences and notable findings
2. CMS Star Ratings Overview table
3. Critical Safety Measures table (note: lower percentages are better)
4. Staffing Metrics table (flag if RN hours <0.5 or turnover >50%)
5. Recent Inspection Results table (flag if >10 deficiencies)
6. Complaints & Penalties table

Add brief interpretation paragraph after each table focusing on actionable insights.
If there's a significant quality gap (3+ star difference), note this prominently.`,
      });

      // Update progress if we're part of a parent task
      if (metadata.parent) {
        metadata.parent.set("status", {
          progress: 50,
          label: "Step 2/3: CMS comparison complete, generating main report...",
        });
      }

      return { comparisonTable: comparisonText };
    } catch (error) {
      console.error("Error generating CMS comparison:", error);
      // Return null on error, allowing the report to continue without the comparison
      return { comparisonTable: null };
    }
  },
});
