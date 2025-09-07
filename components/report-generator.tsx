'use client';

import cx from 'classnames';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';

interface ReportProgress {
  reportId: string;
  status: string;
  progress: number;
  timestamp: string;
  details?: string;
  content?: string;
  isComplete?: boolean;
  topic?: string;
  reportType?: string;
  htmlUrl?: string;
}

// Define proper types for input and output
interface ReportInput {
  topic?: string;
  reportType?: string;
  conversationId?: string;
  userPreferences?: any;
}

interface ReportOutput {
  reportId: string;
  topic?: string;
  reportType?: string;
  status?: string;
  startedAt?: string;
  triggerDevRunId?: string;
  streamUrl?: string;
}

interface ReportGeneratorProps {
  input?: unknown;       // Raw input from tool
  reportData?: unknown;  // Raw output from tool
  isLoading: boolean;
}

// Type guard functions
function isReportInput(value: unknown): value is ReportInput {
  return typeof value === 'object' && value !== null;
}

function isReportOutput(value: unknown): value is ReportOutput {
  return (
    typeof value === 'object' && 
    value !== null && 
    'reportId' in value
  );
}

export function ReportGenerator({ 
  input,
  reportData,
  isLoading = false 
}: ReportGeneratorProps) {
  const [currentProgress, setCurrentProgress] = useState<ReportProgress | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [endTime, setEndTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Type check and extract safe data for output state
  const safeData = isReportOutput(reportData) ? reportData : null;
  
  // Use startedAt from API if available, otherwise use current time
  const startTime = safeData?.startedAt ? new Date(safeData.startedAt).getTime() : Date.now();

  useEffect(() => {
    if (!safeData?.reportId) {
      console.log(`⚠️ [UI] No reportId provided, not connecting to SSE`);
      return;
    }

    const MAX_RETRIES = 3;
    const INITIAL_RETRY_DELAY = 1000;

    let retryCount = 0;
    let retryTimeoutId: NodeJS.Timeout;
    let eventSource: EventSource | null = null;

    const connect = () => {
      console.log(`🔌 [UI] Connecting to SSE (attempt ${retryCount + 1}/${MAX_RETRIES + 1})...`);
      setConnectionStatus('connecting');
      
      // Use runId if available to get real Trigger.dev data
      const streamUrl = safeData.triggerDevRunId 
        ? `/api/reports/${safeData.reportId}/stream?runId=${safeData.triggerDevRunId}`
        : `/api/reports/${safeData.reportId}/stream`;
      console.log(`🔌 [UI] SSE URL: ${streamUrl}`);
      
      eventSource = new EventSource(streamUrl);
      
      eventSource.onopen = () => {
        console.log('✅ [UI] SSE connection established');
        setConnectionStatus('connected');
        retryCount = 0;
      };
      
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          console.log('📨 [UI] Received SSE data:', payload);
          
          if (payload.type === 'connection') {
            // Connection established message - just update status
            setConnectionStatus('connected');
            return;
          }
          
          if (payload.type === 'progress') {
            const progressUpdate: ReportProgress = {
              reportId: safeData.reportId,
              status: payload.status || 'processing',
              progress: typeof payload.progress === 'number' ? payload.progress : 0,
              timestamp: payload.timestamp || new Date().toISOString(),
              details: payload.details || payload.currentStep,
              content: payload.content,
              isComplete: false,
              topic: payload.topic || safeData.topic,
              reportType: payload.reportType || safeData.reportType
            };
            setCurrentProgress(progressUpdate);
            // Update safeData with topic if we receive it from stream
            if (payload.topic && !safeData.topic) {
              safeData.topic = payload.topic;
            }
            if (payload.reportType && !safeData.reportType) {
              safeData.reportType = payload.reportType;
            }
          }
          
          if (payload.type === 'complete') {
            const completionProgress: ReportProgress = {
              reportId: safeData.reportId,
              status: payload.status || 'completed',
              progress: 100,
              timestamp: payload.timestamp || new Date().toISOString(),
              details: payload.summary || payload.details || 'Report generation completed',
              content: payload.content,
              isComplete: true,
              topic: payload.topic || safeData.topic,
              reportType: payload.reportType || safeData.reportType,
              htmlUrl: payload.htmlUrl
            };
            
            setCurrentProgress(completionProgress);
            console.log('🎉 [UI] Report complete, closing SSE connection');
            
            // Stop the timer when complete
            if (!endTime) {
              setEndTime(Date.now());
            }
            
            eventSource?.close();
            setConnectionStatus('disconnected');
          }
        } catch (error) {
          console.error('❌ [UI] Failed to parse SSE message:', error);
        }
      };
      
      eventSource.onerror = (error) => {
        console.error('❌ [UI] SSE connection error:', error);
        setConnectionStatus('error');
        eventSource?.close();
        
        if (retryCount < MAX_RETRIES) {
          const retryDelay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
          console.log(`🔄 [UI] Retrying in ${retryDelay}ms...`);
          retryCount++;
          retryTimeoutId = setTimeout(connect, retryDelay);
        } else {
          console.error('❌ [UI] Max retries reached, giving up');
          setConnectionStatus('error');
        }
      };
    };

    // Start connection
    connect();

    // Cleanup on unmount
    return () => {
      console.log('🧹 [UI] Cleaning up SSE connection');
      if (retryTimeoutId) {
        clearTimeout(retryTimeoutId);
      }
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [safeData?.reportId, endTime]);

  // Timer management - update elapsed time every second until complete
  useEffect(() => {
    // If report is complete, stop updating
    if (currentProgress?.isComplete || endTime) {
      return;
    }
    
    // Update elapsed time every second while running
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.floor((now - startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);
    
    return () => clearInterval(interval);
  }, [currentProgress?.isComplete, endTime, startTime]);

  // Handle input state (skeleton/loading)
  if (isLoading && input) {
    const safeInput = isReportInput(input) ? input : {};
    return (
      <div className="skeleton p-4 border rounded">
        <div className="h-4 w-48 bg-muted animate-pulse rounded mb-2" />
        <div className="h-3 w-72 bg-muted animate-pulse rounded mb-1" />
        <div className="h-3 w-64 bg-muted animate-pulse rounded" />
        <div className="h-2 w-full bg-muted animate-pulse rounded mt-3" />
        <div className="text-xs text-muted-foreground mt-2">
          Preparing to generate {safeInput.reportType || 'research'} report
          {safeInput.topic ? ` on "${safeInput.topic}"` : ''}...
        </div>
      </div>
    );
  }

  // Handle invalid output data
  if (!isLoading && reportData && !safeData) {
    return <div className="text-red-500">Invalid report data</div>;
  }

  // Handle output state (actual report)
  if (!isLoading && safeData) {
    // Use final time if complete, otherwise use current elapsed
    const displayElapsed = endTime 
      ? Math.floor((endTime - startTime) / 1000)
      : elapsedSeconds;
      
    const statusIndicatorClass = cx(
      'inline-block w-2 h-2 rounded-full mr-2',
      {
        'bg-gray-400': connectionStatus === 'disconnected',
        'bg-yellow-400 animate-pulse': connectionStatus === 'connecting',
        'bg-green-400': connectionStatus === 'connected',
        'bg-red-400': connectionStatus === 'error',
      }
    );

    return (
      <div className="p-4 border rounded">
        <div className="mb-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Report Generation</h3>
            <div className="flex items-center text-xs text-muted-foreground">
              <span className={statusIndicatorClass} />
              <span>{connectionStatus}</span>
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            Topic: {safeData.topic || 'N/A'} | Type: {safeData.reportType || 'research'}
          </div>
        </div>

        {/* Current Progress */}
        {currentProgress ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span>Status: {currentProgress.status}</span>
              <span>{currentProgress.progress}%</span>
            </div>
            
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${currentProgress.progress}%` }}
              />
            </div>

            {currentProgress.details && (
              <div className="text-xs text-muted-foreground mt-1">
                {currentProgress.details}
              </div>
            )}

            {currentProgress.isComplete && (
              <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded">
                <div className="text-sm font-medium text-green-800">
                  ✅ Report Complete!
                </div>
                {currentProgress.htmlUrl && (
                  <a 
                    href={currentProgress.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                  >
                    Open Report
                  </a>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">
              Waiting for progress updates...
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-gray-300 h-2 rounded-full animate-pulse" />
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="mt-3 pt-3 border-t text-xs text-muted-foreground">
          <div>Report ID: {safeData.reportId}</div>
          <div>Started: {safeData.startedAt ? format(new Date(safeData.startedAt), 'HH:mm:ss') : 'N/A'}</div>
          <div>Elapsed: {displayElapsed}s {endTime && '(completed)'}</div>
          {safeData.triggerDevRunId && process.env.NODE_ENV === 'development' && (
            <div>
              Trigger.dev: 
              <a 
                href={`https://cloud.trigger.dev/orgs/contour-de32/projects/facility-report-guba/env/dev/runs/${safeData.triggerDevRunId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 text-blue-600 hover:underline"
              >
                View Run
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Default/error state
  return null;
}