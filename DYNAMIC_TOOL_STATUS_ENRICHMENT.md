# Dynamic Tool Status Enrichment for LLM Context

## Executive Summary

This document describes a critical enhancement needed for the AI chatbot's report generation system. The issue: when users ask about the status of their reports, the LLM cannot provide accurate answers because it only sees the initial "started" status from when reports were triggered, not their current live status. This document explains the problem, the solution, and provides implementation guidance.

## Background: How the AI Chatbot Processes Messages

### The Conversation Flow

When a user sends a message to the AI chatbot, here's what happens:

1. **Client sends entire conversation history** to `/api/chat`
2. **Server receives all messages** (not just the latest one)
3. **Messages are converted** to model format for the LLM
4. **LLM processes entire context** and generates response
5. **Response streams back** to the client

This is crucial to understand: **the LLM sees the entire conversation history on every request**, not just the new message. This context includes all previous tool calls and their results.

### Message Structure

Messages in the conversation history contain "parts" that can be:
- `text` - Regular conversation text
- `tool-triggerReportGeneration` - A tool call with its input and output
- Other tool types (weather, documents, etc.)

Example of a tool part in a message:
```json
{
  "type": "tool-triggerReportGeneration",
  "toolCallId": "abc123",
  "state": "output-available",
  "input": {
    "topic": "housing in Israel",
    "reportType": "general"
  },
  "output": {
    "reportId": "report_1755020168805_ofktirkh9",
    "status": "started",
    "topic": "housing in Israel",
    "reportType": "general",
    "startedAt": "2025-08-12T17:36:08.806Z"
  }
}
```

## The Problem: Static Tool Results

### What Happens Now

1. **User requests a report** → "Generate a report on housing in Israel"
2. **LLM calls tool** → `triggerReportGeneration` returns `{status: 'started', reportId: 'abc123'}`
3. **Tool result is stored** in message history as static data
4. **Background job runs** → Report progresses: 10% → 25% → 50% → 75% → 100%
5. **User asks status** → "Are my reports done?"
6. **LLM checks context** → Only sees original `status: 'started'` from step 2
7. **LLM responds incorrectly** → "I don't have a way to check the status"

### Why This Is Problematic

The LLM is making decisions based on **stale data**. Even though the reports might be 100% complete, the LLM still thinks they're at "started" because that's what's frozen in the conversation history.

### Real Example from Logs

Looking at actual debug output:
```javascript
// User asked: "Are your reports done?"
// LLM sees in tool-result:
{
  "output": {
    "reportId": "report_1755020168805_ofktirkh9",
    "status": "started",  // ← This never updates!
    "startedAt": "2025-08-12T17:36:08.806Z"
  }
}

// But the ACTUAL status in job manager is:
{
  "status": "completed",
  "progress": 100,
  "completedAt": "2025-08-12T17:37:02.000Z"
}
```

## The Architecture: Report Generation System

### Components Overview

```
┌──────────────┐     ┌─────────────────┐     ┌──────────────┐
│   AI Tool    │────▶│  Job Manager    │────▶│  SSE Stream  │
│              │     │                 │     │              │
│ Returns once │     │ Runs async job  │     │ Updates UI   │
│ immediately  │     │ Tracks progress │     │ in real-time │
└──────────────┘     └─────────────────┘     └──────────────┘
                              │
                              ▼
                     ┌─────────────────┐
                     │  In-Memory      │
                     │  Job Storage    │
                     │                 │
                     │ - Job status    │
                     │ - Progress %    │
                     │ - Completion    │
                     └─────────────────┘
```

### The Disconnect

- **UI Components** get live updates via Server-Sent Events (SSE)
- **Job Manager** maintains current status in memory
- **LLM Context** is frozen at tool execution time
- **No connection** between Job Manager's live data and LLM's context

## The Solution: Dynamic Status Enrichment

### Core Concept

Before sending messages to the LLM, we **enrich the tool results** with current live data from the Job Manager:

```javascript
// BEFORE: Static tool result
{
  "output": {
    "reportId": "report_123",
    "status": "started"  // Frozen in time
  }
}

// AFTER: Enriched with live data
{
  "output": {
    "reportId": "report_123",
    "status": "completed",     // Current status!
    "progress": 100,           // Live progress!
    "currentStatus": "Report generation complete!",
    "isComplete": true,
    "completedAt": "2025-08-12T17:37:02.000Z"
  }
}
```

### CRITICAL: Understanding Message Format Conversion

**Important Discovery**: The AI SDK converts messages between two different formats:
1. **UI Messages**: Used by the client, with tool calls embedded as "parts" in assistant messages
2. **Model Messages**: Used by the LLM, with separate tool-call and tool-result messages

When implementing enrichment, you MUST understand this conversion:

