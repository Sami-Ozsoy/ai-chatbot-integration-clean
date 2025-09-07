📋 ENHANCED_FACILITY_SEARCH_IMPLEMENTATION.md - Summary

This document is designed to be a complete, zero-context guide that includes:

🔧 Key Features:

1. Step-by-Step Database Testing: Detailed pg-local-raw_data examples for testing all RPC functions before
   implementation
2. 4-Phase Enhancement Plan:

- Phase 1: Enhanced Database Integration (geospatial search, batch operations, progressive search)
- Phase 2: CMS Quality Integration (quality analysis, detailed CMS data extraction)
- Phase 3: Enhanced Tool Interface (flexible search strategies, advanced filters)
- Phase 4: Intelligent Market Enrichment (market intelligence, competitive analysis)

3. Complete Code Examples: Ready-to-implement TypeScript code for each enhancement
4. Comprehensive Testing Strategy: SQL queries, integration scenarios, and performance benchmarks
5. Implementation Checklist: Detailed task breakdown with priorities and dependencies

📊 Expected Outcomes:

- Database Utilization: 95% vs current 30%
- Search Flexibility: Both name-based and location-based discovery
- CMS Quality Integration: Full quality analysis for skilled nursing facilities
- Market Intelligence: 5x more sophisticated enrichment queries
- Performance: Maintained <3 minute total time with better data quality

🎯 Key Improvements:

1. Primary Geospatial Search: Use search_by_location as main search engine vs current name-only approach
2. Progressive Radius Expansion: 5→15→25→50 miles when no results found
3. Batch Operations: Use get_facility_summary vs individual facility detail calls
4. CMS Quality Focus: Detailed analysis for 8,749 skilled nursing facilities with Medicare data
5. Market Intelligence: Competitive analysis, investment opportunities, quality benchmarking

The guide maps directly to your COMPREHENSIVE_SQL_FUNCTION_REFERENCE and provides practical implementation steps that
leverage the full power of your 53,426 facility database while maintaining your proven hybrid approach.

A new engineer can follow this guide sequentially to deliver a significantly more powerful and flexible healthcare
facility search system that better serves users looking for care options.

===

# Enhanced Healthcare Facility Search Implementation Guide

## For New Engineers: Zero-Context Implementation Guide

> **Goal**: Enhance the existing hybrid facility search system to utilize 95% of available database capabilities vs current 30%

---

## Table of Contents

