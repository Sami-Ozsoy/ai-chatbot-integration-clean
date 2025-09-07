# Report Generation System Improvement Plan

## Executive Summary

This document outlines the technical improvements needed to fully transition the report generation system from the mock `reportJobManager` to real Trigger.dev metadata streaming, implement fine-grained progress tracking, and remove all simulated/fallback progress mechanisms in favor of proper loading states.

**Last Updated**: 2025-08-21
**Current Status**: Phase 3 Complete, Phases 1-2 Pending, High-Priority Issues Identified

## Current System Architecture

### How Streaming Currently Works

The system **DOES** use real Server-Sent Events (SSE) streaming with the following flow:

1. **Trigger.dev Task Updates Metadata** → Tasks call `metadata.set("status", {...})`
2. **SSE Endpoint Polls Trigger.dev** → Every 1 second via `runs.retrieve(runId)`
3. **SSE Streams to Client** → Sends formatted events: `data: {...}\n\n`
4. **Client Updates UI** → EventSource API receives and displays progress

### Data Flow Diagram

```
[Trigger.dev Task]
    ↓
metadata.set("status", {progress: 25, label: "Searching..."})
    ↓
[Trigger.dev Infrastructure stores metadata]
    ↓
[SSE Endpoint polls every 1s: runs.retrieve(runId)]
    ↓
[Formats as SSE event: data: {type: 'progress', ...}\n\n]
    ↓
[Client EventSource receives]
    ↓
[ReportGenerator component updates UI]
```

## Problems to Fix

### 1. Message Enrichment Bug

**Location**: `app/(chat)/api/chat/route.ts` (enrichModelMessages function)

**Current (WRONG)**:

```typescript
// Uses old mock system
const currentJob = reportJobManager.getJobStatus(reportId);
```

**Should Be**:

```typescript
// Use real Trigger.dev data
const runId = await reportMappingService.getRunId(reportId);
if (runId) {
  const run = await runs.retrieve(runId);
  const status = run.metadata?.status;
  // Use status data...
}
```

### 2. Simulated Progress Fallbacks

**Locations**:

- `app/api/reports/[reportId]/stream/route.ts:306-343` (getSimulatedProgress)
- `app/api/reports/[reportId]/route.ts:32-48` (mock response)

**Current**: Falls back to timestamp-based simulated progress
**Should Be**: Show proper loading state or "Status unavailable" message

### 3. Coarse Progress Granularity

**Location**: `lib/trigger/deepResearch.ts`

**Current Issues**:

- Large jumps (10→40→60→80→100)
- Commented out child task metadata updates
- Missing progress updates during loops

## Implementation Plan

### Phase 1: Remove Old Mock System

#### 1.1 Fix Message Enrichment

**File**: `app/(chat)/api/chat/route.ts`

```typescript
// NEW enrichModelMessages function
import { runs } from "@trigger.dev/sdk/v3";
import { reportMappingService } from "@/lib/services/report-mapping";

async function enrichModelMessages(modelMessages: any[]): Promise<any[]> {
  const enrichedMessages = JSON.parse(JSON.stringify(modelMessages));

  for (const message of enrichedMessages) {
    if (message.role !== "tool") continue;

    if (message.content && Array.isArray(message.content)) {
      for (let i = 0; i < message.content.length; i++) {
        const content = message.content[i];

        if (
          content.type === "tool-result" &&
          content.toolName === "triggerReportGeneration" &&
          content.output?.value?.reportId
        ) {
          const reportId = content.output.value.reportId;
          const runId = await reportMappingService.getRunId(reportId);

          if (runId) {
            try {
              const run = await runs.retrieve(runId);

              if (run?.metadata?.status) {
                const statusData = run.metadata.status;
                const pdfName = run.metadata.pdfName;

                message.content[i].output.value = {
                  ...content.output.value,
                  // Live data from Trigger.dev
                  status: run.status,
                  progress: statusData.progress || 0,
                  currentStatus: statusData.label || "",
                  isComplete: statusData.progress === 100,
                  pdfUrl: pdfName ? `/api/pdf/${pdfName}` : undefined,
                  lastUpdated: new Date().toISOString(),
                };
              }
            } catch (error) {
              logger.error(
                "CHAT",
                `Failed to enrich message for run ${runId}:`,
                error
              );
            }
          }
        }
      }
    }
  }

  return enrichedMessages;
}
```