```javascript
// UI Message Format (BEFORE conversion)
{
  "role": "assistant",
  "parts": [
    {
      "type": "tool-triggerReportGeneration",
      "toolCallId": "abc123",
      "state": "output-available",
      "input": { ... },
      "output": { ... }  // This is NOT what the LLM sees!
    }
  ]
}

// Model Message Format (AFTER conversion)
[
  {
    "role": "assistant",
    "content": [{
      "type": "tool-call",
      "toolCallId": "abc123",
      "toolName": "triggerReportGeneration",
      "input": { ... }
    }]
  },
  {
    "role": "tool",
    "content": [{
      "type": "tool-result",
      "toolCallId": "abc123",
      "toolName": "triggerReportGeneration",
      "output": {
        "type": "json",
        "value": { ... }  // THIS is what needs enrichment!
      }
    }]
  }
]
```

**Key Insight**: Enrichment MUST happen AFTER `convertToModelMessages()`, not before!

### Implementation Strategy

#### Step 1: Create Enrichment Function (CORRECT VERSION)

```typescript
// app/(chat)/api/chat/route.ts

import { reportJobManager } from '@/lib/services/report-job-manager';

// CORRECT: Enrich AFTER conversion to model messages
async function enrichModelMessages(modelMessages: any[]): Promise<any[]> {
  // Deep clone to avoid mutating original
  const enrichedMessages = JSON.parse(JSON.stringify(modelMessages));
  
  // Iterate through all messages
  for (const message of enrichedMessages) {
    // Only process tool result messages (role: 'tool')
    if (message.role !== 'tool') continue;
    
    // Check each content part
    if (message.content && Array.isArray(message.content)) {
      for (let i = 0; i < message.content.length; i++) {
        const content = message.content[i];
        
        // Is this a report generation tool result?
        if (content.type === 'tool-result' && 
            content.toolName === 'triggerReportGeneration' && 
            content.output?.type === 'json' &&
            content.output?.value?.reportId) {
          
          const reportId = content.output.value.reportId;
          // Fetch current status from job manager
          const currentJob = reportJobManager.getJobStatus(reportId);
          
          if (currentJob) {
            // Build enriched output
            const enrichedValue: any = {
              // Original data preserved
              reportId: content.output.value.reportId,
              topic: content.output.value.topic,
              reportType: content.output.value.reportType,
              startedAt: content.output.value.startedAt,
              
              // Live data added
              status: currentJob.status,
              progress: currentJob.currentProgress?.progress || 0,
              currentStatus: currentJob.currentProgress?.status || '',
              currentDetails: currentJob.currentProgress?.details || '',
              isComplete: currentJob.status === 'completed'
            };
            
            // Only add optional fields if they exist
            if (currentJob.completedAt) {
              enrichedValue.completedAt = currentJob.completedAt.toISOString();
            }
            
            if (currentJob.currentProgress?.content) {
              enrichedValue.partialContent = currentJob.currentProgress.content;
            }
            
            // Replace the output value while maintaining proper structure
            message.content[i] = {
              ...content,
              output: {
                type: 'json',  // MUST maintain this structure!
                value: enrichedValue
              }
            };
          }
        }
      }
    }
  }
  
  return enrichedMessages;
}
```

#### Step 2: Integration Point (CORRECT VERSION)

```typescript
// app/(chat)/api/chat/route.ts

// WRONG APPROACH (causes type validation errors):
const uiMessages = messages;
const enrichedMessages = await enrichReportStatuses(uiMessages);
const modelMessages = convertToModelMessages(enrichedMessages);

// CORRECT APPROACH:
const uiMessages = messages;
const modelMessages = convertToModelMessages(uiMessages);
const enrichedModelMessages = await enrichModelMessages(modelMessages);

// Then use enrichedModelMessages in streamText:
const result = streamText({
  model: myProvider.languageModel(selectedChatModel),
  messages: enrichedModelMessages,  // Use enriched messages here
  // ... rest of config
});
```

#### Step 3: Update System Prompt (Optional)

Consider adding context about report statuses to the system prompt:

```typescript
// lib/ai/prompts.ts

"When users ask about report status, check the tool results for current status information. 
Reports can be in these states:
- queued: Waiting to start
- processing: Currently generating (check progress percentage)
- completed: Finished successfully
- failed: Generation failed"
```

## Benefits of This Approach

### For Users

1. **Accurate Status Responses**
   - "Your report on housing is 65% complete"
   - "All three reports are finished!"
   - "The first report is done, the second is at 45%"

2. **Better User Experience**
   - No more "I can't check the status" responses
   - Real-time awareness of background tasks
   - Proactive updates about completion

### For the System

1. **Maintains Separation of Concerns**
   - Job Manager still handles background processing
   - UI still gets updates via SSE
   - LLM gets enriched context without architectural changes