1. [Prerequisites & Context](#prerequisites--context)
2. [Understanding Current Implementation](#understanding-current-implementation)
3. [Database Testing Environment Setup](#database-testing-environment-setup)
4. [Phase 1: Enhanced Database Integration](#phase-1-enhanced-database-integration)
5. [Phase 2: CMS Quality Integration](#phase-2-cms-quality-integration)
6. [Phase 3: Enhanced Tool Interface](#phase-3-enhanced-tool-interface)
7. [Phase 4: Intelligent Market Enrichment](#phase-4-intelligent-market-enrichment)
8. [Testing Strategy](#testing-strategy)
9. [Implementation Checklist](#implementation-checklist)

---

## Prerequisites & Context

### 📚 **Required Reading (Read in this exact order)**:

1. **@DOCS/todos/supabase-usage/HEALTHCARE_FACILITY_SEARCH_IMPLEMENTATION.md** - Main architecture and progress overview
2. **@DOCS/todos/supabase-usage/IMPLEMENTATION_PROGRESS.md** - Technical decisions and current state
3. **@DOCS/todos/supabase-types/schema-specific-client-solution.md** - TypeScript typing solution for schema-specific clients
4. **The COMPREHENSIVE_SQL_FUNCTION_REFERENCE** (provided in user context) - Complete database function catalog

### 🏗️ **Current System Architecture**:

```
User Input → AI Tool → Trigger.dev Tasks → Database + Web Enrichment → Report Generation → PDF
```

**Key Files to Understand**:

- `lib/ai/tools/trigger-report-generation.ts` - Tool interface (✅ Phase 1-3 complete)
- `lib/trigger/facilityLookup.ts` - Database integration (✅ Phase 2 complete, needs enhancement)
- `lib/trigger/deepResearch.ts` - Research pipeline (✅ Phase 3 complete, hybrid approach)
- `lib/trigger/generateReport.ts` - Report generation (⏳ needs CMS integration)

### 🎯 **What We're Building**:

**Current State**: Name-based facility search → Database lookup → Basic web enrichment → Reports
**Enhanced State**: Flexible search strategies → Advanced database utilization → Quality analysis → Intelligent market reports

---

## Understanding Current Implementation

### Current Database Usage (Only 30% of Available Functions):

#### ✅ **Currently Used**:

```typescript
// In facilityLookup.ts
await supabase.rpc('search_area_overview', {...})     // Market context
await supabase.rpc('search_by_name', {...})           // Name-based search
await supabase.rpc('get_facility_details', {...})     // Individual details
await supabase.rpc('compare_facilities', {...})       // Basic comparison
```

#### ❌ **Available But Unused**:

```sql
-- Primary geospatial search (the main search engine)
enriched.search_by_location(params)

-- Batch operations (more efficient)
enriched.get_facility_summary(facility_slugs[])

-- Quality analysis (8,749 facilities with CMS data)
enriched.analyze_cms_rankings(facility_type, state, limit)
enriched.get_facility_cms_data(slug)
enriched.get_facility_google_data(slug)

-- Smart fallbacks
enriched.suggest_nearby_locations(location_type, location_value, state)
```

### Current Search Strategy Limitation:

**Problem**: Current tool requires users to provide facility names

```typescript
// Current approach - user must know facility names
{
  facilities: ["Sunrise Senior Living", "Atria"], // ❌ Users often don't know names
  location: { type: "zip", value: "94087" }
}
```

**Solution**: Enable location-based discovery

```typescript
// Enhanced approach - discover facilities by criteria
{
  location: { type: "zip", value: "94087" },
  filters: {
    facility_type: "assisted_living",
    min_rating: 4.0,
    max_price: 6000,
    has_memory_care: true
  }
}
```

---

## Database Testing Environment Setup

### Using pg-local-raw_data Tool

Before implementing changes, you can test database functions directly:

#### **Testing Basic Functions**:

```sql
-- Test 1: Verify location resolution works
SELECT enriched.get_location_center('zip', '94087');

-- Test 2: Check area overview data structure
SELECT enriched.search_area_overview('zip', '94087', null, 10);

-- Test 3: Test primary geospatial search (currently unused)
SELECT enriched.search_by_location('{
  "location": {"type": "zip", "value": "94087"},
  "radius_miles": 10,
  "filters": {"facility_type": "assisted_living", "min_rating": 3.5},
  "limit": 5
}'::jsonb);

-- Test 4: Check CMS data availability
SELECT enriched.analyze_cms_rankings('skilled_nursing', 'CA', 10);

-- Test 5: Test batch facility summaries (more efficient than individual calls)
SELECT enriched.get_facility_summary(ARRAY[
  'sunrise-senior-living-san-jose-ca-12345',
  'atria-senior-living-sunnyvale-ca-67890'
]);
```

#### **Testing Advanced Scenarios**:

```sql
-- Scenario 1: No results fallback
SELECT enriched.suggest_nearby_locations('zip', '99999', null);

-- Scenario 2: CMS quality deep-dive
SELECT enriched.get_facility_cms_data('skilled-nursing-facility-slug');

-- Scenario 3: Google data extraction
SELECT enriched.get_facility_google_data('assisted-living-facility-slug');

-- Scenario 4: Advanced filtering
SELECT enriched.search_by_location('{
  "location": {"type": "city", "value": "San Francisco", "state": "CA"},
  "radius_miles": 15,
  "filters": {
    "facility_type": "skilled_nursing",
    "has_cms_data": true,
    "min_rating": 3.0,
    "required_services": ["24-hour care", "Memory care"]
  },
  "sort_by": "cms_rating",
  "limit": 10
}'::jsonb);
```

### **Database Schema Understanding**:

Key tables and their purposes:

- `enriched.facilities` - Main facility data (53,426 records)
- CMS data available for 8,749 facilities (skilled nursing)
- Google data available for ~66% of facilities
- PostGIS spatial indexing for location queries

---

## Phase 1: Enhanced Database Integration

### **Goal**: Implement flexible search strategies and optimize database utilization

### **Task 1.1: Add Primary Geospatial Search**

#### **File**: `lib/trigger/facilityLookup.ts` (add new task)

```typescript
// Add this new task alongside existing ones
export const searchByLocation = task({
  id: "search-by-location",
  run: async (payload: {
    location: LocationInput;
    radius_miles?: number;
    filters?: {
      facility_type?:
        | "assisted_living"
        | "skilled_nursing"
        | "memory_care"
        | "independent_living";
      min_rating?: number;
      max_price?: number;
      min_price?: number;
      has_memory_care?: boolean;
      is_pet_friendly?: boolean;
      has_cms_data?: boolean;
      required_amenities?: string[];
      required_services?: string[];
    };
    sort_by?: "distance" | "rating" | "price" | "cms_rating";
    limit?: number;
    offset?: number;
  }) => {
    const supabase = createSupabaseClient();

    try {
      console.log("🌍 Executing geospatial search...");

      // Build search parameters
      const searchParams = {
        location: payload.location,
        radius_miles: payload.radius_miles || 10,
        filters: payload.filters || {},
        sort_by: payload.sort_by || "distance",
        limit: payload.limit || 20,
        offset: payload.offset || 0,
      };

      const { data, error } = await supabase.rpc("search_by_location", {
        p_params: searchParams,
      });

      if (error) throw error;

      console.log(`✅ Found ${data.metadata.total_results} facilities`);

      return {
        success: true,
        searchResults: data.facilities,
        metadata: data.metadata,
        totalResults: data.metadata.total_results,
      };
    } catch (error) {
      console.error("❌ Geospatial search failed:", error);

      // Implement fallback to nearby suggestions
      const fallback = await supabase.rpc("suggest_nearby_locations", {
        p_location_type: payload.location.type,
        p_location_value: payload.location.value,
        p_state: payload.location.state,
      });

      return {
        success: false,
        error: error.message,
        suggestions: fallback.data?.suggestions || [],
      };
    }
  },
});
```

### **Task 1.2: Optimize Batch Operations**

#### **File**: `lib/trigger/facilityLookup.ts` (enhance existing)

```typescript
// Add efficient batch summary task
export const getBatchFacilitySummaries = task({
  id: "get-batch-facility-summaries",
  run: async (payload: { facility_slugs: string[] }) => {
    const supabase = createSupabaseClient();

    try {
      // Use optimized batch function instead of individual calls
      const { data, error } = await supabase.rpc("get_facility_summary", {
        facility_slugs: payload.facility_slugs,
      });

      if (error) throw error;

      console.log(`✅ Retrieved summaries for ${data.count} facilities`);

      return {
        success: true,
        summaries: data.summaries,
        count: data.count,
      };
    } catch (error) {
      console.error("❌ Batch summary failed:", error);
      return {
        success: false,
        error: error.message,
        summaries: [],
      };
    }
  },
});
```

### **Task 1.3: Progressive Search Strategy**

#### **File**: `lib/trigger/facilityLookup.ts` (enhance main task)

```typescript
// Enhance existing facilityLookup task with progressive search
export const enhancedFacilityLookup = task({
  id: "enhanced-facility-lookup",
  run: async (payload: {
    // Support both name-based and location-based search
    searchStrategy: "name_based" | "location_based";
    facilityNames?: string[]; // For name-based search
    location: LocationInput;
    searchParams?: any; // For location-based search
  }) => {
    const supabase = createSupabaseClient();
    const results = {
      /* ... */
    };

    try {
      if (payload.searchStrategy === "name_based" && payload.facilityNames) {
        // Use existing name-based search logic
        console.log("🔤 Using name-based search strategy");
        // ... existing implementation
      } else if (payload.searchStrategy === "location_based") {
        // Use new geospatial search
        console.log("🌍 Using location-based search strategy");

        const searchResult = await searchByLocation.triggerAndWait({
          location: payload.location,
          ...payload.searchParams,
        });

        if (searchResult.ok && searchResult.output.success) {
          results.searchedFacilities = searchResult.output.searchResults.map(
            (facility) => ({
              searched_name: `Location search result`,
              found: true,
              facility: facility,
              match_confidence: 1.0, // Location-based searches are always relevant
              search_strategy: "location_based",
            })
          );

          // Get batch summaries for comparison efficiency
          const slugs = searchResult.output.searchResults.map((f) => f.slug);
          const summaries = await getBatchFacilitySummaries.triggerAndWait({
            facility_slugs: slugs,
          });

          if (summaries.ok) {
            results.facilitySummaries = summaries.output.summaries;
          }
        }
      }

      // Progressive radius expansion if no results
      if (results.searchedFacilities.length === 0) {
        console.log("📍 No results found, trying progressive expansion...");

        for (const radius of [15, 25, 50]) {
          const expandedSearch = await searchByLocation.triggerAndWait({
            location: payload.location,
            radius_miles: radius,
            limit: 10,
          });

          if (
            expandedSearch.ok &&
            expandedSearch.output.success &&
            expandedSearch.output.searchResults.length > 0
          ) {
            console.log(`✅ Found results with ${radius} mile radius`);
            results.searchedFacilities =
              expandedSearch.output.searchResults.map((facility) => ({
                searched_name: `Expanded search (${radius} miles)`,
                found: true,
                facility: facility,
                match_confidence: 0.8 - (radius - 10) * 0.05, // Lower confidence for expanded searches
              }));
            break;
          }
        }
      }

      return {
        success: true,
        ...results,
      };
    } catch (error) {
      console.error("💥 Enhanced facility lookup failed:", error);
      return {
        success: false,
        error: error.message,
        ...results,
      };
    }
  },
});
```

---

## Phase 2: CMS Quality Integration

### **Goal**: Add sophisticated quality analysis for skilled nursing facilities

### **Task 2.1: CMS Quality Analysis**

#### **File**: `lib/trigger/cmsAnalysis.ts` (create new file)

```typescript
import { task } from "@trigger.dev/sdk/v3";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../ai/supabase/database.types";

// Create schema-specific client (see schema-specific-client-solution.md)
const createSupabaseClient = () => {
  return createClient<Database["enriched"]>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
};

export const analyzeCMSQuality = task({
  id: "analyze-cms-quality",
  run: async (payload: {
    facility_type?: "skilled_nursing";
    state?: string;
    location?: {
      type: "zip" | "city";
      value: string;
      state?: string;
    };
    limit?: number;
  }) => {
    const supabase = createSupabaseClient();

    try {
      console.log("📊 Analyzing CMS quality data...");

      // Get CMS rankings for context
      const { data: rankings, error: rankingsError } = await supabase.rpc(
        "analyze_cms_rankings",
        {
          p_facility_type: payload.facility_type || "skilled_nursing",
          p_state: payload.state || null,
          p_limit: payload.limit || 50,
        }
      );

      if (rankingsError) throw rankingsError;

      console.log(
        `✅ Analyzed ${rankings.metadata.total_analyzed} CMS facilities`
      );

      // If location provided, filter to nearby facilities
      let localFacilities = [];
      if (payload.location) {
        const { data: locationSearch, error: locationError } =
          await supabase.rpc("search_by_location", {
            p_params: {
              location: payload.location,
              radius_miles: 25,
              filters: {
                facility_type: payload.facility_type || "skilled_nursing",
                has_cms_data: true,
              },
              sort_by: "cms_rating",
              limit: 20,
            },
          });

        if (!locationError && locationSearch) {
          localFacilities = locationSearch.facilities;
          console.log(
            `✅ Found ${localFacilities.length} local CMS facilities`
          );
        }
      }

      return {
        success: true,
        cmsAnalysis: {
          regionalRankings: rankings.top_facilities,
          qualityMetrics: rankings.metadata,
          localFacilities: localFacilities,
          qualityDistribution: calculateQualityDistribution(
            rankings.top_facilities
          ),
          averageScores: {
            overall: rankings.metadata.average_overall_rating,
            composite: rankings.metadata.average_composite_score,
          },
        },
      };
    } catch (error) {
      console.error("❌ CMS analysis failed:", error);
      return {
        success: false,
        error: error.message,
        cmsAnalysis: null,
      };
    }
  },
});

// Helper function for quality distribution analysis
function calculateQualityDistribution(facilities: any[]) {
  const distribution = {
    five_star: 0,
    four_star: 0,
    three_star: 0,
    two_star: 0,
    one_star: 0,
  };

  facilities.forEach((facility) => {
    const rating = facility.ratings?.overall || 0;
    if (rating === 5) distribution.five_star++;
    else if (rating === 4) distribution.four_star++;
    else if (rating === 3) distribution.three_star++;
    else if (rating === 2) distribution.two_star++;
    else if (rating === 1) distribution.one_star++;
  });

  return distribution;
}

export const getDetailedCMSData = task({
  id: "get-detailed-cms-data",
  run: async (payload: { facility_slugs: string[] }) => {
    const supabase = createSupabaseClient();
    const cmsData = [];

    try {
      console.log(
        `📋 Fetching detailed CMS data for ${payload.facility_slugs.length} facilities`
      );

      for (const slug of payload.facility_slugs) {
        try {
          const { data, error } = await supabase.rpc("get_facility_cms_data", {
            p_slug: slug,
          });

          if (!error && data && !data.error) {
            cmsData.push({
              slug: slug,
              cmsData: data,
              hasData: true,
            });
            console.log(`✅ CMS data retrieved for ${slug}`);
          } else {
            cmsData.push({
              slug: slug,
              cmsData: null,
              hasData: false,
              reason: data?.error || "No CMS data available",
            });
            console.log(`ℹ️ No CMS data for ${slug}`);
          }
        } catch (facilityError) {
          console.warn(
            `⚠️ Error fetching CMS data for ${slug}:`,
            facilityError
          );
          cmsData.push({
            slug: slug,
            cmsData: null,
            hasData: false,
            error: facilityError.message,
          });
        }
      }

      return {
        success: true,
        facilityCMSData: cmsData,
        summary: {
          total_requested: payload.facility_slugs.length,
          with_cms_data: cmsData.filter((f) => f.hasData).length,
          without_cms_data: cmsData.filter((f) => !f.hasData).length,
        },
      };
    } catch (error) {
      console.error("❌ Detailed CMS data fetch failed:", error);
      return {
        success: false,
        error: error.message,
        facilityCMSData: cmsData,
      };
    }
  },
});
```

### **Task 2.2: Integrate CMS Analysis into Main Pipeline**

#### **File**: `lib/trigger/deepResearch.ts` (enhance existing)

```typescript
// Add this import
import { analyzeCMSQuality, getDetailedCMSData } from "./cmsAnalysis";

// Enhance the executeFacilityLookup function
const executeFacilityLookup = async (research: Research, payload: any) => {
  // ... existing code ...

  try {
    // ... existing facility search logic ...

    // NEW: Add CMS quality analysis for skilled nursing facilities
    const skilledNursingFacilities = research.facilityData.filter(
      (facility) =>
        facility.facility_type === "skilled_nursing" ||
        facility.basic_info?.type === "skilled_nursing"
    );

    if (skilledNursingFacilities.length > 0) {
      console.log(
        `📊 Found ${skilledNursingFacilities.length} skilled nursing facilities, analyzing CMS quality...`
      );

      const statusUpdate = {
        progress: 12,
        label: "Analyzing CMS quality data...",
      };
      metadata.parent.set("status", statusUpdate);

      // Get regional CMS analysis for context
      const cmsAnalysis = await analyzeCMSQuality.triggerAndWait({
        facility_type: "skilled_nursing",
        state: payload.location.state,
        location: payload.location,
        limit: 50,
      });

      if (cmsAnalysis.ok) {
        research.cmsQualityContext = cmsAnalysis.output.cmsAnalysis;
        console.log("✅ CMS regional analysis complete");
      }

      // Get detailed CMS data for found facilities
      const skilledNursingSlugs = skilledNursingFacilities
        .map((f) => f.basic_info?.slug || f.slug)
        .filter(Boolean);

      if (skilledNursingSlugs.length > 0) {
        const detailedCMS = await getDetailedCMSData.triggerAndWait({
          facility_slugs: skilledNursingSlugs,
        });

        if (detailedCMS.ok) {
          research.facilityCMSDetails = detailedCMS.output.facilityCMSData;
          console.log(
            `✅ Detailed CMS data for ${detailedCMS.output.summary.with_cms_data} facilities`
          );
        }
      }
    }

    const statusUpdate = {
      progress: 15,
      label: `Found ${research.facilityData.length} facilities${
        skilledNursingFacilities.length > 0 ? " with CMS analysis" : ""
      }`,
    };
    metadata.parent.set("status", statusUpdate);
  } catch (error) {
    // ... existing error handling ...
  }
};
```

### **Task 2.3: Update Research Data Structure**

#### **File**: `lib/trigger/deepResearch.ts` (update Research type)

```typescript
type Research = {
  query: string;
  facilities: string[];
  location: {
    type: "zip" | "city";
    value: string;
    state?: string;
  };
  userPreferences: {
    budget: { min: number; max: number };
    careType: string;
    priorities: string[];
  };

  // Database results
  facilityData: any[];
  comparisonMatrix: any;
  areaContext: any;

  // NEW: CMS quality data
  cmsQualityContext?: {
    regionalRankings: any[];
    qualityMetrics: any;
    localFacilities: any[];
    qualityDistribution: any;
    averageScores: any;
  };
  facilityCMSDetails?: Array<{
    slug: string;
    cmsData: any;
    hasData: boolean;
    reason?: string;
    error?: string;
  }>;

  // Web enrichment results
  searchResults: SearchResult[];
  enrichmentData: {
    currentNews: any[];
    regulatoryUpdates: any[];
    marketInsights: any[];
    alternativeOptions: any[];
    // NEW: CMS-specific enrichment
    cmsQualityNews: any[];
    regulatoryChanges: any[];
  };

  // ... rest unchanged
};
```

---

## Phase 3: Enhanced Tool Interface

### **Goal**: Support flexible search strategies in the tool interface

### **Task 3.1: Update Tool Schema**

#### **File**: `lib/ai/tools/trigger-report-generation.ts` (enhance existing)

```typescript
export const triggerReportGeneration = tool({
  description:
    "Generate comprehensive healthcare facility comparison reports with flexible search strategies: name-based search for known facilities or location-based discovery for finding options by criteria.",
  inputSchema: z.object({
    // NEW: Search strategy selection
    searchStrategy: z
      .enum(["name_based", "location_based"])
      .default("location_based")
      .describe(
        "Search approach: name_based for specific facilities, location_based for discovery by criteria"
      ),

    // Modified: Now optional for location-based search
    facilities: z
      .array(z.string())
      .min(0)
      .max(5)
      .optional()
      .describe(
        "Names of specific facilities to search (required for name_based strategy)"
      ),

    location: z
      .object({
        type: z.enum(["zip", "city"]).describe("Type of location identifier"),
        value: z
          .string()
          .describe('ZIP code (e.g., "94087") or city name (e.g., "San Jose")'),
        state: z
          .string()
          .length(2)
          .optional()
          .describe("Two-letter state code (required for city searches)"),
      })
      .describe("Location context for search"),

    // NEW: Advanced search filters (for location-based strategy)
    searchFilters: z
      .object({
        facility_type: z
          .enum([
            "assisted_living",
            "skilled_nursing",
            "memory_care",
            "independent_living",
          ])
          .optional(),
        min_rating: z
          .number()
          .min(1)
          .max(5)
          .optional()
          .describe("Minimum Google rating (1.0-5.0)"),
        max_price: z.number().optional().describe("Maximum monthly price"),
        min_price: z.number().optional().describe("Minimum monthly price"),
        has_memory_care: z
          .boolean()
          .optional()
          .describe("Must offer memory care services"),
        is_pet_friendly: z.boolean().optional().describe("Must allow pets"),
        has_cms_data: z
          .boolean()
          .optional()
          .describe("Must have Medicare/Medicaid quality data"),
        required_amenities: z
          .array(z.string())
          .optional()
          .describe("Must have these amenities"),
        required_services: z
          .array(z.string())
          .optional()
          .describe("Must provide these services"),
        sort_by: z
          .enum(["distance", "rating", "price", "cms_rating"])
          .default("distance")
          .describe("How to sort results"),
        limit: z
          .number()
          .min(1)
          .max(50)
          .default(20)
          .describe("Maximum number of facilities to analyze"),
      })
      .optional()
      .describe("Advanced search criteria (for location_based strategy)"),

    reportType: z
      .enum(["comparison", "research", "market-analysis"])
      .default("comparison"),
    conversationId: z.string().optional(),

    // Enhanced preferences
    preferences: z
      .object({
        careType: z
          .enum([
            "assisted_living",
            "skilled_nursing",
            "memory_care",
            "independent_living",
          ])
          .optional(),
        budget: z
          .object({
            min: z.number().optional(),
            max: z.number().optional(),
          })
          .optional(),
        priorities: z
          .array(z.string())
          .optional()
          .describe(
            'Key priorities (e.g., ["quality", "proximity", "specialized-care", "cost"])'
          ),
        // NEW: CMS quality focus
        emphasize_cms_quality: z
          .boolean()
          .default(false)
          .describe(
            "Prioritize CMS quality metrics in analysis (for skilled nursing)"
          ),
      })
      .optional(),
  }),

  execute: async ({
    searchStrategy,
    facilities,
    location,
    searchFilters,
    reportType,
    conversationId,
    preferences,
  }) => {
    // Input validation
    if (
      searchStrategy === "name_based" &&
      (!facilities || facilities.length === 0)
    ) {
      throw new Error(
        "name_based search strategy requires at least one facility name"
      );
    }

    if (searchStrategy === "location_based" && !searchFilters?.facility_type) {
      // Set default filters for location-based search
      searchFilters = {
        facility_type: preferences?.careType || "assisted_living",
        min_rating: 3.0,
        sort_by: "rating",
        limit: 20,
        ...searchFilters,
      };
    }

    // ... rest of implementation using enhanced facility lookup
    const handle = await tasks.trigger("deep-research", {
      prompt: buildSearchPrompt(
        searchStrategy,
        facilities,
        location,
        searchFilters
      ),
      conversationId: conversationId || reportId,

      // NEW: Enhanced parameters
      searchStrategy: searchStrategy,
      facilities: facilities || [],
      location: location,
      searchFilters: searchFilters,
      userPreferences: {
        budget: {
          min: preferences?.budget?.min || 0,
          max: preferences?.budget?.max || 1000000,
        },
        careType:
          preferences?.careType ||
          searchFilters?.facility_type ||
          "assisted_living",
        priorities: preferences?.priorities || ["quality", "proximity", "cost"],
        emphasizeCMSQuality: preferences?.emphasize_cms_quality || false,
      },
    });

    // ... rest of implementation
  },
});

function buildSearchPrompt(
  strategy: string,
  facilities?: string[],
  location?: any,
  filters?: any
): string {
  if (strategy === "name_based") {
    return `Healthcare facility research for specific facilities: ${facilities?.join(
      ", "
    )} in ${location.value}${location.state ? `, ${location.state}` : ""}`;
  } else {
    const filterDesc = filters
      ? Object.entries(filters)
          .filter(([key, value]) => value !== undefined && value !== null)
          .map(([key, value]) => `${key}: ${value}`)
          .join(", ")
      : "";

    return `Healthcare facility discovery in ${location.value}${
      location.state ? `, ${location.state}` : ""
    } with criteria: ${filterDesc}`;
  }
}
```

### **Task 3.2: Update Deep Research Pipeline**

#### **File**: `lib/trigger/deepResearch.ts` (update payload handling)

```typescript
export const deepResearch = task({
  id: "deep-research-helper",
  run: async (payload: {
    prompt: string;
    // NEW: Enhanced search parameters
    searchStrategy: "name_based" | "location_based";
    facilities: string[];
    location: {
      type: "zip" | "city";
      value: string;
      state?: string;
    };
    searchFilters?: any;
    userPreferences: {
      budget: { min: number; max: number };
      careType: string;
      priorities: string[];
      emphasizeCMSQuality: boolean;
    };
  }) => {
    const researchStartTime = new Date();

    // ... initialize research object ...

    try {
      // Step 1: Enhanced facility lookup with strategy selection
      await executeFacilityLookup(research, payload);

      // Step 2: Execute enrichment with CMS focus if needed
      await executeEnrichmentResearch(research, payload);

      // Step 3: Finalize with quality analysis
      await finalizeResearchData(research, researchStartTime);
    } catch (error) {
      // ... error handling
    }

    return research;
  },
});

// Update executeFacilityLookup to handle different strategies
const executeFacilityLookup = async (research: Research, payload: any) => {
  const statusUpdate = {
    progress: 2,
    label: `Executing ${payload.searchStrategy} search...`,
  };
  metadata.parent.set("status", statusUpdate);

  try {
    if (payload.searchStrategy === "name_based") {
      // Use existing name-based search logic
      console.log("🔤 Using name-based search strategy");

      const facilityLookupResult = await facilityLookup.triggerAndWait({
        facilityNames: payload.facilities,
        location: payload.location,
        careType: payload.userPreferences.careType as any,
        maxPrice: payload.userPreferences.budget.max,
        limit: 5,
      });

      // ... existing logic for processing results
    } else if (payload.searchStrategy === "location_based") {
      // Use new enhanced location-based search
      console.log("🌍 Using location-based search strategy");

      const enhancedResult = await enhancedFacilityLookup.triggerAndWait({
        searchStrategy: "location_based",
        location: payload.location,
        searchParams: {
          radius_miles: 15,
          filters: payload.searchFilters,
          sort_by: payload.searchFilters?.sort_by || "distance",
          limit: payload.searchFilters?.limit || 20,
        },
      });

      if (enhancedResult.ok && enhancedResult.output.success) {
        research.facilityData = enhancedResult.output.searchedFacilities
          .filter((r: any) => r.found)
          .map((r: any) => r.facility);
        research.comparisonMatrix = enhancedResult.output.comparisonMatrix;
        research.areaContext = enhancedResult.output.areaOverview;
      }
    }

    // ... rest of CMS integration logic from Phase 2
  } catch (error) {
    // ... error handling
  }
};
```

---

## Phase 4: Intelligent Market Enrichment

### **Goal**: Generate sophisticated market intelligence queries based on database findings

### **Task 4.1: Enhanced Enrichment Strategy**

#### **File**: `lib/trigger/deepResearch.ts` (enhance enrichment)

```typescript
const executeEnrichmentResearch = async (research: Research, payload: any) => {
  // ... existing setup ...

  const enrichmentQueries: string[] = [];
  const locationStr = `${payload.location.value}${
    payload.location.state ? ` ${payload.location.state}` : ""
  }`;

  // 1. Facility-specific queries (enhanced)
  if (research.facilityData.length > 0) {
    for (const facility of research.facilityData) {
      const facilityName =
        facility.basic_info?.name || facility.facility_name || "";
      if (facilityName) {
        enrichmentQueries.push(
          `"${facilityName}" recent reviews complaints ${new Date().getFullYear()}`,
          `"${facilityName}" state inspection reports`,
          // NEW: Quality-focused queries
          `"${facilityName}" CMS rating Medicare quality`,
          `"${facilityName}" family satisfaction complaints`
        );
      }
    }
  }

  // 2. Market intelligence queries (NEW)
  if (research.cmsQualityContext) {
    const avgQuality = research.cmsQualityContext.averageScores.overall;
    enrichmentQueries.push(
      `${locationStr} nursing home quality comparison state rankings`,
      `Medicare ${locationStr} skilled nursing facility ratings trends`,
      `${locationStr} senior care quality improvement initiatives`
    );

    // Low-quality facility alerts
    const lowQualityCount =
      research.cmsQualityContext.qualityDistribution.one_star +
      research.cmsQualityContext.qualityDistribution.two_star;
    if (lowQualityCount > 0) {
      enrichmentQueries.push(
        `${locationStr} nursing home violations citations ${new Date().getFullYear()}`,
        `${locationStr} senior care facility closures quality issues`
      );
    }
  }

  // 3. Competitive analysis queries (NEW)
  if (research.facilityData.length >= 2) {
    const facilityTypes = [
      ...new Set(research.facilityData.map((f) => f.facility_type)),
    ];
    enrichmentQueries.push(
      `${locationStr} ${facilityTypes[0]} market competition analysis`,
      `${locationStr} senior care pricing trends ${new Date().getFullYear()}`,
      `${locationStr} senior living occupancy rates market analysis`
    );
  }

  // 4. Regulatory and market trend queries (enhanced)
  enrichmentQueries.push(
    `${locationStr} senior care regulations ${new Date().getFullYear()}`,
    `${payload.userPreferences.careType.replace(
      "_",
      " "
    )} cost trends ${locationStr}`,
    // NEW: Market development queries
    `${locationStr} senior living development projects ${new Date().getFullYear()}`,
    `${locationStr} healthcare workforce shortages senior care`
  );

  // 5. Investment and market opportunity queries (NEW)
  if (research.areaContext?.summary?.total_facilities < 20) {
    enrichmentQueries.push(
      `${locationStr} senior care market underserved areas`,
      `${locationStr} aging population demographics senior housing demand`
    );
  }

  // ... existing search execution logic with enhanced categorization ...

  // Enhanced categorization
  for (const searchResult of searchResults) {
    // ... existing categorization logic ...

    // NEW: Enhanced categorization
    if (
      query.includes("CMS rating") ||
      query.includes("quality comparison") ||
      query.includes("citations")
    ) {
      research.enrichmentData.cmsQualityNews.push(searchResult);
    } else if (
      query.includes("regulations") ||
      query.includes("Medicare") ||
      query.includes("workforce")
    ) {
      research.enrichmentData.regulatoryChanges.push(searchResult);
    }
    // ... rest of categorization
  }
};
```

### **Task 4.2: Market Intelligence Insights Generation**

#### **File**: `lib/trigger/deepResearch.ts` (enhance insights)

```typescript
const enhanceResearchData = async (research: Research): Promise<Research> => {
  const {
    object: { insights },
  } = await generateObject({
    model: mainModel,
    prompt: `Analyze comprehensive healthcare facility research data and generate market intelligence insights.

Research Data:
- Total Facilities Found: ${research.summary.totalFacilities}
- Search Strategy: ${research.searchStrategy || "name_based"}
- Location: ${research.summary.locationSummary}
- Care Type: ${research.summary.careTypeSummary}
- Budget Range: ${research.summary.budgetRange}

Database Intelligence:
${
  research.areaContext
    ? `
- Market Size: ${
        research.areaContext.summary?.total_facilities || 0
      } facilities in area
- Average Rating: ${research.areaContext.summary?.avg_google_rating || "N/A"}
- Price Ranges: ${JSON.stringify(research.areaContext.price_ranges || {})}
- Key Features: ${JSON.stringify(research.areaContext.features || {})}
`
    : ""
}

CMS Quality Context:
${
  research.cmsQualityContext
    ? `
- Regional Quality Average: ${
        research.cmsQualityContext.averageScores?.overall || "N/A"
      }
- Quality Distribution: ${JSON.stringify(
        research.cmsQualityContext.qualityDistribution
      )}
- Top Facilities in Area: ${
        research.cmsQualityContext.localFacilities?.length || 0
      }
`
    : "No CMS data available for this search"
}

Facility Details:
${
  research.facilityCMSDetails
    ? `
- Facilities with CMS Data: ${
        research.facilityCMSDetails.filter((f) => f.hasData).length
      }
- Facilities without CMS Data: ${
        research.facilityCMSDetails.filter((f) => !f.hasData).length
      }
`
    : ""
}

Web Intelligence:
- Current News Items: ${research.enrichmentData.currentNews?.length || 0}
- Regulatory Updates: ${research.enrichmentData.regulatoryUpdates?.length || 0}
- Market Insights: ${research.enrichmentData.marketInsights?.length || 0}
- CMS Quality News: ${research.enrichmentData.cmsQualityNews?.length || 0}

Generate comprehensive insights including:
1. Market positioning analysis
2. Quality benchmarking insights  
3. Investment/opportunity assessment
4. Risk factors and regulatory considerations
5. Competitive landscape analysis`,

    schema: z.object({
      insights: z.object({
        marketPositioning: z
          .array(z.string())
          .describe("How this market compares regionally"),
        qualityBenchmarks: z
          .array(z.string())
          .describe("Quality analysis vs regional/national averages"),
        investmentOpportunities: z
          .array(z.string())
          .describe("Market gaps and opportunities"),
        riskFactors: z
          .array(z.string())
          .describe("Quality, regulatory, and market risks"),
        competitiveLandscape: z
          .array(z.string())
          .describe("Market competition and positioning"),
        keyFindings: z.array(z.string()).describe("Most important discoveries"),
        recommendations: z.array(z.string()).describe("Actionable next steps"),
      }),
    }),
  });

  if (insights?.marketPositioning) {
    research.insights = {
      keyFindings: insights.keyFindings || [],
      recommendations: insights.recommendations || [],
      keyDifferentiators: [], // Will be populated from facility comparison
      costAnalysis: "", // Will be populated from pricing data
      qualityMetrics: insights.qualityBenchmarks || [],
      riskFactors: insights.riskFactors || [],
      // NEW: Market intelligence
      marketPositioning: insights.marketPositioning || [],
      investmentOpportunities: insights.investmentOpportunities || [],
      competitiveLandscape: insights.competitiveLandscape || [],
    };
  }

  return research;
};
```

---

## Testing Strategy

### **Comprehensive Testing Approach**

#### **Phase 1 Testing**: Database Integration

```sql
-- Test 1: Verify geospatial search works with filters
SELECT enriched.search_by_location('{
  "location": {"type": "zip", "value": "94087"},
  "radius_miles": 15,
  "filters": {
    "facility_type": "assisted_living",
    "min_rating": 3.5,
    "has_memory_care": true
  },
  "sort_by": "rating",
  "limit": 10
}'::jsonb);

-- Test 2: Progressive radius expansion
SELECT enriched.search_by_location('{
  "location": {"type": "zip", "value": "99999"},
  "radius_miles": 50,
  "limit": 5
}'::jsonb);

-- Test 3: Batch facility summaries efficiency
SELECT enriched.get_facility_summary(ARRAY[
  'facility-slug-1',
  'facility-slug-2',
  'facility-slug-3'
]);
```

#### **Phase 2 Testing**: CMS Integration

```sql
-- Test 4: CMS quality analysis
SELECT enriched.analyze_cms_rankings('skilled_nursing', 'CA', 25);

-- Test 5: Detailed CMS data
SELECT enriched.get_facility_cms_data('skilled-nursing-facility-slug');

-- Test 6: Compare CMS vs non-CMS facilities
SELECT
  has_cms_data,
  COUNT(*) as facility_count,
  AVG((google->>'rating')::numeric) as avg_google_rating
FROM enriched.facilities
WHERE facility_type = 'skilled_nursing'
  AND address_state = 'CA'
GROUP BY has_cms_data;
```

#### **Integration Testing Scenarios**

1. **Name-Based Search Flow**:

   ```typescript
   // Test known facilities
   await triggerReportGeneration({
     searchStrategy: "name_based",
     facilities: ["Sunrise Senior Living", "Atria"],
     location: { type: "zip", value: "94087" },
   });
   ```

2. **Location-Based Discovery Flow**:

   ```typescript
   // Test discovery by criteria
   await triggerReportGeneration({
     searchStrategy: "location_based",
     location: { type: "city", value: "San Francisco", state: "CA" },
     searchFilters: {
       facility_type: "skilled_nursing",
       min_rating: 4.0,
       has_cms_data: true,
       sort_by: "cms_rating",
     },
   });
   ```

3. **Mixed Facility Types**:
   ```typescript
   // Test both assisted living and skilled nursing
   await triggerReportGeneration({
     searchStrategy: "location_based",
     location: { type: "zip", value: "10001" },
     searchFilters: {
       min_rating: 3.0,
       sort_by: "rating",
       limit: 20,
     },
   });
   ```

### **Quality Assurance Checklist**

- [ ] **Database functions return expected data structures**
- [ ] **Progressive radius expansion works when no results found**
- [ ] **CMS analysis triggered for skilled nursing facilities**
- [ ] **Batch operations more efficient than individual calls**
- [ ] **Enrichment queries include market intelligence topics**
- [ ] **Quality distribution analysis accurate**
- [ ] **Tool supports both search strategies**
- [ ] **Error handling graceful for missing data**
- [ ] **Report generation includes CMS quality sections**
- [ ] **Performance within acceptable limits (< 3 minutes total)**

---

## Implementation Checklist

### **Phase 1: Enhanced Database Integration** ⏳

#### **Database Tasks**:

- [ ] Add `searchByLocation` task to `facilityLookup.ts`
- [ ] Add `getBatchFacilitySummaries` task to `facilityLookup.ts`
- [ ] Add `enhancedFacilityLookup` task with progressive search
- [ ] Update exports in `lib/trigger/index.ts`
- [ ] Test geospatial search with various filters using pg-local-raw_data
- [ ] Test progressive radius expansion with remote ZIP codes
- [ ] Test batch summary efficiency vs individual calls

#### **Integration Tasks**:

- [ ] Update `deepResearch.ts` to handle location-based search
- [ ] Update Research type to include search strategy
- [ ] Add fallback logic using `suggest_nearby_locations`
- [ ] Test end-to-end location-based search flow

### **Phase 2: CMS Quality Integration** ⏳

#### **CMS Analysis Tasks**:

- [ ] Create `lib/trigger/cmsAnalysis.ts` with quality analysis tasks
- [ ] Add `analyzeCMSQuality` task for regional analysis
- [ ] Add `getDetailedCMSData` task for facility-specific data
- [ ] Update exports in `lib/trigger/index.ts`
- [ ] Test CMS ranking analysis using pg-local-raw_data
- [ ] Test detailed CMS data extraction for sample facilities

#### **Integration Tasks**:

- [ ] Update Research type to include CMS data fields
- [ ] Integrate CMS analysis into `executeFacilityLookup`
- [ ] Add CMS-specific enrichment query generation
- [ ] Update progress tracking for CMS analysis phase
- [ ] Test skilled nursing facility detection and analysis

### **Phase 3: Enhanced Tool Interface** ⏳

#### **Tool Enhancement Tasks**:

- [ ] Update tool schema in `trigger-report-generation.ts`
- [ ] Add search strategy selection parameter
- [ ] Add advanced search filters parameter
- [ ] Update tool validation logic for strategy-specific requirements
- [ ] Add search prompt generation based on strategy

#### **Pipeline Updates**:

- [ ] Update `deepResearch.ts` payload handling
- [ ] Update `executeFacilityLookup` for strategy routing
- [ ] Test name-based search backward compatibility
- [ ] Test location-based search with various filter combinations

### **Phase 4: Intelligent Market Enrichment** ⏳

#### **Enrichment Enhancement**:

- [ ] Update `executeEnrichmentResearch` with market intelligence queries
- [ ] Add CMS-specific enrichment categorization
- [ ] Add competitive analysis query generation
- [ ] Add market opportunity query generation
- [ ] Update enrichment data structure in Research type

#### **Insights Enhancement**:

- [ ] Update `enhanceResearchData` with market intelligence prompts
- [ ] Add market positioning analysis
- [ ] Add investment opportunity assessment
- [ ] Add competitive landscape analysis
- [ ] Update insights data structure in Research type

### **Testing & Validation** ⏳

#### **Unit Testing**:

- [ ] Test all new database RPC function calls
- [ ] Test CMS quality analysis functions
- [ ] Test batch operations vs individual operations
- [ ] Test progressive radius expansion logic
- [ ] Test enrichment query generation for different scenarios

#### **Integration Testing**:

- [ ] Test complete name-based search flow
- [ ] Test complete location-based search flow
- [ ] Test mixed facility type analysis
- [ ] Test CMS quality integration for skilled nursing
- [ ] Test error handling and fallback scenarios

#### **Performance Testing**:

- [ ] Measure database query response times
- [ ] Compare batch vs individual operation performance
- [ ] Test large result set handling (50+ facilities)
- [ ] Verify total pipeline time under 3 minutes
- [ ] Test memory usage with large datasets

### **Documentation Updates**:

- [ ] Update HEALTHCARE_FACILITY_SEARCH_IMPLEMENTATION.md progress
- [ ] Update IMPLEMENTATION_PROGRESS.md with new capabilities
- [ ] Document new RPC function usage patterns
- [ ] Update API documentation for enhanced tool interface
- [ ] Create troubleshooting guide for common issues

---

## Success Metrics

### **Quantitative Goals**:

- **Database Utilization**: 95% of available RPC functions vs current 30%
- **Search Success Rate**: >90% of searches return relevant results
- **CMS Integration Coverage**: 100% of skilled nursing facilities analyzed for quality
- **Performance**: Total pipeline time <3 minutes (vs current ~2 minutes)
- **Market Intelligence**: 5x more sophisticated enrichment queries

### **Qualitative Goals**:

- **Search Flexibility**: Support both name-based and location-based discovery
- **Quality Focus**: CMS quality prominently featured in skilled nursing reports
- **Market Intelligence**: Reports include competitive analysis and opportunities
- **User Experience**: Clear guidance on search strategy selection
- **Error Resilience**: Graceful handling of missing data and edge cases

### **Implementation Timeline**:

- **Phase 1**: 2-3 days (database integration foundation)
- **Phase 2**: 2-3 days (CMS quality analysis)
- **Phase 3**: 1-2 days (tool interface enhancement)
- **Phase 4**: 2-3 days (market intelligence enrichment)
- **Testing & Polish**: 1-2 days
- **Total**: 8-13 days for complete implementation

This comprehensive guide provides everything a new engineer needs to enhance the healthcare facility search system from 40% to 95% capability utilization while maintaining the proven hybrid database + web enrichment approach.
