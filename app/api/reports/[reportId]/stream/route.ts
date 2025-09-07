// ============================================
// 1. CONFIGURATION & TYPES
// ============================================

/**
 * OPTIMIZATION METRICS (with TASK-003 and TASK-006 implemented):
 *
 * Before optimizations (1-second polling, no deduplication):
 * - 120 polls for 2-minute task
 * - ~100+ messages sent
 * - 120 Trigger.dev API calls
 * - High bandwidth usage
 *
 * After optimizations (5-second polling, with deduplication):
 * - 24 polls for 2-minute task (80% reduction)
 * - ~20-30 messages sent (70-80% reduction)
 * - 24 Trigger.dev API calls (80% reduction)
 * - Significantly reduced bandwidth
 * - Cleaner logs and better performance
 */

interface SSEMessage {
  type: "connection" | "progress" | "complete" | "error" | "heartbeat";
  reportId: string;
  timestamp: string;
  [key: string]: any;
}

interface ProgressData {
  progress: number;
  status: string;
  currentStep: string;
  details: string;
  source: string;
  htmlUrl?: string;
  topic?: string;
  reportType?: string;
}

interface StreamConfig {
  pollIntervalMs: number;
  maxMessages: number;
  maxConsecutiveErrors: number;
  completionDelayMs: number;
  completionThreshold: number;
}

const DEFAULT_CONFIG: StreamConfig = {
  pollIntervalMs: Number.parseInt(process.env.SSE_POLL_INTERVAL_MS || "5000"),
  maxMessages: 100,
  maxConsecutiveErrors: 5,
  completionDelayMs: 3000,
  completionThreshold: 95,
};

// ============================================
// 2. SSE MESSAGE HELPER FUNCTIONS
// ============================================

function formatSSEMessage(message: SSEMessage): string {
  return `data: ${JSON.stringify(message)}\n\n`;
}

function formatConnectionMessage(reportId: string): string {
  return formatSSEMessage({
    type: "connection",
    reportId,
    timestamp: new Date().toISOString(),
    message: "SSE connection established successfully",
    status: "connected",
  });
}

function formatProgressMessage(
  reportId: string,
  progress: ProgressData,
  messageCount: number
): string {
  return formatSSEMessage({
    type: "progress",
    reportId,
    timestamp: new Date().toISOString(),
    progress: progress.progress,
    status: progress.status,
    currentStep: progress.currentStep,
    details: progress.details,
    messageCount,
    source: progress.source,
    topic: progress.topic,
    reportType: progress.reportType,
  });
}

function formatCompleteMessage(
  reportId: string,
  messageCount: number,
  htmlUrl?: string,
  topic?: string,
  reportType?: string
): string {
  return formatSSEMessage({
    type: "complete",
    reportId,
    timestamp: new Date().toISOString(),
    progress: 100,
    status: "completed",
    message: "Report generation completed!",
    htmlUrl,
    topic,
    reportType,
    summary: "Your comprehensive research report is ready to view.",
    totalMessages: messageCount,
  });
}

function formatErrorMessage(
  reportId: string,
  error: string,
  details?: string
): string {
  return formatSSEMessage({
    type: "error",
    reportId,
    timestamp: new Date().toISOString(),
    error,
    details,
  });
}

// ============================================
// 3. PROGRESS TRACKER (Deduplication Logic)
// ============================================

class ProgressTracker {
  private lastSentData: Partial<ProgressData> = {
    progress: -1,
    status: "",
    currentStep: "",
    details: "",
  };
  private lastHeartbeat = Date.now();
  private duplicateCount = 0;

  hasChanged(newProgress: ProgressData): boolean {
    const changed =
      newProgress.progress !== this.lastSentData.progress ||
      newProgress.status !== this.lastSentData.status ||
      newProgress.currentStep !== this.lastSentData.currentStep ||
      newProgress.details !== this.lastSentData.details;

    if (changed) {
      this.lastSentData = {
        progress: newProgress.progress,
        status: newProgress.status,
        currentStep: newProgress.currentStep,
        details: newProgress.details,
      };
      this.duplicateCount = 0;
    } else {
      this.duplicateCount++;
    }

    return changed;
  }

  shouldSendHeartbeat(): boolean {
    const now = Date.now();
    const heartbeatInterval = 30000; // 30 seconds

    if (now - this.lastHeartbeat > heartbeatInterval) {
      this.lastHeartbeat = now;
      return true;
    }
    return false;
  }

  getDuplicateCount(): number {
    return this.duplicateCount;
  }
}

// ============================================
// 4. STREAM MANAGER CLASS
// ============================================