2. **No Breaking Changes**
   - Original tool results preserved
   - Additional fields added non-destructively
   - Backward compatible

3. **Scalable Pattern**
   - Can be applied to other async tools
   - Easy to extend with more status fields
   - Works with any background job system

## Implementation Checklist

- [x] Import `reportJobManager` into `/api/chat/route.ts`
- [x] Create `enrichModelMessages()` function (NOT enrichReportStatuses!)
- [x] Insert enrichment AFTER `convertToModelMessages()` (NOT before!)
- [x] Ensure enrichment targets `tool-result` messages with `role: 'tool'`
- [x] Maintain proper output structure with `type: 'json'` wrapper
- [ ] Test with single report generation
- [ ] Test with multiple concurrent reports
- [ ] Test status queries at different progress levels
- [ ] Verify LLM responses are accurate
- [ ] Add error handling for missing jobs
- [ ] Consider caching for performance (if needed)

## Common Pitfalls to Avoid

### 1. Wrong Message Format
**WRONG**: Trying to enrich UI messages before conversion
```javascript
// This will cause type validation errors!
const enrichedMessages = await enrichReportStatuses(uiMessages);
const modelMessages = convertToModelMessages(enrichedMessages);
```

**RIGHT**: Enrich model messages after conversion
```javascript
const modelMessages = convertToModelMessages(uiMessages);
const enrichedModelMessages = await enrichModelMessages(modelMessages);
```

### 2. Incorrect Message Structure
**WRONG**: Looking for tool results in assistant messages
```javascript
if (message.role === 'assistant' && part.type === 'tool-triggerReportGeneration')
```

**RIGHT**: Looking for tool results in tool messages
```javascript
if (message.role === 'tool' && content.type === 'tool-result')
```

### 3. Breaking Output Format
**WRONG**: Directly replacing output value
```javascript
content.output = enrichedValue; // NO! Breaks the structure
```

**RIGHT**: Maintaining proper JSON wrapper
```javascript
content.output = {
  type: 'json',
  value: enrichedValue
};
```

### 4. Including Undefined Values
**WRONG**: Setting undefined values in enriched output
```javascript
completedAt: currentJob.completedAt?.toISOString(), // Can be undefined!
```

**RIGHT**: Only include values that exist
```javascript
if (currentJob.completedAt) {
  enrichedValue.completedAt = currentJob.completedAt.toISOString();
}

## Testing Scenarios

### Scenario 1: Single Report Status
```
User: "Generate a report on housing"
AI: "Starting report..."
[Wait 30 seconds]
User: "Is my report done?"
AI: "Your report is 55% complete, currently analyzing data sources."
```

### Scenario 2: Multiple Reports
```
User: "Generate 3 reports on different topics"
AI: "Starting all three..."
User: "Status update?"
AI: "Report 1: Complete ✓
     Report 2: 75% - Generating insights
     Report 3: 40% - Analyzing data"
```

### Scenario 3: Historical Context
```
[User returns after reports complete]
User: "What was the status of those reports?"
AI: "All reports completed successfully:
     - Housing report: Completed at 17:36:45
     - Water report: Completed at 17:37:02
     - Groceries report: Completed at 17:37:20"
```

## Potential Enhancements

### 1. Partial Content Preview
Include snippets of generated content in progress updates:
```javascript
partialContent: currentJob.currentProgress?.content?.substring(0, 200) + "..."
```

### 2. Time Estimates
Calculate estimated completion time:
```javascript
estimatedCompletionTime: calculateETA(currentJob.progress, currentJob.startedAt)
```

### 3. Failure Handling
Include error details for failed jobs:
```javascript
error: currentJob.error?.message,
failedAt: currentJob.failedAt?.toISOString()
```

### 4. Job History
Track previously completed jobs:
```javascript
previousReports: reportJobManager.getCompletedReportsSince(lastHour)
```

## Troubleshooting

### Issue: LLM Still Shows Old Status
- **Check**: Is enrichment function being called?
- **Check**: Is job manager returning current data?
- **Debug**: Log enriched messages before model conversion

### Issue: Performance Impact
- **Solution**: Cache job statuses for request duration
- **Solution**: Only enrich recent reports (last hour)
- **Solution**: Use lightweight status checks

### Issue: Missing Job Data
- **Cause**: Job might be cleaned up from memory
- **Solution**: Return original data if job not found
- **Solution**: Implement persistent job storage

## Conclusion

This enhancement bridges the gap between our real-time report generation system and the LLM's context awareness. By enriching tool results with live data before sending to the LLM, we enable it to provide accurate, helpful responses about background task statuses without requiring architectural changes to either the job system or the AI SDK integration.

The pattern established here—enriching static context with dynamic data—can be applied to any asynchronous tool or background process, making it a valuable architectural pattern for the entire system.