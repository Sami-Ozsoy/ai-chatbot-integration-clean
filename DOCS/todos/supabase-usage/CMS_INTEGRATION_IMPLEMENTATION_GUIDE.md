# CMS Quality Integration Implementation Guide for Skilled Nursing Facilities

## Executive Summary

This guide provides complete instructions for implementing CMS (Centers for Medicare & Medicaid Services) quality metrics integration into the healthcare facility search system. CMS data is available for 8,749 skilled nursing facilities (16.4% of our database) and provides critical quality metrics including 5-star ratings, staffing levels, and compliance records.

**Prerequisites**: The hybrid healthcare facility search system must be implemented first (see HEALTHCARE_FACILITY_SEARCH_IMPLEMENTATION.md).

**Estimated Implementation Time**: 4-6 hours

**Priority**: High - adds significant value for families evaluating skilled nursing facilities

---

## Table of Contents

1. [Understanding CMS Data Structure](#understanding-cms-data-structure)
2. [Implementation Architecture](#implementation-architecture)
3. [Step-by-Step Implementation](#step-by-step-implementation)
4. [Testing Strategy](#testing-strategy)
5. [Integration Points](#integration-points)
6. [Visual Templates](#visual-templates)
7. [Common Pitfalls](#common-pitfalls)

---

## Understanding CMS Data Structure

### CMS Data Available in Database

The `enriched.facilities` table contains CMS data in the `cms` JSONB column for skilled nursing facilities:

```json
{
  "cms_ccn": "055009",  // CMS Certification Number
  "overall_rating": 4,   // 1-5 stars overall
  "health_inspection_rating": 3,  // 1-5 stars for inspections
  "staffing_rating": 5,   // 1-5 stars for staffing levels
  "quality_rating": 4,    // 1-5 stars for quality measures
  "rn_staffing_rating": 5,  // 1-5 stars for RN staffing
  "total_nurse_staffing_rating": 4,  // 1-5 stars total nursing
  "physical_therapy_staffing_rating": 3,  // 1-5 stars PT staffing
  
  // Staffing hours per resident per day
  "reported_rn_hours": 0.89,
  "reported_lpn_hours": 0.75,
  "reported_aide_hours": 2.34,
  "reported_total_nurse_hours": 3.98,
  
  // Compliance metrics
  "total_weighted_health_survey_score": 45.2,
  "number_of_facility_reported_incidents": 2,
  "number_of_substantiated_complaints": 1,
  "number_of_fines": 0,
  "total_amount_of_fines": 0,
  "number_of_payment_denials": 0,
  "total_number_of_penalties": 0,
  
  // Quality measures
  "percentage_of_residents_with_pressure_ulcers": 5.2,
  "percentage_of_residents_who_received_antipsychotic_medication": 12.3,
  "percentage_of_residents_with_urinary_tract_infections": 2.1,
  "percentage_of_residents_who_fall": 8.5,
  
  // Percentile rankings
  "overall_rating_percentile_in_state": 75,
  "health_inspection_percentile_in_state": 60,
  "staffing_percentile_in_state": 90,
  "quality_percentile_in_state": 70
}
```

### Key CMS Tables Available

```sql
-- Check CMS schema tables
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'cms' 
ORDER BY table_name;

-- Key tables:
-- cms.providers - Main provider information
-- cms.ratings - Star ratings and scores
-- cms.staffing - Detailed staffing metrics
-- cms.quality_measures - Quality measure scores
-- cms.penalties - Fines and penalties
-- cms.measure_codes - Definitions of quality measures
```

---

## Implementation Architecture

### Data Flow

```mermaid
graph TD
    A[Facility Search] --> B{Has CMS Data?}
    B -->|Yes| C[Trigger CMS Analysis]
    B -->|No| D[Skip CMS Analysis]
    C --> E[Fetch CMS Details]
    E --> F[Calculate Rankings]
    F --> G[Generate Quality Insights]
    G --> H[Create Visual Components]
    H --> I[Integrate into Report]
```

### File Structure

```
lib/
├── trigger/
│   ├── cmsAnalysis.ts          # New: Main CMS analysis task
│   ├── deepResearch.ts         # Modified: Orchestrate CMS analysis
│   └── generateReport.ts       # Modified: Include CMS visualizations
├── services/
│   └── cmsDataService.ts       # New: CMS data utilities
├── types/
│   └── cms.types.ts            # New: CMS TypeScript definitions
└── components/
    └── cmsQualityDashboard.tsx # New: React component for visualizations
```

---

## Step-by-Step Implementation

### Step 1: Create TypeScript Types

**File**: `lib/types/cms.types.ts`

```typescript
// CMS Rating Types
export interface CMSRatings {
  overall_rating: number;
  health_inspection_rating: number;
  staffing_rating: number;
  quality_rating: number;
  rn_staffing_rating: number;
  total_nurse_staffing_rating: number;
  physical_therapy_staffing_rating: number;
}

// CMS Staffing Metrics
export interface CMSStaffing {
  reported_rn_hours: number;
  reported_lpn_hours: number;
  reported_aide_hours: number;
  reported_total_nurse_hours: number;
  case_mix_rn_hours?: number;
  case_mix_lpn_hours?: number;
  case_mix_aide_hours?: number;
  case_mix_total_nurse_hours?: number;
}

// CMS Compliance Data
export interface CMSCompliance {
  total_weighted_health_survey_score: number;
  number_of_facility_reported_incidents: number;
  number_of_substantiated_complaints: number;
  number_of_fines: number;
  total_amount_of_fines: number;
  number_of_payment_denials: number;
  total_number_of_penalties: number;
}

// CMS Quality Measures
export interface CMSQualityMeasures {
  percentage_of_residents_with_pressure_ulcers?: number;
  percentage_of_residents_who_received_antipsychotic_medication?: number;
  percentage_of_residents_with_urinary_tract_infections?: number;
  percentage_of_residents_who_fall?: number;
  percentage_of_residents_experiencing_moderate_to_severe_pain?: number;
  percentage_of_residents_with_depressive_symptoms?: number;
}

// CMS Percentile Rankings
export interface CMSPercentiles {
  overall_rating_percentile_in_state: number;
  overall_rating_percentile_nationally?: number;
  health_inspection_percentile_in_state: number;
  staffing_percentile_in_state: number;
  quality_percentile_in_state: number;
}

// Complete CMS Data Structure
export interface CMSData {
  cms_ccn: string;
  ratings: CMSRatings;
  staffing: CMSStaffing;
  compliance: CMSCompliance;
  quality_measures: CMSQualityMeasures;
  percentiles: CMSPercentiles;
  last_updated: string;
  ownership_type?: string;
  provider_type?: string;
  number_of_certified_beds?: number;
  average_resident_census?: number;
}

// CMS Analysis Result
export interface CMSAnalysisResult {
  facility_slug: string;
  facility_name: string;
  has_cms_data: boolean;
  cms_data?: CMSData;
  quality_insights: string[];
  safety_concerns: string[];
  staffing_analysis: string;
  comparison_to_state_average: {
    overall: 'above' | 'average' | 'below';
    percentile: number;
  };
  comparison_to_national_average?: {
    overall: 'above' | 'average' | 'below';
    percentile: number;
  };
  recommendations: string[];
}
```

### Step 2: Create CMS Data Service

**File**: `lib/services/cmsDataService.ts`

```typescript
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/lib/types/database.types';
import { CMSData, CMSAnalysisResult } from '@/lib/types/cms.types';

const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export class CMSDataService {
  /**
   * Fetch CMS data for a facility
   */
  static async fetchCMSData(facilitySlug: string): Promise<CMSData | null> {
    try {
      const { data, error } = await supabase
        .from('enriched.facilities')
        .select('cms')
        .eq('slug', facilitySlug)
        .single();
      
      if (error || !data?.cms) {
        console.log(`No CMS data for facility: ${facilitySlug}`);
        return null;
      }
      
      return this.transformCMSData(data.cms);
    } catch (error) {
      console.error('Error fetching CMS data:', error);
      return null;
    }
  }
  
  /**
   * Transform raw CMS JSON to typed structure
   */
  private static transformCMSData(cmsJson: any): CMSData {
    return {
      cms_ccn: cmsJson.cms_ccn,
      ratings: {
        overall_rating: cmsJson.overall_rating || 0,
        health_inspection_rating: cmsJson.health_inspection_rating || 0,
        staffing_rating: cmsJson.staffing_rating || 0,
        quality_rating: cmsJson.quality_rating || 0,
        rn_staffing_rating: cmsJson.rn_staffing_rating || 0,
        total_nurse_staffing_rating: cmsJson.total_nurse_staffing_rating || 0,
        physical_therapy_staffing_rating: cmsJson.physical_therapy_staffing_rating || 0
      },
      staffing: {
        reported_rn_hours: cmsJson.reported_rn_hours || 0,
        reported_lpn_hours: cmsJson.reported_lpn_hours || 0,
        reported_aide_hours: cmsJson.reported_aide_hours || 0,
        reported_total_nurse_hours: cmsJson.reported_total_nurse_hours || 0,
        case_mix_rn_hours: cmsJson.case_mix_rn_hours,
        case_mix_lpn_hours: cmsJson.case_mix_lpn_hours,
        case_mix_aide_hours: cmsJson.case_mix_aide_hours,
        case_mix_total_nurse_hours: cmsJson.case_mix_total_nurse_hours
      },
      compliance: {
        total_weighted_health_survey_score: cmsJson.total_weighted_health_survey_score || 0,
        number_of_facility_reported_incidents: cmsJson.number_of_facility_reported_incidents || 0,
        number_of_substantiated_complaints: cmsJson.number_of_substantiated_complaints || 0,
        number_of_fines: cmsJson.number_of_fines || 0,
        total_amount_of_fines: cmsJson.total_amount_of_fines || 0,
        number_of_payment_denials: cmsJson.number_of_payment_denials || 0,
        total_number_of_penalties: cmsJson.total_number_of_penalties || 0
      },
      quality_measures: {
        percentage_of_residents_with_pressure_ulcers: cmsJson.percentage_of_residents_with_pressure_ulcers,
        percentage_of_residents_who_received_antipsychotic_medication: cmsJson.percentage_of_residents_who_received_antipsychotic_medication,
        percentage_of_residents_with_urinary_tract_infections: cmsJson.percentage_of_residents_with_urinary_tract_infections,
        percentage_of_residents_who_fall: cmsJson.percentage_of_residents_who_fall,
        percentage_of_residents_experiencing_moderate_to_severe_pain: cmsJson.percentage_of_residents_experiencing_moderate_to_severe_pain,
        percentage_of_residents_with_depressive_symptoms: cmsJson.percentage_of_residents_with_depressive_symptoms
      },
      percentiles: {
        overall_rating_percentile_in_state: cmsJson.overall_rating_percentile_in_state || 50,
        overall_rating_percentile_nationally: cmsJson.overall_rating_percentile_nationally,
        health_inspection_percentile_in_state: cmsJson.health_inspection_percentile_in_state || 50,
        staffing_percentile_in_state: cmsJson.staffing_percentile_in_state || 50,
        quality_percentile_in_state: cmsJson.quality_percentile_in_state || 50
      },
      last_updated: cmsJson.last_updated || new Date().toISOString(),
      ownership_type: cmsJson.ownership_type,
      provider_type: cmsJson.provider_type,
      number_of_certified_beds: cmsJson.number_of_certified_beds,
      average_resident_census: cmsJson.average_resident_census
    };
  }
  
  /**
   * Analyze CMS data and generate insights
   */
  static analyzeCMSData(cmsData: CMSData, facilityName: string): CMSAnalysisResult['quality_insights'] {
    const insights: string[] = [];
    
    // Overall rating analysis
    if (cmsData.ratings.overall_rating >= 4) {
      insights.push(`${facilityName} has an excellent CMS rating of ${cmsData.ratings.overall_rating} stars`);
    } else if (cmsData.ratings.overall_rating <= 2) {
      insights.push(`⚠️ ${facilityName} has a below-average CMS rating of ${cmsData.ratings.overall_rating} stars`);
    }
    
    // Staffing analysis
    if (cmsData.ratings.staffing_rating >= 4) {
      insights.push(`Strong staffing levels with ${cmsData.staffing.reported_total_nurse_hours.toFixed(1)} nursing hours per resident per day`);
    } else if (cmsData.ratings.staffing_rating <= 2) {
      insights.push(`⚠️ Staffing levels may be concerning with only ${cmsData.staffing.reported_total_nurse_hours.toFixed(1)} nursing hours per resident per day`);
    }
    
    // RN staffing specifically (critical for quality care)
    if (cmsData.staffing.reported_rn_hours < 0.5) {
      insights.push(`⚠️ Low RN staffing at ${cmsData.staffing.reported_rn_hours.toFixed(2)} hours per resident per day (national average is 0.75)`);
    } else if (cmsData.staffing.reported_rn_hours > 1.0) {
      insights.push(`Excellent RN coverage at ${cmsData.staffing.reported_rn_hours.toFixed(2)} hours per resident per day`);
    }
    
    // Quality measures analysis
    if (cmsData.quality_measures.percentage_of_residents_who_received_antipsychotic_medication) {
      const antipsychotic = cmsData.quality_measures.percentage_of_residents_who_received_antipsychotic_medication;
      if (antipsychotic > 20) {
        insights.push(`⚠️ High antipsychotic medication use (${antipsychotic.toFixed(1)}% of residents)`);
      } else if (antipsychotic < 10) {
        insights.push(`Low antipsychotic medication use (${antipsychotic.toFixed(1)}% of residents) indicates person-centered care`);
      }
    }
    
    // Compliance analysis
    if (cmsData.compliance.number_of_fines > 0) {
      insights.push(`⚠️ Facility has received ${cmsData.compliance.number_of_fines} fine(s) totaling $${cmsData.compliance.total_amount_of_fines.toLocaleString()}`);
    }
    
    if (cmsData.compliance.number_of_substantiated_complaints > 2) {
      insights.push(`⚠️ ${cmsData.compliance.number_of_substantiated_complaints} substantiated complaints in recent period`);
    }
    
    // Percentile rankings
    if (cmsData.percentiles.overall_rating_percentile_in_state >= 75) {
      insights.push(`Top 25% of facilities in the state (${cmsData.percentiles.overall_rating_percentile_in_state}th percentile)`);
    } else if (cmsData.percentiles.overall_rating_percentile_in_state <= 25) {
      insights.push(`⚠️ Bottom 25% of facilities in the state (${cmsData.percentiles.overall_rating_percentile_in_state}th percentile)`);
    }
    
    return insights;
  }
  
  /**
   * Generate safety concerns based on CMS data
   */
  static identifySafetyConcerns(cmsData: CMSData): string[] {
    const concerns: string[] = [];
    
    if (cmsData.ratings.health_inspection_rating <= 2) {
      concerns.push('Below-average health inspection rating');
    }
    
    if (cmsData.compliance.total_weighted_health_survey_score > 100) {
      concerns.push('High weighted health survey score indicates multiple deficiencies');
    }
    
    if (cmsData.quality_measures.percentage_of_residents_with_pressure_ulcers && 
        cmsData.quality_measures.percentage_of_residents_with_pressure_ulcers > 10) {
      concerns.push('High rate of pressure ulcers');
    }
    
    if (cmsData.quality_measures.percentage_of_residents_who_fall &&
        cmsData.quality_measures.percentage_of_residents_who_fall > 15) {
      concerns.push('High fall rate among residents');
    }
    
    if (cmsData.staffing.reported_rn_hours < 0.4) {
      concerns.push('Very low RN staffing levels');
    }
    
    return concerns;
  }
  
  /**
   * Compare multiple facilities' CMS data
   */
  static async compareCMSData(facilitySlugs: string[]): Promise<any> {
    const cmsDataArray = await Promise.all(
      facilitySlugs.map(slug => this.fetchCMSData(slug))
    );
    
    // Filter out facilities without CMS data
    const validCMSData = cmsDataArray.filter(data => data !== null) as CMSData[];
    
    if (validCMSData.length === 0) {
      return null;
    }
    
    return {
      comparison_matrix: {
        overall_ratings: validCMSData.map(d => d.ratings.overall_rating),
        staffing_hours: validCMSData.map(d => d.staffing.reported_total_nurse_hours),
        rn_hours: validCMSData.map(d => d.staffing.reported_rn_hours),
        health_inspection_ratings: validCMSData.map(d => d.ratings.health_inspection_rating),
        quality_ratings: validCMSData.map(d => d.ratings.quality_rating),
        fines: validCMSData.map(d => d.compliance.total_amount_of_fines),
        complaints: validCMSData.map(d => d.compliance.number_of_substantiated_complaints)
      },
      best_overall: Math.max(...validCMSData.map(d => d.ratings.overall_rating)),
      best_staffing: Math.max(...validCMSData.map(d => d.ratings.staffing_rating)),
      highest_rn_hours: Math.max(...validCMSData.map(d => d.staffing.reported_rn_hours)),
      fewest_penalties: Math.min(...validCMSData.map(d => d.compliance.total_number_of_penalties))
    };
  }
}
```

### Step 3: Create CMS Analysis Task

**File**: `lib/trigger/cmsAnalysis.ts`

```typescript
import { task, metadata } from "@trigger.dev/sdk/v3";
import { CMSDataService } from "@/lib/services/cmsDataService";
import { CMSAnalysisResult } from "@/lib/types/cms.types";

export const cmsAnalysis = task({
  id: "cms-analysis",
  run: async (payload: {
    facilities: Array<{
      slug: string;
      name: string;
      facility_type: string;
      has_cms_data: boolean;
    }>;
  }) => {
    console.log(`🏥 Starting CMS analysis for ${payload.facilities.length} facilities`);
    
    // Filter for skilled nursing facilities with CMS data
    const skilledNursingFacilities = payload.facilities.filter(
      f => f.facility_type === 'skilled_nursing' || f.has_cms_data
    );
    
    if (skilledNursingFacilities.length === 0) {
      console.log('No skilled nursing facilities found, skipping CMS analysis');
      return {
        analysis_performed: false,
        message: 'No skilled nursing facilities to analyze'
      };
    }
    
    // Update progress
    metadata.parent.set("status", {
      progress: 25,
      label: `Analyzing CMS quality data for ${skilledNursingFacilities.length} facilities...`
    });
    
    const analysisResults: CMSAnalysisResult[] = [];
    
    // Analyze each facility
    for (const facility of skilledNursingFacilities) {
      try {
        const cmsData = await CMSDataService.fetchCMSData(facility.slug);
        
        if (cmsData) {
          const insights = CMSDataService.analyzeCMSData(cmsData, facility.name);
          const concerns = CMSDataService.identifySafetyConcerns(cmsData);
          
          analysisResults.push({
            facility_slug: facility.slug,
            facility_name: facility.name,
            has_cms_data: true,
            cms_data: cmsData,
            quality_insights: insights,
            safety_concerns: concerns,
            staffing_analysis: generateStaffingAnalysis(cmsData),
            comparison_to_state_average: {
              overall: cmsData.percentiles.overall_rating_percentile_in_state >= 50 ? 'above' : 'below',
              percentile: cmsData.percentiles.overall_rating_percentile_in_state
            },
            recommendations: generateRecommendations(cmsData, concerns)
          });
        } else {
          analysisResults.push({
            facility_slug: facility.slug,
            facility_name: facility.name,
            has_cms_data: false,
            quality_insights: [`No CMS data available for ${facility.name}`],
            safety_concerns: [],
            staffing_analysis: 'CMS data not available',
            comparison_to_state_average: {
              overall: 'average',
              percentile: 50
            },
            recommendations: ['Request recent state inspection reports directly from facility']
          });
        }
      } catch (error) {
        console.error(`Error analyzing CMS data for ${facility.name}:`, error);
      }
    }
    
    // If multiple facilities, generate comparison
    let comparison = null;
    if (analysisResults.length > 1) {
      const slugs = analysisResults.map(r => r.facility_slug);
      comparison = await CMSDataService.compareCMSData(slugs);
    }
    
    // Update progress
    metadata.parent.set("status", {
      progress: 35,
      label: `CMS analysis complete for ${analysisResults.length} facilities`
    });
    
    return {
      analysis_performed: true,
      facilities_analyzed: analysisResults.length,
      results: analysisResults,
      comparison: comparison,
      summary: generateCMSSummary(analysisResults)
    };
  }
});

// Helper function: Generate staffing analysis narrative
function generateStaffingAnalysis(cmsData: any): string {
  const totalHours = cmsData.staffing.reported_total_nurse_hours;
  const rnHours = cmsData.staffing.reported_rn_hours;
  const rating = cmsData.ratings.staffing_rating;
  
  let analysis = `Staffing Rating: ${rating}/5 stars. `;
  
  if (totalHours >= 4.0) {
    analysis += `Strong total nursing coverage at ${totalHours.toFixed(1)} hours per resident per day. `;
  } else if (totalHours < 3.5) {
    analysis += `Below-average nursing coverage at ${totalHours.toFixed(1)} hours per resident per day. `;
  } else {
    analysis += `Average nursing coverage at ${totalHours.toFixed(1)} hours per resident per day. `;
  }
  
  if (rnHours >= 0.75) {
    analysis += `Good RN presence with ${rnHours.toFixed(2)} hours per resident per day.`;
  } else {
    analysis += `Limited RN presence with ${rnHours.toFixed(2)} hours per resident per day.`;
  }
  
  return analysis;
}

// Helper function: Generate recommendations based on CMS data
function generateRecommendations(cmsData: any, concerns: string[]): string[] {
  const recommendations: string[] = [];
  
  // Based on overall rating
  if (cmsData.ratings.overall_rating >= 4) {
    recommendations.push('This facility has strong CMS ratings - verify during tour that quality matches ratings');
  } else if (cmsData.ratings.overall_rating <= 2) {
    recommendations.push('Ask facility about improvement plans for low CMS ratings');
    recommendations.push('Request copies of recent state inspection reports');
  }
  
  // Based on staffing
  if (cmsData.staffing.reported_rn_hours < 0.5) {
    recommendations.push('Inquire about RN availability during different shifts');
    recommendations.push('Ask about staff turnover rates');
  }
  
  // Based on concerns
  if (concerns.length > 2) {
    recommendations.push('Consider touring multiple times at different hours');
    recommendations.push('Speak with current residents and families about their experiences');
  }
  
  // Always recommend
  recommendations.push('Verify Medicare/Medicaid acceptance if needed');
  recommendations.push('Review the facility\'s most recent state survey results');
  
  return recommendations;
}

// Helper function: Generate summary of CMS analysis
function generateCMSSummary(results: CMSAnalysisResult[]): any {
  const withCMS = results.filter(r => r.has_cms_data);
  
  if (withCMS.length === 0) {
    return {
      has_cms_facilities: false,
      message: 'No facilities with CMS data to analyze'
    };
  }
  
  const avgOverallRating = withCMS.reduce((sum, r) => 
    sum + (r.cms_data?.ratings.overall_rating || 0), 0) / withCMS.length;
  
  const highestRated = withCMS.reduce((best, current) => 
    (current.cms_data?.ratings.overall_rating || 0) > (best.cms_data?.ratings.overall_rating || 0) ? current : best
  );
  
  const totalConcerns = withCMS.reduce((sum, r) => sum + r.safety_concerns.length, 0);
  
  return {
    has_cms_facilities: true,
    facilities_with_cms: withCMS.length,
    average_overall_rating: avgOverallRating.toFixed(1),
    highest_rated_facility: highestRated.facility_name,
    highest_rating: highestRated.cms_data?.ratings.overall_rating,
    total_safety_concerns: totalConcerns,
    key_insight: totalConcerns > 5 ? 
      'Multiple safety concerns identified - careful evaluation recommended' :
      'Generally positive CMS quality metrics across facilities'
  };
}
```

### Step 4: Integrate CMS Analysis into Deep Research Pipeline

**File Modifications**: `lib/trigger/deepResearch.ts`

Add CMS analysis orchestration after facility lookup:

```typescript
// Add to imports
import { cmsAnalysis } from "./cmsAnalysis";

// Add to Research type
type Research = {
  // ... existing fields ...
  cmsAnalysis?: {
    performed: boolean;
    results?: any;
    comparison?: any;
    summary?: any;
  };
};

// Add after executeFacilityLookup function
const executeCMSAnalysis = async (research: Research) => {
  // Only run if we have skilled nursing facilities
  const skilledNursing = research.facilityData.filter(
    f => f.basic_info?.facility_type === 'skilled_nursing' || 
         f.facility_type === 'skilled_nursing' ||
         f.has_cms_data
  );
  
  if (skilledNursing.length === 0) {
    console.log('No skilled nursing facilities found, skipping CMS analysis');
    research.cmsAnalysis = { performed: false };
    return;
  }
  
  try {
    const cmsResult = await cmsAnalysis.triggerAndWait({
      facilities: skilledNursing.map(f => ({
        slug: f.basic_info?.slug || f.slug,
        name: f.basic_info?.name || f.facility_name,
        facility_type: f.basic_info?.facility_type || f.facility_type,
        has_cms_data: f.has_cms_data || false
      }))
    });
    
    if (cmsResult.ok) {
      research.cmsAnalysis = {
        performed: true,
        results: cmsResult.output.results,
        comparison: cmsResult.output.comparison,
        summary: cmsResult.output.summary
      };
      
      console.log(`✅ CMS analysis complete for ${cmsResult.output.facilities_analyzed} facilities`);
    }
  } catch (error) {
    console.error('CMS analysis error:', error);
    research.cmsAnalysis = { performed: false };
  }
};

// Add to main flow in run function (after facility lookup, before enrichment)
await executeFacilityLookup(research, payload);

// NEW: Add CMS analysis for skilled nursing facilities
if (research.facilityData.length > 0) {
  await executeCMSAnalysis(research);
}

await executeEnrichmentResearch(research, payload);
```

### Step 5: Update Report Generation with CMS Visualizations

**File Modifications**: `lib/trigger/generateReport.ts`

Add CMS-specific report sections:

```typescript
// Add to generateHealthcareFacilityPrompt function
const generateHealthcareFacilityPrompt = (topic: string, reportType: string, researchData: any) => {
  // ... existing code ...
  
  // Add CMS section if available
  let cmsSection = '';
  if (researchData.cmsAnalysis?.performed) {
    cmsSection = `
**CMS QUALITY DATA (Medicare/Medicaid Certified Facilities):**
${researchData.cmsAnalysis.results.map((result: any) => `
${result.facility_name}:
- CMS Overall Rating: ${result.cms_data?.ratings.overall_rating || 'N/A'} ⭐ out of 5
- Health Inspection: ${result.cms_data?.ratings.health_inspection_rating || 'N/A'} ⭐
- Staffing: ${result.cms_data?.ratings.staffing_rating || 'N/A'} ⭐
- Quality Measures: ${result.cms_data?.ratings.quality_rating || 'N/A'} ⭐
- RN Hours/Resident/Day: ${result.cms_data?.staffing.reported_rn_hours?.toFixed(2) || 'N/A'}
- Total Nurse Hours/Resident/Day: ${result.cms_data?.staffing.reported_total_nurse_hours?.toFixed(2) || 'N/A'}
- State Percentile: ${result.comparison_to_state_average.percentile}th percentile
- Safety Concerns: ${result.safety_concerns.length > 0 ? result.safety_concerns.join(', ') : 'None identified'}
- Key Insights: ${result.quality_insights.slice(0, 3).join('; ')}
`).join('\n')}

CMS COMPARISON SUMMARY:
${researchData.cmsAnalysis.summary ? `
- Average Overall Rating: ${researchData.cmsAnalysis.summary.average_overall_rating} ⭐
- Highest Rated: ${researchData.cmsAnalysis.summary.highest_rated_facility} (${researchData.cmsAnalysis.summary.highest_rating} ⭐)
- Total Safety Concerns: ${researchData.cmsAnalysis.summary.total_safety_concerns}
- Key Finding: ${researchData.cmsAnalysis.summary.key_insight}
` : 'No CMS comparison available'}
`;
  }
  
  // Insert CMS section into prompt
  return `Generate a comprehensive healthcare facility ${reportType} report on "${topic}".

${/* existing facility data */}

${cmsSection}

${/* rest of prompt */}
`;
};

// Add to HEALTHCARE_SYSTEM_PROMPT
const HEALTHCARE_SYSTEM_PROMPT = `
${/* existing prompt */}

**When CMS Data is Available (Skilled Nursing Facilities):**
- Create a dedicated "Medicare/Medicaid Quality Metrics" section
- Display 5-star ratings with visual stars (⭐)
- Highlight staffing levels, especially RN hours
- Note any safety concerns or compliance issues
- Compare to state and national averages when available
- Emphasize that CMS data is government-verified
- Explain what each rating category means for families

**CMS Rating Categories Explanation:**
- Overall Rating: Combines all quality measures (1-5 stars)
- Health Inspection: Based on state survey results
- Staffing: Nurse staffing levels per resident
- Quality Measures: Clinical quality indicators
- RN Staffing: Registered nurse hours specifically

${/* rest of prompt */}
`;
```

### Step 6: Create Visual Components for CMS Data

**File**: `lib/components/cmsQualityDashboard.tsx`

```typescript
import React from 'react';
import { CMSData } from '@/lib/types/cms.types';

interface CMSQualityDashboardProps {
  cmsData: CMSData;
  facilityName: string;
}

export const CMSQualityDashboard: React.FC<CMSQualityDashboardProps> = ({
  cmsData,
  facilityName
}) => {
  const renderStars = (rating: number) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };
  
  const getPercentileColor = (percentile: number) => {
    if (percentile >= 75) return 'text-green-600';
    if (percentile >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  const getStaffingColor = (hours: number) => {
    if (hours >= 4.0) return 'text-green-600';
    if (hours >= 3.5) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  return (
    <div className="cms-quality-dashboard bg-white p-6 rounded-lg shadow-lg">
      <h3 className="text-xl font-bold mb-4">
        CMS Quality Metrics - {facilityName}
      </h3>
      
      {/* Overall Rating Card */}
      <div className="mb-6 p-4 bg-blue-50 rounded">
        <h4 className="font-semibold text-lg mb-2">Overall CMS Rating</h4>
        <div className="text-3xl">{renderStars(cmsData.ratings.overall_rating)}</div>
        <p className="text-sm text-gray-600 mt-1">
          {cmsData.percentiles.overall_rating_percentile_in_state}th percentile in state
        </p>
      </div>
      
      {/* Rating Categories Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="text-center p-3 border rounded">
          <p className="text-xs text-gray-600">Health Inspection</p>
          <div className="text-xl mt-1">{renderStars(cmsData.ratings.health_inspection_rating)}</div>
        </div>
        <div className="text-center p-3 border rounded">
          <p className="text-xs text-gray-600">Staffing</p>
          <div className="text-xl mt-1">{renderStars(cmsData.ratings.staffing_rating)}</div>
        </div>
        <div className="text-center p-3 border rounded">
          <p className="text-xs text-gray-600">Quality Measures</p>
          <div className="text-xl mt-1">{renderStars(cmsData.ratings.quality_rating)}</div>
        </div>
        <div className="text-center p-3 border rounded">
          <p className="text-xs text-gray-600">RN Staffing</p>
          <div className="text-xl mt-1">{renderStars(cmsData.ratings.rn_staffing_rating)}</div>
        </div>
      </div>
      
      {/* Staffing Hours */}
      <div className="mb-6">
        <h4 className="font-semibold mb-3">Staffing Hours per Resident per Day</h4>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span>RN Hours:</span>
            <span className="font-semibold">{cmsData.staffing.reported_rn_hours.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>LPN Hours:</span>
            <span className="font-semibold">{cmsData.staffing.reported_lpn_hours.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Aide Hours:</span>
            <span className="font-semibold">{cmsData.staffing.reported_aide_hours.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t pt-2">
            <span className="font-semibold">Total Nursing:</span>
            <span className={`font-bold ${getStaffingColor(cmsData.staffing.reported_total_nurse_hours)}`}>
              {cmsData.staffing.reported_total_nurse_hours.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
      
      {/* Quality Indicators */}
      {cmsData.quality_measures && (
        <div className="mb-6">
          <h4 className="font-semibold mb-3">Quality Indicators</h4>
          <div className="space-y-1 text-sm">
            {cmsData.quality_measures.percentage_of_residents_with_pressure_ulcers && (
              <div>Pressure ulcers: {cmsData.quality_measures.percentage_of_residents_with_pressure_ulcers.toFixed(1)}%</div>
            )}
            {cmsData.quality_measures.percentage_of_residents_who_fall && (
              <div>Falls: {cmsData.quality_measures.percentage_of_residents_who_fall.toFixed(1)}%</div>
            )}
            {cmsData.quality_measures.percentage_of_residents_who_received_antipsychotic_medication && (
              <div>Antipsychotic use: {cmsData.quality_measures.percentage_of_residents_who_received_antipsychotic_medication.toFixed(1)}%</div>
            )}
          </div>
        </div>
      )}
      
      {/* Compliance Issues */}
      {(cmsData.compliance.number_of_fines > 0 || cmsData.compliance.number_of_substantiated_complaints > 0) && (
        <div className="p-4 bg-yellow-50 rounded">
          <h4 className="font-semibold mb-2 text-yellow-800">Compliance Information</h4>
          <div className="text-sm space-y-1">
            {cmsData.compliance.number_of_fines > 0 && (
              <div>Fines: {cmsData.compliance.number_of_fines} (${cmsData.compliance.total_amount_of_fines.toLocaleString()})</div>
            )}
            {cmsData.compliance.number_of_substantiated_complaints > 0 && (
              <div>Substantiated complaints: {cmsData.compliance.number_of_substantiated_complaints}</div>
            )}
          </div>
        </div>
      )}
      
      <div className="mt-4 text-xs text-gray-500">
        Data from Medicare.gov | Last updated: {new Date(cmsData.last_updated).toLocaleDateString()}
      </div>
    </div>
  );
};
```

---

## Testing Strategy

### 1. Unit Testing CMS Data Service

```typescript
// __tests__/services/cmsDataService.test.ts
import { CMSDataService } from '@/lib/services/cmsDataService';

describe('CMSDataService', () => {
  it('should fetch CMS data for a valid facility', async () => {
    const data = await CMSDataService.fetchCMSData('test-skilled-nursing-facility');
    expect(data).toBeDefined();
    expect(data?.cms_ccn).toBeDefined();
  });
  
  it('should return null for facilities without CMS data', async () => {
    const data = await CMSDataService.fetchCMSData('assisted-living-facility');
    expect(data).toBeNull();
  });
  
  it('should identify safety concerns correctly', () => {
    const mockCMSData = {
      ratings: { health_inspection_rating: 1 },
      compliance: { total_weighted_health_survey_score: 150 },
      staffing: { reported_rn_hours: 0.3 }
    };
    const concerns = CMSDataService.identifySafetyConcerns(mockCMSData as any);
    expect(concerns).toContain('Below-average health inspection rating');
    expect(concerns).toContain('Very low RN staffing levels');
  });
});
```

### 2. Integration Testing with Database

```sql
-- Test CMS data availability
SELECT 
  facility_name,
  facility_type,
  cms->>'cms_ccn' as cms_id,
  cms->>'overall_rating' as overall_rating,
  cms->>'health_inspection_rating' as health_rating,
  cms->>'staffing_rating' as staffing_rating
FROM enriched.facilities
WHERE cms IS NOT NULL
  AND facility_type = 'skilled_nursing'
LIMIT 10;

-- Verify CMS data structure
SELECT 
  slug,
  jsonb_pretty(cms) as cms_data
FROM enriched.facilities
WHERE slug = 'manor-care-health-services-sunnyvale-ca-12345'
LIMIT 1;
```

### 3. End-to-End Testing Scenarios

```typescript
// Test Scenario 1: Single skilled nursing facility
{
  facilities: ["Manor Care Health Services"],
  location: { type: "zip", value: "94087" },
  preferences: { careType: "skilled_nursing" }
}

// Test Scenario 2: Mixed facility types
{
  facilities: ["Sunrise Senior Living", "Manor Care"],
  location: { type: "city", value: "San Jose", state: "CA" }
}

// Test Scenario 3: Multiple skilled nursing for comparison
{
  facilities: ["Manor Care", "Sunny View", "Golden Years"],
  location: { type: "zip", value: "94087" },
  preferences: { careType: "skilled_nursing" }
}
```

---

## Integration Points

### 1. Trigger Integration Points

```typescript
// lib/trigger/deepResearch.ts
- Import cmsAnalysis task
- Add CMS analysis execution after facility lookup
- Store CMS results in Research object
- Pass CMS data to report generation

// lib/trigger/generateReport.ts  
- Check for CMS data in researchData
- Include CMS sections in prompts
- Format CMS ratings and metrics
```

### 2. Database Integration

```typescript
// Check if facility has CMS data
const checkCMSAvailability = async (slug: string) => {
  const { data } = await supabase
    .from('enriched.facilities')
    .select('has_cms_data, cms')
    .eq('slug', slug)
    .single();
  
  return data?.has_cms_data || false;
};
```

### 3. Report Generation Integration

The report should include:
- Dedicated CMS section for skilled nursing facilities
- Star rating visualizations
- Staffing level comparisons
- Safety concerns and recommendations
- Percentile rankings
- Comparison tables when multiple facilities

---

## Visual Templates

### CMS Rating Display Format

```
═══════════════════════════════════════════════════════
     CMS QUALITY RATINGS - Manor Care Health Services
═══════════════════════════════════════════════════════

Overall Rating:        ⭐⭐⭐⭐☆ (4/5)
                      75th percentile in California

┌─────────────────────────────────────────────────────┐
│ Health Inspection:  ⭐⭐⭐☆☆   Staffing: ⭐⭐⭐⭐⭐     │
│ Quality Measures:   ⭐⭐⭐⭐☆   RN Staff: ⭐⭐⭐⭐☆     │
└─────────────────────────────────────────────────────┘

STAFFING LEVELS (Hours per Resident per Day)
• RN Hours:        0.89 (Above Average)
• LPN Hours:       0.75
• Aide Hours:      2.34
• Total Nursing:   3.98 ✓ Meets recommended levels

⚠ AREAS OF CONCERN
• 2 substantiated complaints in last 12 months
• Below average health inspection score

✓ STRENGTHS
• Excellent staffing levels (5/5 stars)
• Low antipsychotic medication use (8.5%)
• Top 25% in state for overall quality
```

### Comparison Table Format

```
CMS QUALITY COMPARISON
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Facility               Overall  Staffing  RN Hours  Fines
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Manor Care               ⭐⭐⭐⭐    ⭐⭐⭐⭐⭐    0.89      $0
Sunny View              ⭐⭐⭐      ⭐⭐⭐       0.65    $5,000
Golden Years            ⭐⭐⭐⭐⭐    ⭐⭐⭐⭐     1.02      $0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Common Pitfalls

### 1. Not All Facilities Have CMS Data
**Problem**: Assuming all facilities have CMS data
**Solution**: Always check `has_cms_data` field first

### 2. Mixing Facility Types
**Problem**: Trying to compare CMS data for assisted living (no CMS) with skilled nursing
**Solution**: Filter by facility type before CMS analysis

### 3. Null Values in CMS Fields
**Problem**: CMS JSON may have null values for some metrics
**Solution**: Use optional chaining and default values

### 4. Outdated CMS Data
**Problem**: CMS data may be months old
**Solution**: Display last_updated date and suggest checking Medicare.gov

### 5. Misinterpreting Ratings
**Problem**: Users may not understand what ratings mean
**Solution**: Always provide context and explanations

---

## Success Criteria

The CMS integration is successful when:

1. ✅ Skilled nursing facilities automatically trigger CMS analysis
2. ✅ CMS data displays with proper star ratings and metrics
3. ✅ Safety concerns are identified and highlighted
4. ✅ Staffing levels are clearly presented with context
5. ✅ Comparison tables show CMS metrics side-by-side
6. ✅ Reports explain what CMS ratings mean for families
7. ✅ Percentile rankings provide state-level context
8. ✅ Recommendations are generated based on CMS data
9. ✅ Graceful handling when CMS data is unavailable
10. ✅ Visual components render correctly in PDF

---

## Files to Read for Context

Before implementing, read these files:
1. `lib/trigger/deepResearch.ts` - Understand the research pipeline
2. `lib/trigger/facilityLookup.ts` - See how facilities are fetched
3. `lib/trigger/generateReport.ts` - Understand report generation
4. `lib/types/database.types.ts` - Review existing database types
5. `DOCS/todos/supabase-usage/HEALTHCARE_FACILITY_SEARCH_IMPLEMENTATION.md` - Overall system context

---

## SQL Queries for Testing

```sql
-- Find facilities with best CMS ratings
SELECT 
  facility_name,
  slug,
  cms->>'overall_rating' as rating,
  cms->>'staffing_rating' as staffing,
  address_city,
  address_state
FROM enriched.facilities
WHERE cms->>'overall_rating' = '5'
  AND facility_type = 'skilled_nursing'
ORDER BY address_state, address_city
LIMIT 20;

-- Find facilities with compliance issues
SELECT 
  facility_name,
  cms->>'number_of_fines' as fines,
  cms->>'total_amount_of_fines' as fine_amount,
  cms->>'number_of_substantiated_complaints' as complaints
FROM enriched.facilities
WHERE (cms->>'number_of_fines')::int > 0
   OR (cms->>'number_of_substantiated_complaints')::int > 2
ORDER BY (cms->>'total_amount_of_fines')::int DESC
LIMIT 10;

-- Analyze staffing levels
SELECT 
  AVG((cms->>'reported_rn_hours')::float) as avg_rn_hours,
  AVG((cms->>'reported_total_nurse_hours')::float) as avg_total_hours,
  MIN((cms->>'reported_rn_hours')::float) as min_rn_hours,
  MAX((cms->>'reported_rn_hours')::float) as max_rn_hours
FROM enriched.facilities
WHERE cms IS NOT NULL;
```

---

## Implementation Checklist

- [ ] Create TypeScript types for CMS data structures
- [ ] Implement CMS data service with fetch and analysis methods
- [ ] Create CMS analysis Trigger.dev task
- [ ] Integrate CMS analysis into deep research pipeline
- [ ] Update report generation prompts with CMS sections
- [ ] Create visual components for CMS dashboard
- [ ] Add CMS comparison logic for multiple facilities
- [ ] Test with real skilled nursing facilities
- [ ] Verify PDF generation with CMS visualizations
- [ ] Document CMS data interpretation for users
- [ ] Add error handling for missing/invalid CMS data
- [ ] Implement caching for frequently accessed CMS data
- [ ] Create unit tests for CMS service methods
- [ ] Integration test full pipeline with CMS data
- [ ] Update main documentation with CMS features

---

## Next Steps After Implementation

1. **Monitor Performance**: Check if CMS analysis adds significant time
2. **Collect Feedback**: See if families find CMS data helpful
3. **Enhance Visualizations**: Consider adding charts/graphs
4. **Add Trends**: Show CMS rating changes over time if historical data available
5. **Expand Coverage**: Consider adding state inspection data for non-CMS facilities

---

*Implementation Guide Version: 1.0*
*Created: 2025-08-21*
*For: Healthcare Facility Search System v2.0*
*Dependency: Requires completed hybrid search implementation*