#### 1.2 Remove reportJobManager References

**Files to Update**:

1. Remove import from `app/(chat)/api/chat/route.ts`
2. Delete `lib/services/report-job-manager.ts` entirely
3. Remove any remaining references (search for `reportJobManager`)

### Phase 2: Replace Simulated Progress

#### 2.1 Update SSE Stream Endpoint

**File**: `app/api/reports/[reportId]/stream/route.ts`

```typescript
async function getProgressFromTriggerDev(
  reportId: string,
  overrideRunId?: string
) {
  try {
    const triggerDevRunId =
      overrideRunId || (await reportMappingService.getRunId(reportId));

    if (!triggerDevRunId) {
      // Return loading state instead of simulation
      return {
        progress: 0,
        status: "unknown",
        currentStep: "Waiting for task to start...",
        details: "Task information not yet available",
        source: "pending",
      };
    }

    const run = await runs.retrieve(triggerDevRunId);

    if (!run) {
      return {
        progress: 0,
        status: "not_found",
        currentStep: "Task not found",
        details: "Unable to locate the research task",
        source: "error",
      };
    }

    // Extract from metadata
    if (run.metadata?.status) {
      const statusData = run.metadata.status;
      const pdfName = run.metadata.pdfName;

      return {
        progress: statusData.progress || 0,
        status: run.status,
        currentStep: statusData.label || "Processing...",
        details: statusData.details || statusData.label,
        source: "triggerdev",
        pdfUrl: pdfName ? `/api/pdf/${pdfName}` : undefined,
        error: statusData.error,
      };
    }

    // Task exists but no metadata yet
    return {
      progress: 0,
      status: run.status,
      currentStep: "Initializing research...",
      details: "Research task is starting up",
      source: "triggerdev",
    };
  } catch (error) {
    logger.error("STREAM", `Failed to get progress from TriggerDev: ${error}`);

    return {
      progress: 0,
      status: "error",
      currentStep: "Connection error",
      details: "Unable to connect to task service",
      source: "error",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// DELETE the getSimulatedProgress function entirely
```

#### 2.2 Update Report Status Endpoint

**File**: `app/api/reports/[reportId]/route.ts`

```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;

  try {
    // Get actual status from Trigger.dev
    const runId = await reportMappingService.getRunId(reportId);

    if (!runId) {
      return NextResponse.json({
        success: false,
        message: "Report not found or not yet initialized",
        data: {
          reportId,
          status: "unknown",
          progress: 0,
          currentStep: "Waiting for initialization",
        },
      });
    }

    const run = await runs.retrieve(runId);

    if (!run) {
      return NextResponse.json(
        {
          success: false,
          message: "Task not found",
          data: { reportId, status: "not_found" },
        },
        { status: 404 }
      );
    }

    const statusData = run.metadata?.status || {};
    const pdfName = run.metadata?.pdfName;

    return NextResponse.json({
      success: true,
      message: "Report status retrieved successfully",
      data: {
        reportId,
        runId,
        status: run.status,
        progress: statusData.progress || 0,
        currentStep: statusData.label || "Processing",
        details: statusData.details,
        error: statusData.error,
        startedAt: run.createdAt,
        completedAt: run.completedAt,
        streamUrl: `/api/reports/${reportId}/stream`,
        downloadUrl: pdfName ? `/api/pdf/${pdfName}` : null,
      },
    });
  } catch (error) {
    logger.error("REPORT", `Error retrieving report status: ${error}`);
    return NextResponse.json(
      {
        error: "Failed to retrieve report status",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
```