class SSEStreamManager {
  private encoder = new TextEncoder();
  private progressInterval: NodeJS.Timeout | null = null;
  private messageCount = 0;
  private consecutiveErrors = 0;
  private progressTracker = new ProgressTracker();
  private abortListener: (() => void) | null = null;

  constructor(
    private controller: ReadableStreamDefaultController,
    private reportId: string,
    private config: StreamConfig = DEFAULT_CONFIG,
    private signal?: AbortSignal
  ) {}

  start(runId?: string): void {
    try {
      // Send initial connection message
      this.sendMessage(formatConnectionMessage(this.reportId));

      // Start polling
      this.startProgressPolling(runId);

      // Setup abort listener
      if (this.signal) {
        this.abortListener = () => this.cleanup();
        this.signal.addEventListener("abort", this.abortListener);
      }
    } catch (error) {
      logger.error("STREAM", `Failed to start stream: ${error}`);
      this.handleError(error);
    }
  }

  private sendMessage(message: string): void {
    try {
      this.controller.enqueue(this.encoder.encode(message));
    } catch (error) {
      logger.error("STREAM", `Error sending message: ${error}`);
      throw error;
    }
  }

  private startProgressPolling(runId?: string): void {
    logger.info(
      "STREAM",
      `Starting progress polling for ${this.reportId} every ${this.config.pollIntervalMs}ms`
    );

    this.progressInterval = setInterval(async () => {
      try {
        await this.pollProgress(runId);
      } catch (error) {
        this.handlePollingError(error);
      }
    }, this.config.pollIntervalMs);
  }

  private async pollProgress(runId?: string): Promise<void> {
    const progress = await getProgressFromTriggerDev(this.reportId, runId);

    if (!progress) return;

    // Check for changes (deduplication)
    if (!this.progressTracker.hasChanged(progress)) {
      logger.debug(
        "STREAM",
        `Skipped duplicate progress for ${this.reportId}: ${
          progress.progress
        }% (${this.progressTracker.getDuplicateCount()} duplicates)`
      );

      // Send heartbeat if needed to keep connection alive
      if (this.progressTracker.shouldSendHeartbeat()) {
        this.sendMessage(
          formatSSEMessage({
            type: "heartbeat",
            reportId: this.reportId,
            timestamp: new Date().toISOString(),
            message: "Connection alive",
          })
        );
        logger.debug("STREAM", `Heartbeat sent for ${this.reportId}`);
      }

      return;
    }

    // Send progress update
    this.messageCount++;
    this.consecutiveErrors = 0;

    this.sendMessage(
      formatProgressMessage(this.reportId, progress, this.messageCount)
    );

    logger.info(
      "STREAM",
      `Progress update sent for ${this.reportId}: ${progress.progress}% - ${progress.currentStep}`
    );

    // Check for completion
    if (this.shouldComplete(progress)) {
      this.handleCompletion(progress);
    }

    // Check message limit
    if (this.messageCount >= this.config.maxMessages) {
      logger.warn(
        "STREAM",
        `Max messages reached for ${this.reportId}, closing stream`
      );
      this.cleanup();
    }
  }

  private shouldComplete(progress: ProgressData): boolean {
    return (
      progress.progress >= this.config.completionThreshold ||
      progress.status === "completed"
    );
  }

  private handleCompletion(progress: ProgressData): void {
    this.stopPolling();

    this.sendMessage(
      formatCompleteMessage(
        this.reportId, 
        this.messageCount, 
        progress.htmlUrl,
        progress.topic,
        progress.reportType
      )
    );

    logger.info(
      "STREAM",
      `Stream completed for ${this.reportId} after ${this.messageCount} messages`
    );

    // Delayed close
    setTimeout(() => this.close(), this.config.completionDelayMs);
  }

  private handlePollingError(error: unknown): void {
    this.consecutiveErrors++;

    logger.error(
      "STREAM",
      `Polling error (${this.consecutiveErrors}/${this.config.maxConsecutiveErrors}): ${error}`
    );

    if (this.consecutiveErrors >= this.config.maxConsecutiveErrors) {
      logger.error(
        "STREAM",
        `Too many consecutive errors for ${this.reportId}, closing stream`
      );

      this.sendMessage(
        formatErrorMessage(
          this.reportId,
          "Too many consecutive errors",
          "Stream closed due to repeated failures"
        )
      );

      setTimeout(() => this.cleanup(), 1000);
    }
  }

  private handleError(error: unknown): void {
    this.sendMessage(
      formatErrorMessage(
        this.reportId,
        "Stream error",
        error instanceof Error ? error.message : "Unknown error"
      )
    );
    this.cleanup();
  }

