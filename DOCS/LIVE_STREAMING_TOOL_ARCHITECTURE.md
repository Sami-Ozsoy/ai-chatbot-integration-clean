# Live Streaming Tool Architecture: Building Asynchronous AI Tools with Real-Time Updates

## Table of Contents
1. [Overview](#overview)
2. [Understanding AI Tool Calls](#understanding-ai-tool-calls)
3. [Architecture Components](#architecture-components)
4. [Implementation Guide](#implementation-guide)
5. [Data Flow Walkthrough](#data-flow-walkthrough)
6. [Building Your Own Streaming Tool](#building-your-own-streaming-tool)
7. [Technical Deep Dive](#technical-deep-dive)
8. [Best Practices & Lessons Learned](#best-practices--lessons-learned)
9. [Current Implementation Status](#current-implementation-status)

## Overview

This document provides a comprehensive guide to building AI tools that can trigger long-running background processes with live streaming updates to the UI. The architecture solves a fundamental challenge: **AI tool executions are synchronous and must return immediately, but many real-world tasks require asynchronous processing with progress updates**.

### The Challenge

When an AI tool is executed within the Vercel AI SDK:
1. It runs within an HTTP request context
2. It must return a result immediately
3. Once it returns, the HTTP response is sent and the connection closes
4. Any attempt to send updates after returning will fail

### The Solution

Completely decouple the background process from the AI tool execution using:
- **Immediate tool response** with a tracking ID
- **Background job manager** for async processing
- **Server-Sent Events (SSE)** for real-time updates
- **Dynamic UI components** that connect to progress streams

## Understanding AI Tool Calls

### What is an AI Tool?

An AI tool is a function that the Large Language Model (LLM) can invoke to perform specific actions or retrieve information. Tools extend the LLM's capabilities beyond text generation.

```typescript
// Basic tool structure using Vercel AI SDK
import { tool } from 'ai';
import { z } from 'zod';

export const myTool = tool({
  description: 'What this tool does',
  inputSchema: z.object({
    param1: z.string(),
    param2: z.number(),
  }),
  execute: async ({ param1, param2 }) => {
    // Tool logic here
    return { result: 'data' };
  }
});
```

### Tool Execution Lifecycle

1. **LLM Decision**: Based on user input and context, the LLM decides to use a tool
2. **Tool Call**: The LLM generates a tool call with parameters
3. **Execution**: The server executes the tool's `execute` function
4. **Result Return**: The tool returns data immediately
5. **Response Integration**: The result becomes part of the conversation context
6. **UI Rendering**: The client renders the tool result based on its type

### Tool Result States in UI

The AI SDK tracks tool execution through states:
- `input-available`: Tool has been called, execution pending
- `output-available`: Tool has completed, result available
- `error`: Tool execution failed

## Architecture Components

### 1. AI Tool Definition

The tool that triggers background work but returns immediately:

```typescript
// lib/ai/tools/trigger-report-generation.ts
export const triggerReportGeneration = tool({
  description: 'Generate comprehensive reports with deep research capabilities',
  inputSchema: z.object({
    topic: z.string(),
    reportType: z.enum(['market-analysis', 'comparison', 'research', 'general']),
    conversationId: z.string().optional(),
    userPreferences: z.object({
      budget: z.object({ min: z.number(), max: z.number() }).optional(),
      careType: z.string().optional(),
      location: z.string().optional(),
      priorities: z.array(z.string()).optional(),
    }).optional(),
  }),
  execute: async ({ topic, reportType, conversationId, userPreferences }) => {
    // Generate unique identifier
    const reportId = `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Extract facilities using AI (NEW in current implementation)
    const facilities = await extractFacilitiesFromPrompt(topic, reportType);
    
    // Trigger Trigger.dev task instead of in-memory job manager
    const handle = await tasks.trigger('deep-research', {
      prompt: topic,
      conversationId: conversationId || reportId,
      facilities,
      userPreferences,
    });
    
    // Save mapping between reportId and Trigger.dev runId
    reportMappingService.setMapping(reportId, handle.id);
    
    // Return immediately with tracking info
    return {
      reportId,
      triggerDevRunId: handle.id,
      status: 'started',
      topic,
      reportType,
      startedAt: new Date().toISOString(),
      streamUrl: `/api/reports/${reportId}/stream`,
    };
  },
});
```

**Key Points:**
- Returns immediately with a unique `reportId` and Trigger.dev `runId`
- Uses AI to extract facility names from the prompt before triggering
- Delegates to Trigger.dev for background processing
- Provides SSE stream URL for progress tracking

### 2. Background Job Manager

**Current Implementation:** Uses Trigger.dev v3 for job orchestration instead of in-memory manager.

```typescript
// lib/trigger/deepResearch.ts - The main orchestrator task
export const deepResearchOrchestrator = task({
  id: "deep-research",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
  },
  run: async (payload) => {
    // Set initial progress
    metadata.set("status", {
      progress: 0,
      label: `Starting facility research for: ${payload.prompt}`,
    });

    // Step 1: Deep research (0-40%)
    const researchResult = await deepResearch.triggerAndWait(payload);
    
    // Step 2: Generate report (40-60%)
    const report = await generateReport.triggerAndWait({
      topic: payload.prompt,
      reportType: "research",
      researchData: researchResult.output,
    });
    
    // Step 3: Generate summary (60-80%)
    const summary = await generateSummary.triggerAndWait({
      research: researchResult.output,
      report: reportContent,
    });
    
    // Step 4: Create PDF (80-100%)
    const pdf = await generatePdfAndUpload.triggerAndWait({
      report: completeContent,
      name: reportName,
    });
    
    return {
      message: "SUCCESS! All 4 steps completed.",
      pdfKey: pdfName,
      research: researchResult?.output,
      report: reportContent,
      summary: summaryContent,
      pdf: pdfResult,
    };
  },
});
```

**Key Architecture Changes:**
- Uses Trigger.dev v3 for task orchestration
- Child tasks use `metadata.parent.set()` to update parent progress
- Progress stored in Trigger.dev metadata, not in-memory
- SSE endpoint polls Trigger.dev API for progress updates

### 3. SSE Streaming Endpoint

**Current Implementation:** Polls Trigger.dev API for progress updates instead of using in-memory writer registry.

```typescript
// app/api/reports/[reportId]/stream/route.ts
export async function GET(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;
  const { searchParams } = new URL(request.url);
  const runId = searchParams.get('runId');
  
  // Get Trigger.dev runId from mapping or query param
  const triggerDevRunId = runId || reportMappingService.getRunId(reportId);
  if (!triggerDevRunId) {
    return new Response('Report not found', { status: 404 });
  }
  
  // Create SSE stream with polling mechanism
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      const config = DEFAULT_CONFIG; // 5-second polling interval
      
      // Send initial connection message
      controller.enqueue(encoder.encode(formatConnectionMessage(reportId)));
      
      // Polling logic with deduplication
      const pollInterval = setInterval(async () => {
        try {
          const progress = await getProgressFromTriggerDev(triggerDevRunId);
          
          if (progress && !isDuplicateProgress(lastProgress, progress)) {
            const message = formatProgressMessage(reportId, progress, messageCount++);
            controller.enqueue(encoder.encode(message));
            lastProgress = progress;
          }
          
          // Check for completion
          if (progress?.progress === 100) {
            controller.enqueue(encoder.encode(formatCompleteMessage(reportId)));
            clearInterval(pollInterval);
            controller.close();
          }
        } catch (error) {
          handleStreamError(error, controller);
        }
      }, config.pollIntervalMs); // 5 seconds
    },
    
    cancel() {
      // Cleanup on disconnect
      clearInterval(pollInterval);
    }
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

// Helper function to get progress from Trigger.dev
async function getProgressFromTriggerDev(runId: string) {
  const run = await runs.retrieve(runId);
  const metadata = run?.metadata;
  const statusData = metadata?.status;
  
  if (statusData && typeof statusData === 'object') {
    return {
      progress: statusData.progress || 0,
      status: 'processing',
      currentStep: statusData.label || 'Processing...',
      details: statusData.details || '',
      source: 'triggerdev',
      pdfUrl: metadata?.pdfName ? `/api/pdf/${metadata.pdfName}` : undefined,
    };
  }
  return null;
}
```

**Key Implementation Details:**
- Polls Trigger.dev API every 5 seconds (configurable)
- Implements progress deduplication to reduce noise
- Sends heartbeat messages to keep connection alive
- Automatically closes stream on completion
- Handles errors with retry logic

### 4. UI Component with Live Updates

React component that connects to SSE stream:

```typescript
// components/report-generator.tsx
export function ReportGenerator({ reportData }) {
  const [currentProgress, setCurrentProgress] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  
  useEffect(() => {
    if (!reportData?.reportId) return;
    
    // Establish SSE connection
    const eventSource = new EventSource(`/api/reports/${reportData.reportId}/stream`);
    
    eventSource.onopen = () => {
      setConnectionStatus('connected');
    };
    
    eventSource.onmessage = (event) => {
      try {
        const progressData = JSON.parse(event.data);
        
        // Verify correct report
        if (progressData.reportId === reportData.reportId) {
          setCurrentProgress(progressData);
        }
      } catch (error) {
        console.error('Failed to parse SSE message:', error);
      }
    };
    
    eventSource.onerror = (error) => {
      setConnectionStatus('error');
      // EventSource will auto-retry
    };
    
    // Cleanup
    return () => {
      eventSource.close();
      setConnectionStatus('disconnected');
    };
  }, [reportData?.reportId]);
  
  const progress = currentProgress?.progress || 0;
  const status = currentProgress?.status || 'Starting...';
  const isComplete = currentProgress?.isComplete || false;
  
  return (
    <div className="report-container">
      <div className="report-header">
        <h3>{reportData?.topic}</h3>
        <span>{reportData?.reportId?.slice(-8)}</span>
      </div>
      
      <div className="progress-bar">
        <div 
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>
      
      <div className="status-message">
        {status}
      </div>
      
      {currentProgress?.details && (
        <div className="details">
          {currentProgress.details}
        </div>
      )}
      
      {isComplete && (
        <div className="completion-message">
          Report ready for review!
        </div>
      )}
    </div>
  );
}
```

**Key Features:**
- EventSource API for SSE connection
- Automatic reconnection handling
- Progress visualization
- Real-time status updates

### 5. Message Component Integration

How the UI knows when to render the streaming component:

```typescript
// components/message.tsx
export function Message({ message }) {
  return (
    <div>
      {message.parts?.map((part, index) => {
        // Check for report generation tool
        if (part.type === 'tool-triggerReportGeneration') {
          const { state, input, output, toolCallId } = part;
          
          // Show loading skeleton during execution
          if (state === 'input-available') {
            return (
              <div key={toolCallId} className="skeleton">
                <div className="loading-animation" />
                Preparing to generate report on "{input.topic}"...
              </div>
            );
          }
          
          // Show streaming component when result available
          if (state === 'output-available') {
            return (
              <div key={toolCallId}>
                <ReportGenerator 
                  reportData={output}
                  isLoading={false}
                />
              </div>
            );
          }
        }
        
        // Handle other part types...
      })}
    </div>
  );
}
```

**Tool Result Detection:**
- Message parts contain tool call information
- Type checking identifies specific tools
- State determines rendering (loading vs result)
- Output data passed to streaming component

### 6. Dynamic Status Enrichment

Updating tool results with live status for LLM context:

```typescript
// app/(chat)/api/chat/route.ts
async function enrichModelMessages(modelMessages: any[]): Promise<any[]> {
  const enrichedMessages = JSON.parse(JSON.stringify(modelMessages));
  
  for (const message of enrichedMessages) {
    // Only process tool result messages
    if (message.role !== 'tool') continue;
    
    if (message.content && Array.isArray(message.content)) {
      for (let i = 0; i < message.content.length; i++) {
        const content = message.content[i];
        
        // Find report generation tool results
        if (content.type === 'tool-result' && 
            content.toolName === 'triggerReportGeneration' && 
            content.output?.value?.reportId) {
          
          const reportId = content.output.value.reportId;
          
          // Get current status from job manager
          const currentJob = reportJobManager.getJobStatus(reportId);
          
          if (currentJob) {
            // Update with live data
            message.content[i] = {
              ...content,
              output: {
                type: 'json',
                value: {
                  ...content.output.value,
                  // Add live status
                  status: currentJob.status,
                  progress: currentJob.currentProgress?.progress || 0,
                  currentStatus: currentJob.currentProgress?.status || '',
                  isComplete: currentJob.status === 'completed',
                  completedAt: currentJob.completedAt?.toISOString()
                }
              }
            };
          }
        }
      }
    }
  }
  
  return enrichedMessages;
}

// Use in chat endpoint
export async function POST(request: Request) {
  const { messages } = await request.json();
  
  // Convert UI messages to model format
  const modelMessages = convertToModelMessages(messages);
  
  // Enrich with live status
  const enrichedModelMessages = await enrichModelMessages(modelMessages);
  
  // Send to LLM with updated context
  const result = streamText({
    model: myProvider.languageModel(selectedModel),
    messages: enrichedModelMessages,
    tools: { triggerReportGeneration },
  });
}
```

**Why This Matters:**
- LLM can answer "Is my report done?" accurately
- Provides awareness of background task status
- Enables intelligent follow-up responses

## Data Flow Walkthrough

### Complete Request Flow

1. **User Request**
   ```
   User: "Generate a market analysis report on renewable energy"
   ```

2. **LLM Processes Request**
   - Receives user message
   - Decides to use `triggerReportGeneration` tool
   - Generates tool call with parameters

3. **Tool Execution**
   ```typescript
   // LLM calls tool
   triggerReportGeneration.execute({
     topic: "renewable energy",
     reportType: "market-analysis"
   })
   
   // Tool returns immediately
   return {
     reportId: "report_1234567_abc",
     status: "started",
     topic: "renewable energy",
     reportType: "market-analysis",
     startedAt: "2024-01-01T10:00:00Z"
   }
   ```

4. **Background Job Starts**
   ```typescript
   // Job manager creates job record
   jobs.set("report_1234567_abc", {
     id: "report_1234567_abc",
     status: "processing",
     currentProgress: { progress: 0, status: "Initializing..." }
   })
   
   // Async processing begins
   processJob("report_1234567_abc")
   ```

5. **UI Receives Tool Result**
   ```typescript
   // Message part in UI
   {
     type: "tool-triggerReportGeneration",
     state: "output-available",
     output: {
       reportId: "report_1234567_abc",
       status: "started"
     }
   }
   ```

6. **UI Component Mounts**
   ```typescript
   // ReportGenerator component renders
   <ReportGenerator reportData={output} />
   
   // Establishes SSE connection
   new EventSource("/api/reports/report_1234567_abc/stream")
   ```

7. **SSE Connection Established**
   ```typescript
   // Server creates stream
   // Registers writer with job manager
   reportJobManager.registerSSEWriter(reportId, writer)
   
   // Sends initial state
   writer.write("data: {\"progress\": 0, \"status\": \"Initializing...\"}\n\n")
   ```

8. **Progress Updates Flow**
   ```typescript
   // Job manager broadcasts updates
   // Every few seconds:
   sendProgress("report_1234567_abc", {
     progress: 25,
     status: "Gathering sources...",
     details: "Scanning databases"
   })
   
   // SSE endpoint receives and forwards
   writer.write("data: {\"progress\": 25, ...}\n\n")
   
   // UI component updates state
   setCurrentProgress({ progress: 25, ... })
   ```

9. **Completion**
   ```typescript
   // Job completes
   job.status = "completed"
   job.completedAt = new Date()
   
   // Final update sent
   sendProgress(reportId, {
     progress: 100,
     status: "Complete!",
     isComplete: true
   })
   ```

10. **User Asks About Status**
    ```
    User: "Is my report done?"
    
    // Chat API enriches context
    enrichModelMessages(messages)
    // Finds tool result, updates with current status
    
    LLM sees: {
      reportId: "report_1234567_abc",
      status: "completed",
      progress: 100,
      isComplete: true
    }
    
    LLM responds: "Yes, your renewable energy market analysis report is complete!"
    ```

## Building Your Own Streaming Tool

### Step-by-Step Implementation Guide

#### Step 1: Define Your Tool

```typescript
// lib/ai/tools/your-async-tool.ts
import { tool } from 'ai';
import { z } from 'zod';
import { yourJobManager } from '@/lib/services/your-job-manager';

export const yourAsyncTool = tool({
  description: 'Performs long-running task with progress updates',
  inputSchema: z.object({
    input1: z.string(),
    input2: z.number(),
    options: z.object({
      mode: z.enum(['fast', 'thorough']),
    }).optional(),
  }),
  execute: async ({ input1, input2, options }) => {
    // Generate unique ID
    const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Start background job
    await yourJobManager.startJob(taskId, {
      input1,
      input2,
      options: options || { mode: 'fast' }
    });
    
    // Return immediately
    return {
      taskId,
      status: 'started',
      startedAt: new Date().toISOString(),
      estimatedDuration: options?.mode === 'thorough' ? '5 minutes' : '1 minute'
    };
  },
});
```

#### Step 2: Create Job Manager

```typescript
// lib/services/your-job-manager.ts
interface Job {
  id: string;
  params: any;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  currentStep: string;
  result?: any;
  error?: string;
}

class YourJobManager {
  private jobs = new Map<string, Job>();
  private sseWriters = new Map<string, Set<SSEWriter>>();
  
  async startJob(taskId: string, params: any): Promise<void> {
    const job: Job = {
      id: taskId,
      params,
      status: 'queued',
      progress: 0,
      currentStep: 'Initializing'
    };
    
    this.jobs.set(taskId, job);
    
    // Start async processing
    this.processJob(taskId).catch(error => {
      job.status = 'failed';
      job.error = error.message;
      this.broadcastUpdate(taskId);
    });
  }
  
  private async processJob(taskId: string): Promise<void> {
    const job = this.jobs.get(taskId)!;
    job.status = 'processing';
    
    // Define your processing steps
    const steps = [
      { name: 'Validating input', progress: 10, work: this.validateInput },
      { name: 'Fetching data', progress: 30, work: this.fetchData },
      { name: 'Processing', progress: 60, work: this.processData },
      { name: 'Generating output', progress: 90, work: this.generateOutput },
      { name: 'Finalizing', progress: 100, work: this.finalize }
    ];
    
    for (const step of steps) {
      job.currentStep = step.name;
      job.progress = step.progress;
      this.broadcastUpdate(taskId);
      
      // Do actual work
      const result = await step.work.call(this, job.params);
      
      if (step.progress === 100) {
        job.result = result;
      }
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    job.status = 'completed';
    this.broadcastUpdate(taskId);
  }
  
  private broadcastUpdate(taskId: string): void {
    const job = this.jobs.get(taskId);
    if (!job) return;
    
    const writers = this.sseWriters.get(taskId);
    if (!writers) return;
    
    const update = {
      taskId,
      status: job.status,
      progress: job.progress,
      currentStep: job.currentStep,
      result: job.result,
      error: job.error,
      timestamp: new Date().toISOString()
    };
    
    const sseData = `data: ${JSON.stringify(update)}\n\n`;
    
    const brokenWriters: SSEWriter[] = [];
    for (const writer of writers) {
      try {
        writer.write(sseData);
      } catch (error) {
        brokenWriters.push(writer);
      }
    }
    
    // Clean up broken connections
    brokenWriters.forEach(w => writers.delete(w));
  }
  
  // Implement your actual work methods
  private async validateInput(params: any): Promise<void> {
    // Validation logic
  }
  
  private async fetchData(params: any): Promise<any> {
    // Data fetching logic
  }
  
  private async processData(params: any): Promise<any> {
    // Processing logic
  }
  
  private async generateOutput(params: any): Promise<any> {
    // Output generation
  }
  
  private async finalize(params: any): Promise<any> {
    // Finalization
    return { success: true, data: 'processed' };
  }
}

export const yourJobManager = new YourJobManager();
```

#### Step 3: Create SSE Endpoint

```typescript
// app/api/tasks/[taskId]/stream/route.ts
import { yourJobManager } from '@/lib/services/your-job-manager';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const { taskId } = await params;
  
  // Validate task exists
  const job = yourJobManager.getJob(taskId);
  if (!job) {
    return new Response('Task not found', { status: 404 });
  }
  
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection event
      const encoder = new TextEncoder();
      controller.enqueue(
        encoder.encode(`event: connected\ndata: {"taskId":"${taskId}"}\n\n`)
      );
      
      // Create writer for job manager
      const writer = {
        write: (data: string) => {
          try {
            controller.enqueue(encoder.encode(data));
          } catch (error) {
            // Connection closed
          }
        }
      };
      
      // Register for updates
      yourJobManager.registerWriter(taskId, writer);
    },
    
    cancel() {
      // Cleanup on disconnect
      yourJobManager.unregisterWriter(taskId);
    }
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

#### Step 4: Create UI Component

```typescript
// components/your-task-progress.tsx
'use client';

import { useEffect, useState } from 'react';

interface TaskProgress {
  taskId: string;
  status: string;
  progress: number;
  currentStep: string;
  result?: any;
  error?: string;
}

export function YourTaskProgress({ taskData }) {
  const [progress, setProgress] = useState<TaskProgress | null>(null);
  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'error'>('connecting');
  
  useEffect(() => {
    if (!taskData?.taskId) return;
    
    const eventSource = new EventSource(`/api/tasks/${taskData.taskId}/stream`);
    
    eventSource.onopen = () => {
      setConnectionState('connected');
    };
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.taskId === taskData.taskId) {
          setProgress(data);
        }
      } catch (error) {
        console.error('Parse error:', error);
      }
    };
    
    eventSource.onerror = () => {
      setConnectionState('error');
    };
    
    return () => {
      eventSource.close();
    };
  }, [taskData?.taskId]);
  
  const currentProgress = progress?.progress || 0;
  const isComplete = progress?.status === 'completed';
  const hasFailed = progress?.status === 'failed';
  
  return (
    <div className="task-progress-container">
      <div className="task-header">
        <h3>Task: {taskData?.taskId?.slice(-8)}</h3>
        <span className={`status ${progress?.status}`}>
          {progress?.status || 'Initializing'}
        </span>
      </div>
      
      <div className="progress-container">
        <div className="progress-bar">
          <div 
            className="progress-fill"
            style={{ 
              width: `${currentProgress}%`,
              backgroundColor: hasFailed ? 'red' : isComplete ? 'green' : 'blue'
            }}
          />
        </div>
        <span className="progress-text">{currentProgress}%</span>
      </div>
      
      <div className="current-step">
        {progress?.currentStep || 'Preparing...'}
      </div>
      
      {hasFailed && progress?.error && (
        <div className="error-message">
          Error: {progress.error}
        </div>
      )}
      
      {isComplete && progress?.result && (
        <div className="result">
          <h4>Result:</h4>
          <pre>{JSON.stringify(progress.result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
```

#### Step 5: Integrate with Message Display

```typescript
// components/message.tsx
import { YourTaskProgress } from './your-task-progress';

export function Message({ message }) {
  return (
    <div>
      {message.parts?.map((part) => {
        // Your custom tool
        if (part.type === 'tool-yourAsyncTool') {
          if (part.state === 'input-available') {
            return <div>Starting task...</div>;
          }
          
          if (part.state === 'output-available') {
            return <YourTaskProgress taskData={part.output} />;
          }
        }
        
        // Other message parts...
      })}
    </div>
  );
}
```

#### Step 6: Add Status Enrichment (Optional)

```typescript
// In your chat API route
async function enrichToolResults(messages: any[]): Promise<any[]> {
  const enriched = JSON.parse(JSON.stringify(messages));
  
  for (const message of enriched) {
    if (message.role !== 'tool') continue;
    
    for (let i = 0; i < message.content?.length; i++) {
      const content = message.content[i];
      
      if (content.type === 'tool-result' && 
          content.toolName === 'yourAsyncTool' &&
          content.output?.value?.taskId) {
        
        const taskId = content.output.value.taskId;
        const currentJob = yourJobManager.getJob(taskId);
        
        if (currentJob) {
          message.content[i].output.value = {
            ...content.output.value,
            currentStatus: currentJob.status,
            currentProgress: currentJob.progress,
            currentStep: currentJob.currentStep,
            isComplete: currentJob.status === 'completed',
            result: currentJob.result,
            error: currentJob.error
          };
        }
      }
    }
  }
  
  return enriched;
}
```

## Technical Deep Dive

### Server-Sent Events (SSE) Protocol

SSE is a standard for server-to-client streaming over HTTP:

**Format:**
```
event: eventname\n
data: {json data}\n
id: optional-id\n
retry: milliseconds\n
\n
```

**Key Features:**
- Text-based protocol
- Automatic reconnection
- Event IDs for resumption
- Custom event types
- Built-in browser support

**Example Stream:**
```
event: connected
data: {"message": "Stream connected"}

data: {"progress": 25, "status": "Processing..."}

data: {"progress": 50, "status": "Halfway there"}

event: complete
data: {"progress": 100, "result": {...}}
```

### EventSource API

Browser-native API for SSE connections:

```javascript
const eventSource = new EventSource(url);

// Connection opened
eventSource.onopen = (event) => {
  console.log('Connected');
};

// Message received
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle data
};

// Error occurred (will auto-retry)
eventSource.onerror = (event) => {
  console.error('Connection error');
};

// Listen for custom events
eventSource.addEventListener('complete', (event) => {
  const data = JSON.parse(event.data);
  // Handle completion
});

// Clean up
eventSource.close();
```

**Automatic Features:**
- Reconnection with exponential backoff
- Resumption from last event ID
- Connection state management

### Message Format Conversion

Understanding how the AI SDK converts messages:

**UI Message Format:**
```typescript
{
  role: "assistant",
  parts: [
    {
      type: "text",
      text: "I'll help you with that."
    },
    {
      type: "tool-triggerReportGeneration",
      toolCallId: "call_abc123",
      state: "output-available",
      input: { topic: "AI", reportType: "research" },
      output: { reportId: "report_123", status: "started" }
    }
  ]
}
```

**Model Message Format (after conversion):**
```typescript
[
  {
    role: "assistant",
    content: [
      {
        type: "text",
        text: "I'll help you with that."
      },
      {
        type: "tool-call",
        toolCallId: "call_abc123",
        toolName: "triggerReportGeneration",
        input: { topic: "AI", reportType: "research" }
      }
    ]
  },
  {
    role: "tool",
    content: [
      {
        type: "tool-result",
        toolCallId: "call_abc123",
        toolName: "triggerReportGeneration",
        output: {
          type: "json",
          value: { reportId: "report_123", status: "started" }
        }
      }
    ]
  }
]
```

**Key Differences:**
- UI format: Tool calls embedded in assistant message parts
- Model format: Separate tool result messages with `role: "tool"`
- Enrichment must target model format, not UI format

### Connection Management

Handling multiple connections and cleanup:

```typescript
class ConnectionManager {
  private connections = new Map<string, Set<Connection>>();
  
  register(id: string, connection: Connection): void {
    if (!this.connections.has(id)) {
      this.connections.set(id, new Set());
    }
    this.connections.get(id)!.add(connection);
    
    // Send initial state
    this.sendCurrentState(id, connection);
  }
  
  unregister(id: string, connection?: Connection): void {
    if (!connection) {
      // Remove all connections for this ID
      this.connections.delete(id);
      return;
    }
    
    // Remove specific connection
    const connections = this.connections.get(id);
    if (connections) {
      connections.delete(connection);
      if (connections.size === 0) {
        this.connections.delete(id);
      }
    }
  }
  
  broadcast(id: string, data: any): void {
    const connections = this.connections.get(id);
    if (!connections) return;
    
    const message = this.formatSSEMessage(data);
    const broken: Connection[] = [];
    
    for (const connection of connections) {
      try {
        connection.send(message);
      } catch (error) {
        // Mark for removal
        broken.push(connection);
      }
    }
    
    // Clean up broken connections
    broken.forEach(conn => connections.delete(conn));
  }
  
  private formatSSEMessage(data: any): string {
    return `data: ${JSON.stringify(data)}\n\n`;
  }
}
```

### Error Handling and Retry Logic

Implementing robust error handling:

```typescript
// Client-side retry with exponential backoff
class SSEConnection {
  private url: string;
  private eventSource: EventSource | null = null;
  private retryCount = 0;
  private maxRetries = 5;
  private baseDelay = 1000;
  
  connect(): void {
    this.eventSource = new EventSource(this.url);
    
    this.eventSource.onopen = () => {
      this.retryCount = 0; // Reset on successful connection
      this.onConnected();
    };
    
    this.eventSource.onerror = () => {
      this.eventSource?.close();
      this.eventSource = null;
      
      if (this.retryCount < this.maxRetries) {
        const delay = this.baseDelay * Math.pow(2, this.retryCount);
        this.retryCount++;
        
        setTimeout(() => this.connect(), delay);
      } else {
        this.onMaxRetriesReached();
      }
    };
  }
  
  disconnect(): void {
    this.eventSource?.close();
    this.eventSource = null;
    this.retryCount = 0;
  }
}
```

### Performance Optimization

Tips for optimal performance:

1. **Connection Pooling**
   ```typescript
   // Reuse connections for same resource
   const connectionPool = new Map<string, EventSource>();
   
   function getConnection(url: string): EventSource {
     if (!connectionPool.has(url)) {
       connectionPool.set(url, new EventSource(url));
     }
     return connectionPool.get(url)!;
   }
   ```

2. **Throttling Updates**
   ```typescript
   class ThrottledBroadcaster {
     private pendingUpdates = new Map<string, any>();
     private throttleMs = 100;
     
     scheduleUpdate(id: string, data: any): void {
       this.pendingUpdates.set(id, data);
       
       setTimeout(() => {
         const update = this.pendingUpdates.get(id);
         if (update) {
           this.broadcast(id, update);
           this.pendingUpdates.delete(id);
         }
       }, this.throttleMs);
     }
   }
   ```

3. **Efficient Serialization**
   ```typescript
   // Use streaming JSON for large payloads
   function* streamJSON(obj: any): Generator<string> {
     yield '{"data":';
     yield JSON.stringify(obj.data);
     yield ',"metadata":';
     yield JSON.stringify(obj.metadata);
     yield '}';
   }
   ```

## Best Practices & Lessons Learned

### 1. Architecture Principles

**Complete Decoupling**
- Tool execution and background processing are completely separate
- Tool returns immediately with tracking info
- Background process has no dependency on HTTP request

**Unique Identifiers**
- Every async operation gets a unique ID
- IDs include timestamp for debugging
- IDs route updates to correct UI components

**Graceful Degradation**
- Handle connection failures gracefully
- Provide meaningful error messages
- Allow manual refresh/retry

### 2. Implementation Guidelines

**Tool Design**
- Return immediately with tracking ID
- Include enough context for UI to establish connection
- Don't try to use dataStream or other request-scoped resources

**Job Manager**
- Use singleton pattern for global access
- Implement cleanup for old jobs
- Handle concurrent operations safely
- Broadcast to all registered listeners

**SSE Endpoint**
- Validate job exists before creating stream
- Send initial connection confirmation
- Handle cleanup on disconnect
- Use proper SSE headers

**UI Component**
- Establish connection on mount
- Clean up on unmount
- Handle reconnection automatically
- Verify updates match component's ID

### 3. Common Pitfalls to Avoid

**Don't:**
- Try to send updates from tool's execute function
- Use WebSockets when SSE suffices
- Forget to clean up connections
- Mix UI and model message formats
- Store sensitive data in client-visible streams

**Do:**
- Return immediately from tool execution
- Use SSE for server-to-client streaming
- Implement proper connection lifecycle
- Enrich at the right point (after conversion)
- Validate and sanitize all data

### 4. Testing Strategies

**Unit Tests:**
```typescript
describe('JobManager', () => {
  it('should create job and start processing', async () => {
    const jobId = await jobManager.startJob('test', params);
    const job = jobManager.getJob(jobId);
    expect(job.status).toBe('queued');
  });
  
  it('should broadcast updates to registered writers', () => {
    const mockWriter = jest.fn();
    jobManager.registerWriter('test', mockWriter);
    jobManager.broadcastUpdate('test', data);
    expect(mockWriter).toHaveBeenCalled();
  });
});
```

**Integration Tests:**
```typescript
describe('SSE Streaming', () => {
  it('should establish connection and receive updates', async () => {
    const response = await fetch('/api/tasks/test/stream');
    const reader = response.body.getReader();
    
    const { value } = await reader.read();
    const text = new TextDecoder().decode(value);
    
    expect(text).toContain('event: connected');
  });
});
```

**E2E Tests:**
```typescript
describe('Full Flow', () => {
  it('should trigger tool and show progress', async () => {
    // Trigger tool via chat
    await page.type('[data-testid="chat-input"]', 'Generate a report');
    await page.click('[data-testid="send-button"]');
    
    // Wait for progress component
    await page.waitForSelector('[data-testid="progress-bar"]');
    
    // Verify updates
    await page.waitForFunction(
      () => {
        const progress = document.querySelector('[data-testid="progress-value"]');
        return progress?.textContent === '100%';
      },
      { timeout: 60000 }
    );
  });
});
```

### 5. Production Considerations

**Scaling:**
- Replace in-memory storage with Redis/Database
- Use pub/sub for multi-server deployments
- Implement connection limits per client
- Add rate limiting for SSE connections

**Monitoring:**
```typescript
// Track metrics
class MetricTracker {
  trackJobStart(jobId: string): void {
    metrics.increment('jobs.started');
    metrics.gauge('jobs.active', this.activeJobs.size);
  }
  
  trackSSEConnection(id: string): void {
    metrics.increment('sse.connections');
    metrics.gauge('sse.active', this.activeConnections.size);
  }
  
  trackJobCompletion(jobId: string, duration: number): void {
    metrics.histogram('jobs.duration', duration);
    metrics.increment('jobs.completed');
  }
}
```

**Security:**
- Validate all input parameters
- Implement authentication for SSE endpoints
- Rate limit connection attempts
- Sanitize data before streaming
- Use HTTPS in production

**Error Recovery:**
```typescript
// Implement circuit breaker pattern
class CircuitBreaker {
  private failures = 0;
  private threshold = 5;
  private timeout = 60000;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      throw new Error('Circuit breaker is open');
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess(): void {
    this.failures = 0;
    this.state = 'closed';
  }
  
  private onFailure(): void {
    this.failures++;
    if (this.failures >= this.threshold) {
      this.state = 'open';
      setTimeout(() => {
        this.state = 'half-open';
      }, this.timeout);
    }
  }
}
```

## Conclusion

This architecture provides a robust solution for integrating long-running asynchronous operations with AI tools. By decoupling the tool execution from the background processing and using Server-Sent Events for real-time updates, we achieve:

1. **Immediate tool responses** that don't block the AI conversation
2. **Real-time progress updates** that keep users informed
3. **Perfect isolation** between multiple concurrent operations
4. **LLM awareness** of background task status through enrichment
5. **Scalable architecture** that can grow with your needs

The pattern established here—returning a tracking ID immediately and streaming updates via SSE—can be applied to any asynchronous operation: file processing, API integrations, data analysis, report generation, or any other long-running task that benefits from progress visibility.

Remember: The key insight is that AI tools must return immediately, but that doesn't mean the work has to be done immediately. By separating the acknowledgment from the execution, we can build rich, interactive experiences that go far beyond simple request-response patterns.