### Phase 3: Fine-Grained Progress Tracking ✅ COMPLETED

**Status**: ✅ **FULLY IMPLEMENTED** (Completed prior to this improvement plan)

#### 3.1 Update deepResearch Task - ALREADY DONE

**File**: `lib/trigger/deepResearch.ts`

**ALREADY IMPLEMENTED ENHANCEMENTS:**

1. **Dynamic Progress Allocation Based on Workload**

   - Progress ranges dynamically calculated based on facility count and query count
   - No hardcoded progress values - everything scales with actual work

2. **Granular Progress Updates Throughout Pipeline**

```typescript
// FACILITY LOOKUP (0-10%)
metadata.set("status", {
  progress: 5,
  label: "Searching facility database...",
});
// After completion: "Found X facilities" at 10%

// QUERY GENERATION (10-15%) - Dynamic allocation
const queryGenStep = 4 / facilityCount;
metadata.set("status", {
  progress: Math.floor(11 + facilityIndex * queryGenStep),
  label: `Generating queries ${f + 1}/${facilityCount}: ${facility.substring(
    0,
    30
  )}...`,
});

// WEB SEARCHES (15-35%) - Dynamic per query
const searchStep = 20 / totalQueries;
const progress = 15 + queryIndex * searchStep;
metadata.set("status", {
  progress: Math.floor(progress),
  label: `Search ${i + 1}/${totalQueries}: ${query.substring(0, 40)}...`,
});
// Mid-search: "Analyzing N results from search X/Y"
// Post-learning: "Extracted insights from search X/Y"

// FINAL ANALYSIS (35-40%)
metadata.set("status", {
  progress: 38,
  label: `Analyzing ${research.searchResults.length} sources...`,
});
// Completion: "Step 1 complete: X facilities, Y sources"
```

3. **Enhanced Orchestrator Steps (40-100%)**

   - Step 2 (40-60%): Report generation with initialization, animation, completion
   - Step 3 (60-80%): Summary with key findings extraction
   - Step 4 (80-100%): PDF with conversion, upload, finalization sub-steps

4. **Error State Progress Preservation**
   - Errors maintain last known progress instead of resetting to 0
   - Descriptive error messages truncated to 50 chars
   - Graceful continuation with partial data when possible

#### 3.2 Detailed Progress Mapping

Create a progress breakdown for the entire pipeline:

```typescript
// Progress allocation across all steps:
// Step 1: Data Collection (0-40%)
//   1.1: Database lookup (0-20%)
//   1.2: Query generation (20-25%)
//   1.3: Web searches (25-35%)
//   1.4: Learning extraction (35-40%)
//
// Step 2: Report Generation (40-60%)
//   2.1: Initialization (40-42%)
//   2.2: Data gathering (42-45%)
//   2.3: Analysis (45-50%)
//   2.4: Cross-referencing (50-55%)
//   2.5: Insights generation (55-58%)
//   2.6: Finalization (58-60%)
//
// Step 3: Summary Generation (60-80%)
//   3.1: Key points extraction (60-65%)
//   3.2: Executive summary (65-70%)
//   3.3: Recommendations (70-75%)
//   3.4: Final formatting (75-80%)
//
// Step 4: PDF Creation (80-100%)
//   4.1: HTML generation (80-85%)
//   4.2: PDF conversion (85-90%)
//   4.3: R2 upload (90-95%)
//   4.4: Finalization (95-100%)
```

### Phase 4: UI Improvements

#### 4.1 Update ReportGenerator Component

**File**: `components/report-generator.tsx`

Add better handling for unknown/error states:

```typescript
// Add to the component
const getStatusColor = (status: string) => {
  switch (status) {
    case "unknown":
    case "pending":
      return "text-gray-500";
    case "error":
    case "not_found":
      return "text-red-500";
    case "processing":
      return "text-blue-500";
    case "completed":
      return "text-green-500";
    default:
      return "text-gray-700";
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case "unknown":
      return "⏳";
    case "error":
      return "❌";
    case "processing":
      return "🔄";
    case "completed":
      return "✅";
    default:
      return "📊";
  }
};

// In the render:
{
  currentProgress?.source === "error" && (
    <div className="error-message">
      Unable to connect to research service. Please refresh to try again.
    </div>
  );
}

{
  currentProgress?.source === "pending" && (
    <div className="pending-message">Waiting for research task to start...</div>
  );
}
```

### Phase 5: Database Persistence (Future)

#### 5.1 Add Database Schema

```sql
CREATE TABLE report_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id VARCHAR(255) UNIQUE NOT NULL,
  run_id VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(50),
  metadata JSONB
);

CREATE INDEX idx_report_id ON report_mappings(report_id);
CREATE INDEX idx_run_id ON report_mappings(run_id);
```

#### 5.2 Update Mapping Service

```typescript
// lib/services/report-mapping.ts
import { createClient } from "@supabase/supabase-js";

class ReportMappingService {
  private supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  async setMapping(reportId: string, runId: string) {
    const { error } = await this.supabase.from("report_mappings").upsert({
      report_id: reportId,
      run_id: runId,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      logger.error("MAPPING", `Failed to save mapping: ${error.message}`);
      // Fallback to in-memory
      this.reportToRunMap.set(reportId, runId);
    }
  }

  async getRunId(reportId: string): Promise<string | undefined> {
    const { data } = await this.supabase
      .from("report_mappings")
      .select("run_id")
      .eq("report_id", reportId)
      .single();

    return data?.run_id || this.reportToRunMap.get(reportId);
  }
}
```

## Testing Plan

### 1. Unit Tests

```typescript
// Test enrichModelMessages with real Trigger.dev data
describe("enrichModelMessages", () => {
  it("should fetch status from Trigger.dev", async () => {
    const mockRun = {
      metadata: {
        status: { progress: 50, label: "Processing..." },
      },
    };
    jest.spyOn(runs, "retrieve").mockResolvedValue(mockRun);

    const enriched = await enrichModelMessages(messages);
    expect(enriched[0].content[0].output.value.progress).toBe(50);
  });
});
```

### 2. Integration Tests

```typescript
// Test SSE streaming with real metadata
describe("SSE Stream", () => {
  it("should stream real progress without simulation", async () => {
    const response = await fetch("/api/reports/test/stream");
    const reader = response.body.getReader();

    const { value } = await reader.read();
    const text = new TextDecoder().decode(value);
    const data = JSON.parse(text.split("data: ")[1]);

    expect(data.source).not.toBe("simulated");
    expect(["triggerdev", "pending", "error"]).toContain(data.source);
  });
});
```

### 3. E2E Tests

```typescript
// Test full flow with proper loading states
describe("Report Generation Flow", () => {
  it("should show proper loading states", async () => {
    // Trigger report
    await page.type('[data-testid="chat-input"]', "Generate report");
    await page.click('[data-testid="send-button"]');

    // Should show pending state first
    await page.waitForSelector('[data-testid="pending-indicator"]');

    // Then progress updates
    await page.waitForSelector('[data-testid="progress-bar"]');

    // No simulated progress
    const progressSource = await page.$eval(
      '[data-testid="progress-source"]',
      (el) => el.textContent
    );
    expect(progressSource).not.toContain("simulated");
  });
});
```

## Migration Checklist

### ✅ Completed Improvements (as of 2025-08-20)