  private stopPolling(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  private close(): void {
    try {
      this.controller.close();
      logger.info("STREAM", `Stream controller closed for ${this.reportId}`);
    } catch (error) {
      logger.error("STREAM", `Error closing stream controller: ${error}`);
    }
  }

  cleanup(): void {
    this.stopPolling();

    if (this.signal && this.abortListener) {
      this.signal.removeEventListener("abort", this.abortListener);
      this.abortListener = null;
    }

    this.close();

    logger.info("STREAM", `Stream cleaned up for ${this.reportId}`);
  }
}

// ============================================
// 5. MAIN HANDLERS
// ============================================

import { type NextRequest, NextResponse } from "next/server";
import { runs } from "@trigger.dev/sdk/v3";
import { logger } from "@/lib/utils/logger";
import { reportMappingService } from "@/lib/services/report-mapping";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;

  // Validation
  if (!reportId) {
    logger.error("STREAM", "Report ID is missing");
    return NextResponse.json(
      { error: "Report ID is required" },
      { status: 400 }
    );
  }

  logger.info("STREAM", `Starting SSE stream for report: ${reportId}`);

  try {
    const runId = request.nextUrl.searchParams.get("runId") || undefined;

    const stream = new ReadableStream({
      start(controller) {
        const manager = new SSEStreamManager(
          controller,
          reportId,
          DEFAULT_CONFIG,
          request.signal
        );
        manager.start(runId);
      },

      cancel() {
        logger.info("STREAM", `Stream cancelled for ${reportId}`);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Cache-Control",
        "X-Report-ID": reportId,
        "X-Stream-Started": new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error("STREAM", `Critical error in report stream: ${error}`);

    return new Response(
      formatErrorMessage(
        reportId,
        "Failed to establish stream",
        error instanceof Error ? error.message : "Unknown error"
      ),
      {
        status: 500,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
      }
    );
  }
}

// Helper function remains the same but with better typing
async function getProgressFromTriggerDev(
  reportId: string,
  overrideRunId?: string
): Promise<ProgressData | null> {
  try {
    const triggerDevRunId =
      overrideRunId || reportMappingService.getRunId(reportId);

    if (!triggerDevRunId) {
      logger.debug("STREAM", `No run ID mapping found for report ${reportId}`);
      return {
        progress: 0,
        status: "unknown",
        currentStep: "Waiting for task to start...",
        details: "Task information not yet available",
        source: "pending",
      };
    }

    const run = await runs.retrieve(triggerDevRunId);

    if (!run?.metadata) {
      logger.debug("STREAM", `No metadata found for run ${triggerDevRunId}`);
      return null;
    }

    const metadata = run.metadata;
    logger.debug("STREAM", `Full metadata for ${reportId}:`, metadata);

    // Try new format first
    const statusData = metadata.status;
    if (statusData && typeof statusData === "object") {
      const progress = statusData.progress || 0;
      const label = statusData.label || "Processing...";
      const htmlName = (metadata as any)?.htmlName as string | undefined;
      const htmlUrl = htmlName ? `/api/html/${htmlName}` : undefined;
      const topic = (metadata as any)?.topic as string | undefined;
      const reportType = (metadata as any)?.reportType as string | undefined;

      return {
        progress,
        status: "processing",
        currentStep: label,
        details: label,
        source: "triggerdev",
        htmlUrl,
        topic,
        reportType,
      };
    }

    // Fallback to old format
    const progress = metadata.progress || 0;
    if (progress > 0) {
      return {
        progress,
        status: metadata.status || "processing",
        currentStep: metadata.currentStep || "Unknown",
        details: metadata.details || "",
        source: "triggerdev",
        htmlUrl: undefined,
      };
    }

    return null;
  } catch (error) {
    logger.error("STREAM", `Failed to get progress from TriggerDev: ${error}`);
    return null;
  }
}

// POST endpoint remains largely the same
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;

  if (!reportId) {
    logger.error("STREAM", "Report ID is missing in POST");
    return NextResponse.json(
      { error: "Report ID is required" },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const { action } = body;

    logger.info("STREAM", `POST request for report ${reportId}: ${action}`);

    switch (action) {
      case "ping":
        return NextResponse.json({
          success: true,
          message: "Stream endpoint is working",
          reportId,
          timestamp: new Date().toISOString(),
        });

      case "get-mapping": {
        const runId = reportMappingService.getRunId(reportId);
        return NextResponse.json({
          success: true,
          reportId,
          runId,
          hasMapping: !!runId,
        });
      }

      default:
        return NextResponse.json(
          {
            error: "Unknown action",
            supportedActions: ["ping", "get-mapping"],
          },
          { status: 400 }
        );
    }
  } catch (error) {
    logger.error("STREAM", `Error in POST request: ${error}`);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
