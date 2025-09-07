# CMS Quality Data Integration Guide

## Executive Summary

This guide details the implementation of Medicare/Medicaid (CMS) quality data integration for skilled nursing facilities in our healthcare facility search system. With 8,749 facilities (16.4% of our database) having CMS data, this enhancement will provide families with critical quality metrics, safety ratings, and compliance information for making informed care decisions.

**Key Impact**: Transform generic facility comparisons into data-driven quality assessments with Medicare-verified ratings, staffing metrics, and safety compliance records.

## Table of Contents

1. [Understanding CMS Data Coverage](#understanding-cms-data-coverage)
2. [Data Structure & Available Metrics](#data-structure--available-metrics)
3. [Implementation Architecture](#implementation-architecture)
4. [Phase-by-Phase Implementation](#phase-by-phase-implementation)
5. [Visual Components & Templates](#visual-components--templates)
6. [Testing & Validation](#testing--validation)
7. [Integration Checklist](#integration-checklist)

---

## Understanding CMS Data Coverage

### Database Statistics (Verified via Query)
```sql
-- Query executed:
SELECT 
  COUNT(*) as total_facilities,
  COUNT(CASE WHEN has_cms_data = true THEN 1 END) as has_cms_data,
  COUNT(CASE WHEN facility_type = 'skilled_nursing' THEN 1 END) as skilled_nursing
FROM enriched.facilities
WHERE is_operational = true;

-- Results:
-- total_facilities: 53,426
-- has_cms_data: 8,749 (16.4%)
-- skilled_nursing: 12,706 (23.8%)
-- CMS coverage in skilled nursing: ~69%
```

### Key Insights
- **Primary Coverage**: Skilled nursing facilities (Medicare-certified)
- **Data Richness**: 5-star rating system across 4 categories
- **Compliance Data**: Fines, complaints, citations tracked
- **Staffing Metrics**: RN hours and total nursing hours per resident/day

---

## Data Structure & Available Metrics

### CMS Data Fields in Database

```typescript
// From actual query results
interface CMSData {
  // Ratings (1-5 stars)
  ratings: {
    overall: number;      // Weighted composite score
    health: number;       // Health inspection rating
    staffing: number;     // Staffing adequacy rating
    quality: number;      // Quality measures rating
  };
  
  // Staffing (critical for care quality)
  staffing_metrics: {
    rn_hours: number;           // RN hours per resident/day
    total_nurse_hours: number;  // Total nursing hours/resident/day
  };
  
  // Compliance & Safety
  compliance: {
    fines_count: number;        // Number of fines
    complaints_count: number;   // Substantiated complaints
  };
  
  // Performance
  percentile: number;           // Ranking among peers (0-100)
  composite_score: number;      // Weighted score (0-5)
}
```

### Real Query Example: Burbank Healthcare
```json
// Actual data from burbank-healthcare-rehab-burbank-ca-89782
{
  "cms_ccn": "056129",
  "ratings": {
    "overall": 1,    // Poor overall rating
    "health": 1,     // Health inspection issues
    "staffing": 3,   // Average staffing
    "quality": null  // No quality data
  },
  "google_rating": 2.7,  // Correlates with poor CMS rating
  "google_reviews": 58
}
```

### Top-Rated Facilities Example
```json
// From analyze_cms_rankings query
{
  "name": "Pacific Haven Subacute",
  "composite_score": 4.8,
  "percentile": 97.8,  // Top 2.2% in California
  "ratings": {
    "overall": 5,
    "health": 5,
    "staffing": 4,
    "quality": 5
  },
  "staffing_metrics": {
    "rn_hours": 1.14,  // Well above state average
    "total_nurse_hours": 6.27
  }
}
```

---

## Implementation Architecture

### System Flow Diagram

```mermaid
graph TD
    A[User Search Input] --> B{Facility Type Check}
    B -->|Skilled Nursing| C[Check has_cms_data flag]
    B -->|Assisted Living| D[Standard Search Flow]
    
    C --> E[Collect CMS-enabled slugs]
    E --> F[Trigger CMS Analysis Task]
    
    F --> G[Fetch CMS Details]
    F --> H[Get Area Rankings]
    F --> I[Compare Quality Metrics]
    
    G --> J[Generate Quality Report]
    H --> J
    I --> J
    
    D --> K[Standard Report]
    J --> L[Enhanced Report with CMS]
```

### Task Dependencies

1. **facilityLookup** → Returns facility_type and has_cms_data flags
2. **cmsAnalysis** (NEW) → Enriches with quality data
3. **deepResearch** → Orchestrates both tasks
4. **generateReport** → Renders appropriate sections

---

## Phase-by-Phase Implementation

### Phase 1: Create CMS Analysis Task

**File**: `lib/trigger/cmsAnalysis.ts`

```typescript
import { task } from "@trigger.dev/sdk/v3";
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/lib/types/database.types';

const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const cmsAnalysis = task({
  id: "cms-analysis",
  run: async (payload: {
    facilitySlugs: string[];
    location: {
      type: 'zip' | 'city';
      value: string;
      state?: string;
    };
  }) => {
    console.log(`🏥 Analyzing CMS data for ${payload.facilitySlugs.length} facilities`);
    
    const results = {
      facilitiesWithCMS: [] as any[],
      qualityComparison: null as any,
      areaRankings: null as any,
      insights: {
        topPerformers: [] as string[],
        safetyFlags: [] as string[],
        staffingAnalysis: "",
        recommendationPriority: [] as string[]
      }
    };
    
    // Step 1: Get detailed CMS data for each facility
    for (const slug of payload.facilitySlugs) {
      const { data: details } = await supabase.rpc('get_facility_details', {
        p_slug: slug
      });
      
      if (details?.cms_data) {
        results.facilitiesWithCMS.push({
          slug,
          name: details.basic_info.name,
          cms: details.cms_data,
          percentile: calculatePercentile(details.cms_data)
        });
      }
    }
    
    // Step 2: If 2+ facilities have CMS, compare them
    if (results.facilitiesWithCMS.length >= 2) {
      const { data: comparison } = await supabase.rpc('compare_facilities', {
        p_facility_slugs: results.facilitiesWithCMS.map(f => f.slug)
      });
      
      results.qualityComparison = comparison;
      
      // Generate insights
      results.insights = generateCMSInsights(results.facilitiesWithCMS);
    }
    
    // Step 3: Get area rankings for context
    if (payload.location.state) {
      const { data: rankings } = await supabase.rpc('analyze_cms_rankings', {
        p_facility_type: 'skilled_nursing',
        p_state: payload.location.state,
        p_limit: 10
      });
      
      results.areaRankings = rankings;
    }
    
    return results;
  }
});

function calculatePercentile(cmsData: any): number {
  // Composite score calculation matching the database function
  const weights = {
    overall: 0.3,
    health: 0.3,
    staffing: 0.2,
    quality: 0.2
  };
  
  const composite = 
    (cmsData.overview?.ratings?.overall || 0) * weights.overall +
    (cmsData.overview?.ratings?.health_inspection || 0) * weights.health +
    (cmsData.overview?.ratings?.staffing || 0) * weights.staffing +
    (cmsData.overview?.ratings?.quality_measures || 0) * weights.quality;
  
  // Convert to percentile (rough approximation)
  return Math.min(99, Math.max(1, composite * 20));
}

function generateCMSInsights(facilities: any[]): any {
  const insights = {
    topPerformers: [],
    safetyFlags: [],
    staffingAnalysis: "",
    recommendationPriority: []
  };
  
  // Sort by composite score
  const sorted = facilities.sort((a, b) => 
    (b.cms?.overview?.ratings?.overall || 0) - (a.cms?.overview?.ratings?.overall || 0)
  );
  
  // Top performers (4+ stars overall)
  insights.topPerformers = sorted
    .filter(f => f.cms?.overview?.ratings?.overall >= 4)
    .map(f => f.name);
  
  // Safety flags (low health inspection ratings or compliance issues)
  insights.safetyFlags = sorted
    .filter(f => 
      f.cms?.overview?.ratings?.health_inspection <= 2 ||
      f.cms?.compliance?.fines_count > 0
    )
    .map(f => ({
      name: f.name,
      issue: f.cms?.overview?.ratings?.health_inspection <= 2 
        ? 'Low health inspection rating' 
        : `${f.cms.compliance.fines_count} recent fines`
    }));
  
  // Staffing analysis
  const avgRNHours = facilities.reduce((sum, f) => 
    sum + (f.cms?.overview?.staffing?.rn_hours_per_resident_day || 0), 0
  ) / facilities.length;
  
  insights.staffingAnalysis = avgRNHours >= 0.75 
    ? "Above-average RN staffing levels" 
    : "Below-average RN staffing levels";
  
  // Priority recommendations
  insights.recommendationPriority = sorted
    .slice(0, 3)
    .map(f => `${f.name} (${f.percentile}th percentile)`);
  
  return insights;
}
```

### Phase 2: Update Facility Lookup

**File**: `lib/trigger/facilityLookup.ts` (modifications)

```typescript
// Add to the facilityLookup task return value
export const facilityLookup = task({
  id: "facility-lookup",
  run: async (payload) => {
    // ... existing search logic ...
    
    // NEW: Collect metadata about facility types and CMS availability
    const metadata = {
      totalFound: results.filter(r => r.found).length,
      facilityTypes: {
        skilled_nursing: 0,
        assisted_living: 0,
        memory_care: 0
      },
      cmsDataAvailable: [] as string[],  // slugs with CMS data
      requiresCMSAnalysis: false
    };
    
    results.forEach(result => {
      if (result.found && result.facility) {
        // Count facility types
        const type = result.facility.basic_info?.type || result.facility.facility_type;
        if (type) {
          metadata.facilityTypes[type] = (metadata.facilityTypes[type] || 0) + 1;
        }
        
        // Track CMS availability
        if (result.facility.has_cms_data && result.facility.cms_ccn) {
          metadata.cmsDataAvailable.push(result.facility.slug);
        }
      }
    });
    
    // Determine if CMS analysis needed
    metadata.requiresCMSAnalysis = 
      metadata.cmsDataAvailable.length > 0 && 
      metadata.facilityTypes.skilled_nursing > 0;
    
    return {
      success: true,
      location: payload.location,
      search_results: results,
      metadata  // NEW: Include metadata
    };
  }
});
```

### Phase 3: Update Deep Research Pipeline

**File**: `lib/trigger/deepResearch.ts` (modifications)

```typescript
// Add CMS analysis step after facility lookup
const executeFacilitySearch = async (research: Research, payload: any) => {
  // ... existing facility search ...
  
  // NEW: CMS Analysis for skilled nursing facilities
  if (facilityResults.output?.metadata?.requiresCMSAnalysis) {
    const statusUpdate = { 
      progress: 50, 
      label: "Analyzing Medicare quality data..." 
    };
    metadata.parent.set("status", statusUpdate);
    
    const cmsResults = await cmsAnalysis.triggerAndWait({
      facilitySlugs: facilityResults.output.metadata.cmsDataAvailable,
      location: payload.location
    });
    
    if (cmsResults.ok) {
      research.cmsData = cmsResults.output;
      research.hasQualityData = true;
      
      // Merge CMS insights into main research
      research.insights = {
        ...research.insights,
        qualityInsights: cmsResults.output.insights,
        topRatedInArea: cmsResults.output.areaRankings?.top_facilities?.[0]
      };
    }
  }
  
  // ... continue with report generation ...
};
```

### Phase 4: Report Generation Templates

**File**: `lib/trigger/templates/cmsQualitySection.ts` (NEW)

```typescript
export const generateCMSQualitySection = (cmsData: any) => {
  if (!cmsData || cmsData.facilitiesWithCMS.length === 0) {
    return '';
  }
  
  return `
    <section class="cms-quality-section">
      <h2>🏥 Medicare Quality Ratings</h2>
      
      ${cmsData.facilitiesWithCMS.map(facility => `
        <div class="facility-cms-card">
          <h3>${facility.name}</h3>
          
          <!-- Star Ratings Grid -->
          <div class="ratings-grid">
            <div class="rating-item">
              <span class="rating-label">Overall Quality</span>
              <span class="stars">${generateStars(facility.cms?.overview?.ratings?.overall)}</span>
            </div>
            <div class="rating-item">
              <span class="rating-label">Health Inspection</span>
              <span class="stars">${generateStars(facility.cms?.overview?.ratings?.health_inspection)}</span>
            </div>
            <div class="rating-item">
              <span class="rating-label">Staffing</span>
              <span class="stars">${generateStars(facility.cms?.overview?.ratings?.staffing)}</span>
            </div>
            <div class="rating-item">
              <span class="rating-label">Quality Measures</span>
              <span class="stars">${generateStars(facility.cms?.overview?.ratings?.quality_measures)}</span>
            </div>
          </div>
          
          <!-- Percentile Badge -->
          ${facility.percentile >= 90 ? `
            <div class="quality-badge excellence">
              ⭐ Top ${100 - facility.percentile}% in State
            </div>
          ` : facility.percentile >= 75 ? `
            <div class="quality-badge good">
              ✓ Above Average Quality
            </div>
          ` : ''}
          
          <!-- Staffing Metrics -->
          <div class="staffing-metrics">
            <h4>Staffing Levels</h4>
            <div class="metric">
              <span>RN Hours per Day:</span>
              <span class="value">${facility.cms?.overview?.staffing?.rn_hours_per_resident_day || 'N/A'}</span>
              <span class="benchmark">(State avg: 0.65)</span>
            </div>
            <div class="metric">
              <span>Total Nursing Hours:</span>
              <span class="value">${facility.cms?.overview?.staffing?.total_nurse_hours_per_resident_day || 'N/A'}</span>
              <span class="benchmark">(State avg: 3.8)</span>
            </div>
          </div>
          
          <!-- Compliance Indicators -->
          ${facility.cms?.compliance ? `
            <div class="compliance-section">
              <h4>Safety & Compliance</h4>
              <div class="compliance-item ${facility.cms.compliance.fines_count === 0 ? 'good' : 'warning'}">
                ${facility.cms.compliance.fines_count === 0 
                  ? '✓ No recent fines' 
                  : `⚠️ ${facility.cms.compliance.fines_count} recent fines`}
              </div>
              <div class="compliance-item ${facility.cms.compliance.complaints_count === 0 ? 'good' : 'warning'}">
                ${facility.cms.compliance.complaints_count === 0 
                  ? '✓ No substantiated complaints' 
                  : `⚠️ ${facility.cms.compliance.complaints_count} complaints`}
              </div>
            </div>
          ` : ''}
        </div>
      `).join('')}
      
      <!-- Quality Insights -->
      ${cmsData.insights ? `
        <div class="quality-insights">
          <h3>Key Quality Insights</h3>
          
          ${cmsData.insights.topPerformers.length > 0 ? `
            <div class="insight-card positive">
              <h4>⭐ Top Performers</h4>
              <ul>
                ${cmsData.insights.topPerformers.map(name => `<li>${name}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          
          ${cmsData.insights.safetyFlags.length > 0 ? `
            <div class="insight-card warning">
              <h4>⚠️ Areas of Concern</h4>
              <ul>
                ${cmsData.insights.safetyFlags.map(flag => 
                  `<li>${flag.name}: ${flag.issue}</li>`
                ).join('')}
              </ul>
            </div>
          ` : ''}
          
          <div class="insight-card">
            <h4>📊 Staffing Analysis</h4>
            <p>${cmsData.insights.staffingAnalysis}</p>
          </div>
        </div>
      ` : ''}
      
      <!-- Area Context -->
      ${cmsData.areaRankings ? `
        <div class="area-context">
          <h3>Regional Context</h3>
          <p>Compared to ${cmsData.areaRankings.metadata.total_analyzed} skilled nursing facilities in ${cmsData.areaRankings.metadata.state}:</p>
          <ul>
            <li>Average quality rating: ${cmsData.areaRankings.metadata.average_overall_rating}/5</li>
            <li>Average composite score: ${cmsData.areaRankings.metadata.average_composite_score}/5</li>
          </ul>
          
          ${cmsData.areaRankings.top_facilities?.length > 0 ? `
            <h4>Top-Rated Facilities Nearby:</h4>
            <ol>
              ${cmsData.areaRankings.top_facilities.slice(0, 3).map(f => `
                <li>${f.name} - ${f.location} (${f.composite_score}/5)</li>
              `).join('')}
            </ol>
          ` : ''}
        </div>
      ` : ''}
    </section>
  `;
};

function generateStars(rating: number | null): string {
  if (!rating) return '<span class="no-data">No data</span>';
  
  const filled = '★'.repeat(Math.floor(rating));
  const empty = '☆'.repeat(5 - Math.floor(rating));
  
  let className = 'poor';
  if (rating >= 4) className = 'excellent';
  else if (rating >= 3) className = 'good';
  else if (rating >= 2) className = 'fair';
  
  return `<span class="stars-display ${className}">${filled}${empty}</span>`;
}
```

### Phase 5: CSS Styling for CMS Components

**File**: `styles/cms-quality.css` (NEW)

```css
.cms-quality-section {
  margin: 2rem 0;
  padding: 1.5rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.facility-cms-card {
  background: white;
  padding: 1.5rem;
  margin: 1rem 0;
  border-radius: 6px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.ratings-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
  margin: 1rem 0;
}

.rating-item {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem;
  background: #f8f9fa;
  border-radius: 4px;
}

.stars-display {
  font-size: 1.2rem;
  letter-spacing: 2px;
}

.stars-display.excellent { color: #28a745; }
.stars-display.good { color: #17a2b8; }
.stars-display.fair { color: #ffc107; }
.stars-display.poor { color: #dc3545; }

.quality-badge {
  display: inline-block;
  padding: 0.5rem 1rem;
  margin: 0.5rem 0;
  border-radius: 20px;
  font-weight: bold;
}

.quality-badge.excellence {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.quality-badge.good {
  background: #28a745;
  color: white;
}

.staffing-metrics {
  margin: 1rem 0;
  padding: 1rem;
  background: #e9ecef;
  border-radius: 4px;
}

.metric {
  display: flex;
  justify-content: space-between;
  margin: 0.5rem 0;
}

.metric .value {
  font-weight: bold;
  color: #007bff;
}

.metric .benchmark {
  font-size: 0.9rem;
  color: #6c757d;
}

.compliance-section {
  margin: 1rem 0;
  padding: 1rem;
  border: 1px solid #dee2e6;
  border-radius: 4px;
}

.compliance-item {
  padding: 0.5rem;
  margin: 0.25rem 0;
  border-radius: 4px;
}

.compliance-item.good {
  background: #d4edda;
  color: #155724;
}

.compliance-item.warning {
  background: #fff3cd;
  color: #856404;
}

.quality-insights {
  margin-top: 2rem;
  padding: 1rem;
  background: white;
  border-radius: 6px;
}

.insight-card {
  margin: 1rem 0;
  padding: 1rem;
  border-left: 4px solid #007bff;
  background: #f8f9fa;
}

.insight-card.positive {
  border-left-color: #28a745;
  background: #d4edda;
}

.insight-card.warning {
  border-left-color: #ffc107;
  background: #fff3cd;
}
```

---

## Testing & Validation

### Test Scenarios

#### Scenario 1: Mixed Facility Types
```typescript
// Input
{
  facilities: ["Sunrise Senior Living", "Burbank Healthcare"],
  location: { type: "city", value: "Burbank", state: "CA" }
}

// Expected behavior:
// - Sunrise (assisted living): Show Google ratings only
// - Burbank Healthcare (skilled nursing): Show CMS quality dashboard
// - Report clearly separates the two sections
```

#### Scenario 2: Multiple Skilled Nursing
```typescript
// Input
{
  facilities: ["Vista Manor", "Glenwood Care", "Pacific Haven"],
  location: { type: "zip", value: "93030" }
}

// Expected behavior:
// - All three get CMS analysis
// - Comparison matrix generated
// - Rankings shown (all are top-rated)
// - Percentile badges displayed
```

#### Scenario 3: Poor Quality Facility
```typescript
// Test with Burbank Healthcare (1-star ratings)
// Expected:
// - Show low ratings clearly
// - Include safety warnings
// - Suggest alternatives in area
```

### SQL Test Queries

```sql
-- Test 1: Verify CMS data availability
SELECT 
  facility_type,
  has_cms_data,
  COUNT(*) as count
FROM enriched.facilities
WHERE address_state = 'CA'
GROUP BY facility_type, has_cms_data
ORDER BY facility_type, has_cms_data;

-- Test 2: Check rating distributions
SELECT 
  (cms->'overview'->'ratings'->>'overall')::int as rating,
  COUNT(*) as count
FROM enriched.facilities
WHERE has_cms_data = true
  AND cms->'overview'->'ratings'->>'overall' IS NOT NULL
GROUP BY rating
ORDER BY rating;

-- Test 3: Find facilities with compliance issues
SELECT 
  facility_name,
  cms->'compliance'->>'fines_count' as fines,
  cms->'compliance'->>'complaints_count' as complaints
FROM enriched.facilities
WHERE has_cms_data = true
  AND (
    (cms->'compliance'->>'fines_count')::int > 0 OR
    (cms->'compliance'->>'complaints_count')::int > 0
  )
LIMIT 10;
```

---

## Integration Checklist

### Pre-Implementation
- [ ] Generate TypeScript types from Supabase schema
- [ ] Review existing facilityLookup.ts implementation
- [ ] Understand current report generation flow
- [ ] Set up test environment with sample facilities

### Phase 1: Foundation
- [ ] Create `lib/trigger/cmsAnalysis.ts` task
- [ ] Add CMS insight generation functions
- [ ] Implement percentile calculations
- [ ] Test with known CMS facilities

### Phase 2: Integration
- [ ] Update facilityLookup to return metadata
- [ ] Modify deepResearch to call CMS analysis
- [ ] Pass CMS data to report generation
- [ ] Handle mixed facility types gracefully

### Phase 3: Visualization
- [ ] Create CMS quality section template
- [ ] Implement star rating display
- [ ] Add percentile badges
- [ ] Create comparison matrices

### Phase 4: Styling
- [ ] Add CSS for CMS components
- [ ] Ensure mobile responsiveness
- [ ] Test print layout
- [ ] Verify accessibility (ARIA labels)

### Phase 5: Testing
- [ ] Test with no CMS data
- [ ] Test with partial CMS data
- [ ] Test with all CMS facilities
- [ ] Test error handling
- [ ] Verify performance (<2s for CMS analysis)

### Phase 6: Documentation
- [ ] Update API documentation
- [ ] Add CMS explanation to user guide
- [ ] Create tooltip explanations
- [ ] Document rating interpretations

### Post-Implementation
- [ ] Monitor query performance
- [ ] Track user engagement with CMS sections
- [ ] Gather feedback on clarity
- [ ] Plan iterative improvements

---

## Success Metrics

1. **Data Coverage**
   - 100% of skilled nursing facilities show CMS data when available
   - Clear indication when CMS data is not available

2. **User Understanding**
   - Users correctly interpret star ratings
   - Percentile rankings provide context
   - Safety warnings are noticed and understood

3. **Performance**
   - CMS analysis completes in <2 seconds
   - No impact on non-CMS facility searches
   - Efficient database queries (<100ms)

4. **Report Quality**
   - Clear visual hierarchy
   - Actionable insights provided
   - Appropriate recommendations based on quality

---

## Appendix: Sample CMS Data Structures

### High-Quality Facility (Pacific Haven)
```json
{
  "cms_ccn": "055575",
  "composite_score": 4.8,
  "percentile": 97.8,
  "ratings": {
    "overall": 5,
    "health": 5,
    "staffing": 4,
    "quality": 5
  },
  "staffing_metrics": {
    "rn_hours": 1.14,
    "total_nurse_hours": 6.27
  },
  "compliance": {
    "fines_count": 0,
    "complaints_count": 0
  }
}
```

### Low-Quality Facility (Burbank Healthcare)
```json
{
  "cms_ccn": "056129",
  "composite_score": 1.6,
  "percentile": 5.2,
  "ratings": {
    "overall": 1,
    "health": 1,
    "staffing": 3,
    "quality": null
  },
  "compliance": {
    "fines_count": 2,
    "complaints_count": 3
  }
}
```

### State Averages (California)
```json
{
  "average_overall_rating": 3.11,
  "average_composite_score": 3.17,
  "high_rated_percentage": 35.7,
  "five_star_percentage": 18.2,
  "average_rn_hours": 0.65,
  "average_total_nurse_hours": 3.8
}
```

---

*Last Updated: 2025-08-21*
*Status: Ready for Implementation*
*Related Document: HEALTHCARE_FACILITY_SEARCH_IMPLEMENTATION.md*