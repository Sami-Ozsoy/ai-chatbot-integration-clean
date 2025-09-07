# Fix Report SSE Reconnection Issue

## Problem Description
When the dev server restarts or the page refreshes, the ReportGenerator components from previous chat sessions attempt to reconnect to SSE endpoints but fail to retrieve data for completed reports. The UI shows "connected" status but displays "Waiting for progress updates..." indefinitely.

## Issues Fixed ✅

### Issue 1: Incorrect URL Construction (FIXED)
The SSE URL was being constructed incorrectly:
```typescript
// Wrong - was causing 'progress' to be treated as reportId
const streamUrl = `/api/reports/progress/stream?reportId=${safeData.reportId}`;

// Fixed - correct route pattern
const streamUrl = `/api/reports/${safeData.reportId}/stream`;
```

### Issue 2: SSE Data Structure Mismatch (FIXED)
The component was incorrectly expecting nested data structure:
```typescript
// Wrong - assumed data.data.isComplete
if (data.data.isComplete) { ... }

// Fixed - data is at top level
if (payload.type === 'complete') { ... }
```

## Remaining Issues

### Issue 1: Missing Persistence Layer for Report-to-Run Mapping
- The `ReportMappingService` stores bidirectional mapping (reportId ↔ runId) only in memory
- When server restarts, these mappings are lost
- Server shows: `[DEBUG] [STREAM] No run ID mapping found for report report_1755710668107_morkgxc`
- The system falls back to simulated data instead of real Trigger.dev metadata

### Issue 2: No Fallback for Completed Reports
- After server restart, even completed reports can't retrieve their Trigger.dev run data
- The SSE endpoint needs the runId to fetch metadata from Trigger.dev
- Without the mapping, it can't connect to the actual job results
- Chat history preserves reportId but not the runId

## Debugging Steps

### 1. Verify URL Pattern Issue
```bash
# Check the actual route structure
ls -la app/api/reports/
# Verify if there's a progress/stream route or if it should be [reportId]/stream
```

### 2. Test SSE Endpoint Directly
```bash
# Test with curl to see what the endpoint expects
curl -N http://localhost:3000/api/reports/report_1755710668107_morkgxc/stream
```

### 3. Add Logging to Trace Data Flow
- Add console.log in the SSE route handler to see actual params received
- Log the reportId at each step of the connection process
- Verify localStorage read/write operations

## Proposed Solution

### Phase 1: Fix Immediate URL Issue
1. **Update ReportGenerator.tsx** - Fix the SSE URL construction:
```typescript
// Current (incorrect)
const streamUrl = `/api/reports/progress/stream?reportId=${safeData.reportId}`;

// Fixed (correct based on route structure)
const streamUrl = `/api/reports/${safeData.reportId}/stream`;
```

### Phase 2: Implement Dual Persistence Strategy

#### Option A: Store runId in Tool Output (Preferred)
1. **Update tool to include runId in output**:
```typescript
// In trigger-report-generation.ts
return {
  reportId,
  triggerDevRunId: runId, // Already being returned!
  status: 'started',
  // ...
};
```

2. **Use runId from tool output in SSE connection**:
```typescript
// In ReportGenerator component
const streamUrl = safeData.triggerDevRunId 
  ? `/api/reports/${safeData.reportId}/stream?runId=${safeData.triggerDevRunId}`
  : `/api/reports/${safeData.reportId}/stream`;
```

#### Option B: localStorage Persistence for Report States
1. **Store both mapping AND final state**:
```typescript
interface PersistedReportData {
  reportId: string;
  runId?: string;  // Store the Trigger.dev run ID
  status: string;
  progress: number;
  isComplete: boolean;
  downloadUrl?: string;
  pdfUrl?: string;
  topic?: string;
  reportType?: string;
  lastUpdated: string;
}

// Store mapping when SSE receives it
const storeReportMapping = (reportId: string, runId: string) => {
  const key = `report_mapping_${reportId}`;
  localStorage.setItem(key, runId);
};

// Store state updates
const storeReportState = (reportId: string, state: ReportProgress, runId?: string) => {
  const key = `report_state_${reportId}`;
  localStorage.setItem(key, JSON.stringify({
    ...state,
    runId,
    lastUpdated: new Date().toISOString()
  }));
};
```

2. **Update ReportGenerator Component**:
- Extract runId from tool output (it's already there as `triggerDevRunId`!)
- Pass runId as query param to SSE endpoint
- Store progress updates with runId in localStorage
- On reconnect, use stored runId to reconnect to real Trigger.dev data

### Phase 3: Implement Server-Side Report Status Endpoint
1. **Create a new API endpoint** `/api/reports/[reportId]/status`:
- Query database or storage for report status
- Return current state if report exists
- Return 404 if report not found

2. **Update ReportGenerator** to use fallback:
- First check localStorage
- Then try SSE connection
- If SSE fails, fallback to status endpoint
- If all fail, show error state

### Phase 4: Clean Up Stale Data
1. **Implement cleanup strategy**:
- Remove localStorage entries older than 24 hours
- Limit total number of stored reports (e.g., last 10)
- Clear on logout

## Implementation Status

### ✅ Completed
1. **Phase 1**: Fixed URL pattern issue - SSE now connects to correct endpoint
2. **Data Structure Fix**: Fixed SSE message handling to match server format

### 🔍 Key Discovery
The tool ALREADY returns `triggerDevRunId` in its output! This means:
- The runId is preserved in chat history
- We just need to use it when establishing SSE connections
- No need for complex localStorage mapping

### 📋 Immediate Fix Needed
1. **Use existing runId**: Pass `triggerDevRunId` as query param to SSE endpoint
2. **Update SSE endpoint**: Accept and use runId param to fetch real Trigger.dev data

### 📋 Nice-to-Have Improvements
1. **localStorage caching**: Store final report states for instant display
2. **Server-side persistence**: Database-backed mapping for true persistence
3. **Cleanup strategies**: Remove old localStorage entries

## Testing Plan
1. Test SSE connection with correct URL
2. Verify persistence across page refreshes
3. Test with completed reports
4. Test error recovery scenarios
5. Verify cleanup doesn't affect active reports

## Files to Modify
1. `/components/report-generator.tsx` - Fix URL, add persistence
2. `/app/api/reports/[reportId]/stream/route.ts` - Verify route handling
3. `/app/api/reports/[reportId]/status/route.ts` - New endpoint (if needed)

## Success Criteria
- Reports maintain their state across page refreshes
- Completed reports show their final state immediately on reload
- Active reports can reconnect and continue receiving updates
- No "zombie" connections trying to connect with wrong URLs
- Clean error handling for missing or expired reports