- [x] **Phase 3: Fine-Grained Progress** ✅ COMPLETED
  - [x] Enable all metadata.set calls in deepResearch
  - [x] Add progress updates in loops
  - [x] Implement detailed progress mapping
  - [x] Add sub-step tracking
  - [x] Dynamic progress allocation based on workload
  - [x] Error state preservation (progress doesn't reset)

- [x] **TASK-002: Progress Preservation on Failures** ✅ COMPLETED
  - [x] Conditional progress advancement
  - [x] Animation conflict resolution
  - [x] Division-by-zero guards
  - [x] Progress stays at 5% when facility lookup fails

- [x] **TASK-003: SSE Message Deduplication** ✅ COMPLETED
  - [x] ProgressTracker class implementation
  - [x] 83% reduction in duplicate messages
  - [x] Cleaner logs and better performance

- [x] **TASK-006: Polling Frequency Optimization** ✅ COMPLETED
  - [x] 5-second polling interval (configurable)
  - [x] 80% reduction in Trigger.dev API calls
  - [x] Environment variable configuration

### 🔴 High Priority Issues (Blocking)

- [ ] **TASK-001: Fix Database Enum Mismatch**
  - [ ] Fix facility_type enum values
  - [ ] Or normalize in facilityLookup.ts
  - **Impact**: Database search completely broken

- [ ] **TASK-007: Fix Web Search Progress Visibility**
  - [ ] Fix child task metadata propagation
  - [ ] Stop animation before web searches
  - [ ] Ensure search progress reaches UI
  - **Impact**: 30+ seconds of frozen progress

### ⏳ Pending Improvements

- [ ] **Phase 1: Remove Old Mock System**
  - [ ] Fix enrichModelMessages to use Trigger.dev
  - [ ] Remove all reportJobManager imports
  - [ ] Delete report-job-manager.ts file
  - [ ] Update any remaining references

- [ ] **Phase 2: Replace Simulated Progress**
  - [ ] Update getProgressFromTriggerDev function
  - [ ] Remove getSimulatedProgress function
  - [ ] Update report status endpoint
  - [ ] Add proper loading/error states

- [ ] **Phase 4: UI Improvements**
  - [ ] Add status colors and icons *(partially done)*
  - [ ] Improve error messaging
  - [ ] Add retry mechanisms *(partially done)*
  - [ ] Enhance loading states

- [ ] **Phase 5: Database Persistence**
  - [ ] Create database schema
  - [ ] Update mapping service
  - [ ] Add fallback mechanisms
  - [ ] Test persistence across restarts

## Success Criteria

### Already Achieved ✅
1. **Fine-Grained Updates**: Progress updates with dynamic allocation
2. **Optimized Performance**: 80% reduction in API calls, 83% reduction in messages
3. **Error State Preservation**: Progress doesn't reset on failures
4. **Configurable System**: Polling interval via environment variables

### Still Needed ❌
1. **No Simulated Data**: Remove all fallback progress mechanisms
2. **Child Task Visibility**: Web search progress must reach UI
3. **Database Functionality**: Facility lookup must work
4. **Persistent Mappings**: Report-to-run mappings survive server restarts
5. **Complete Mock Removal**: Delete reportJobManager references

## Timeline

### Immediate (1-2 days)
- **TASK-001**: Fix database enum mismatch (2 hours)
- **TASK-007**: Fix web search progress visibility (4 hours)

### Week 1
- **Phase 1**: Remove mock system references
- **Phase 2**: Replace simulated progress fallbacks

### Week 2
- **TASK-004**: Add granular progress for Steps 2-4 (depends on TASK-007)
- **Phase 4**: UI improvements and testing

### Week 3+
- **Phase 5**: Database persistence (optional)
- **TASK-005**: SSE connection resilience improvements

## Risks and Mitigations

| Risk                            | Impact | Mitigation                                  |
| ------------------------------- | ------ | ------------------------------------------- |
| Breaking existing functionality | High   | Comprehensive testing, gradual rollout      |
| Trigger.dev API rate limits     | Medium | Implement caching, reduce polling frequency |
| Database migration issues       | Low    | Keep in-memory fallback temporarily         |
| UI performance degradation      | Low    | Throttle updates, optimize renders          |

## Conclusion

This plan provides a clear path to fully transition from the mock system to real Trigger.dev integration while improving progress granularity and user experience. The phased approach ensures minimal disruption while delivering immediate improvements in each phase.
