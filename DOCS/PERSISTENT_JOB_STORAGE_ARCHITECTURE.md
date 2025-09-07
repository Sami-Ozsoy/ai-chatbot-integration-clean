# Persistent Job Storage Architecture for Streaming Tools

## Table of Contents
1. [Problem Statement](#problem-statement)
2. [Architecture Overview](#architecture-overview)
3. [Storage Adapter Interface](#storage-adapter-interface)
4. [Updated Job Manager Architecture](#updated-job-manager-architecture)
5. [Implementation Strategies](#implementation-strategies)
6. [Migration Path](#migration-path)
7. [Serverless Considerations](#serverless-considerations)
8. [Best Practices](#best-practices)

## Problem Statement

### Current Limitations

The current in-memory job storage has critical limitations:

1. **Server Restart Data Loss**: All job data disappears when the server restarts
2. **Serverless Incompatibility**: Each function invocation has isolated memory
3. **No Horizontal Scaling**: Multiple server instances can't share job state
4. **No Job Recovery**: Interrupted jobs can't be resumed
5. **No Historical Data**: Completed jobs aren't preserved for analysis

### User Experience Impact

When the server restarts:
- UI components show "Connection Error" 
- Progress resets to 0%
- SSE endpoints return 404 (job not found)
- Users lose visibility into running/completed reports
- The LLM loses context about job statuses

### Requirements for Solution

1. **Persistence**: Job data survives server restarts
2. **Consistency**: Multiple servers see the same job state
3. **Performance**: Minimal latency for status checks
4. **Flexibility**: Support different storage backends
5. **Recovery**: Handle incomplete jobs gracefully
6. **Scalability**: Work in serverless and multi-instance deployments

## Architecture Overview

### Core Design Principles

1. **Storage Adapter Pattern**: Abstract interface with pluggable implementations
2. **Event Sourcing**: Store job events for reconstruction
3. **Optimistic Updates**: Write-through cache for performance
4. **Graceful Degradation**: Fallback to in-memory if storage fails
5. **Idempotent Operations**: Safe to retry any operation

### High-Level Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   AI Tool       │────▶│  Job Manager     │────▶│ Storage Adapter │
│                 │     │                  │     │                 │
│ Returns jobId   │     │ Coordinates work │     │ Abstract Interface│
└─────────────────┘     └──────────────────┘     └────────┬────────┘
                                │                          │
                                │                          ▼
                        ┌───────▼────────┐       ┌─────────────────┐
                        │  SSE Manager   │       │ Storage Backend │
                        │                │       │                 │
                        │ Handles streams│       │ Redis/Postgres  │
                        └────────────────┘       │ DynamoDB/etc    │
                                                  └─────────────────┘
```

## Storage Adapter Interface

### Core Storage Interface

```typescript
// lib/services/storage/job-storage-adapter.ts

/**
 * Abstract interface for job storage
 * Implementations can use Redis, PostgreSQL, DynamoDB, etc.
 */
export interface JobStorageAdapter {
  // Job lifecycle operations
  createJob(job: JobRecord): Promise<void>;
  updateJob(jobId: string, updates: Partial<JobRecord>): Promise<void>;
  getJob(jobId: string): Promise<JobRecord | null>;
  deleteJob(jobId: string): Promise<void>;
  
  // Bulk operations
  getJobs(filter: JobFilter): Promise<JobRecord[]>;
  getJobsByStatus(status: JobStatus): Promise<JobRecord[]>;
  getJobsByChatId(chatId: string): Promise<JobRecord[]>;
  
  // Progress tracking
  updateProgress(jobId: string, progress: ProgressUpdate): Promise<void>;
  getProgress(jobId: string): Promise<ProgressUpdate | null>;
  
  // Event sourcing (optional but recommended)
  appendEvent(jobId: string, event: JobEvent): Promise<void>;
  getEvents(jobId: string, afterSequence?: number): Promise<JobEvent[]>;
  
  // Connection management for pub/sub
  subscribe(jobId: string, callback: (update: ProgressUpdate) => void): Promise<() => void>;
  publish(jobId: string, update: ProgressUpdate): Promise<void>;
  
  // Maintenance operations
  cleanupOldJobs(olderThan: Date): Promise<number>;
  healthCheck(): Promise<boolean>;
}

// Data models
export interface JobRecord {
  id: string;
  chatId?: string;  // Associate with chat conversation
  userId?: string;  // Associate with user
  type: string;     // 'report-generation', 'data-processing', etc.
  params: Record<string, any>;
  status: JobStatus;
  progress: number;
  currentStep?: string;
  result?: any;
  error?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  expiresAt?: Date;  // For automatic cleanup
}

export enum JobStatus {
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  STALLED = 'stalled',  // For jobs that haven't updated in a while
}

export interface ProgressUpdate {
  jobId: string;
  status: string;
  progress: number;
  currentStep?: string;
  details?: string;
  content?: string;
  timestamp: Date;
  isComplete: boolean;
  error?: string;
}

export interface JobEvent {
  jobId: string;
  sequence: number;
  type: 'created' | 'started' | 'progress' | 'completed' | 'failed' | 'cancelled';
  data: any;
  timestamp: Date;
}

export interface JobFilter {
  status?: JobStatus;
  userId?: string;
  chatId?: string;
  type?: string;
  createdAfter?: Date;
  createdBefore?: Date;
  limit?: number;
  offset?: number;
}
```

### Storage Adapter Factory

```typescript
// lib/services/storage/storage-factory.ts

import { JobStorageAdapter } from './job-storage-adapter';
import { RedisAdapter } from './adapters/redis-adapter';
import { PostgresAdapter } from './adapters/postgres-adapter';
import { DynamoDBAdapter } from './adapters/dynamodb-adapter';
import { InMemoryAdapter } from './adapters/in-memory-adapter';

export class StorageFactory {
  static async create(config?: StorageConfig): Promise<JobStorageAdapter> {
    const storageType = config?.type || process.env.JOB_STORAGE_TYPE || 'in-memory';
    
    switch (storageType) {
      case 'redis':
        return new RedisAdapter({
          url: config?.redis?.url || process.env.REDIS_URL,
          keyPrefix: config?.redis?.keyPrefix || 'jobs:',
          ttl: config?.redis?.ttl || 86400, // 24 hours default
        });
        
      case 'postgres':
        return new PostgresAdapter({
          connectionString: config?.postgres?.connectionString || process.env.DATABASE_URL,
          tableName: config?.postgres?.tableName || 'jobs',
          schema: config?.postgres?.schema || 'public',
        });
        
      case 'dynamodb':
        return new DynamoDBAdapter({
          tableName: config?.dynamodb?.tableName || process.env.DYNAMODB_TABLE || 'Jobs',
          region: config?.dynamodb?.region || process.env.AWS_REGION,
          endpoint: config?.dynamodb?.endpoint, // For local development
        });
        
      case 'in-memory':
      default:
        console.warn('Using in-memory storage. Data will be lost on restart!');
        return new InMemoryAdapter({
          maxJobs: config?.inMemory?.maxJobs || 1000,
          ttl: config?.inMemory?.ttl || 3600, // 1 hour default
        });
    }
  }
}

export interface StorageConfig {
  type: 'redis' | 'postgres' | 'dynamodb' | 'in-memory';
  redis?: {
    url?: string;
    keyPrefix?: string;
    ttl?: number;
  };
  postgres?: {
    connectionString?: string;
    tableName?: string;
    schema?: string;
  };
  dynamodb?: {
    tableName?: string;
    region?: string;
    endpoint?: string;
  };
  inMemory?: {
    maxJobs?: number;
    ttl?: number;
  };
}
```

## Updated Job Manager Architecture

### Enhanced Report Job Manager

```typescript
// lib/services/report-job-manager.ts

import { JobStorageAdapter, JobRecord, JobStatus, ProgressUpdate } from './storage/job-storage-adapter';
import { StorageFactory } from './storage/storage-factory';
import { logger } from '@/lib/utils/logger';

class ReportJobManager {
  private storage: JobStorageAdapter;
  private sseWriters = new Map<string, Set<SSEWriter>>();
  private processingJobs = new Set<string>();  // Track actively processing jobs
  private static instance: ReportJobManager;
  
  static async getInstance(): Promise<ReportJobManager> {
    if (!ReportJobManager.instance) {
      ReportJobManager.instance = new ReportJobManager();
      await ReportJobManager.instance.initialize();
    }
    return ReportJobManager.instance;
  }
  
  private constructor() {
    // Private constructor for singleton
  }
  
  private async initialize(): Promise<void> {
    logger.info('JOB-MANAGER', 'Initializing with persistent storage');
    
    // Create storage adapter based on environment
    this.storage = await StorageFactory.create();
    
    // Health check
    const isHealthy = await this.storage.healthCheck();
    if (!isHealthy) {
      logger.error('JOB-MANAGER', 'Storage backend is not healthy');
      throw new Error('Failed to connect to storage backend');
    }
    
    // Resume stalled jobs
    await this.resumeStalledJobs();
    
    // Setup cleanup interval
    this.scheduleCleanup();
    
    logger.info('JOB-MANAGER', 'Initialization complete');
  }
  
  async startJob(reportId: string, params: ReportParams, context?: JobContext): Promise<void> {
    logger.info('JOB-MANAGER', `Starting job ${reportId}`);
    
    // Check if job already exists
    const existingJob = await this.storage.getJob(reportId);
    if (existingJob && (existingJob.status === JobStatus.QUEUED || existingJob.status === JobStatus.PROCESSING)) {
      logger.warn('JOB-MANAGER', `Job ${reportId} already ${existingJob.status}`);
      return;
    }
    
    // Create job record
    const jobRecord: JobRecord = {
      id: reportId,
      chatId: context?.chatId,
      userId: context?.userId,
      type: 'report-generation',
      params,
      status: JobStatus.QUEUED,
      progress: 0,
      currentStep: 'Initializing',
      createdAt: new Date(),
      updatedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hour expiry
      metadata: {
        topic: params.topic,
        reportType: params.reportType,
      }
    };
    
    // Persist to storage
    await this.storage.createJob(jobRecord);
    
    // Start processing if not already processing this job
    if (!this.processingJobs.has(reportId)) {
      this.processingJobs.add(reportId);
      this.processJob(reportId).catch(error => {
        logger.error('JOB-MANAGER', `Job ${reportId} failed`, error);
        this.handleJobFailure(reportId, error);
      }).finally(() => {
        this.processingJobs.delete(reportId);
      });
    }
  }
  
  private async processJob(reportId: string): Promise<void> {
    logger.debug('JOB-MANAGER', `Processing job ${reportId}`);
    
    // Update job status to processing
    await this.storage.updateJob(reportId, {
      status: JobStatus.PROCESSING,
      startedAt: new Date(),
      updatedAt: new Date(),
    });
    
    // Get job details
    const job = await this.storage.getJob(reportId);
    if (!job) {
      throw new Error(`Job ${reportId} not found`);
    }
    
    const steps = this.getReportSteps(job.params.reportType, job.params.topic);
    
    // Process each step
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      // Check if job was cancelled
      const currentJob = await this.storage.getJob(reportId);
      if (currentJob?.status === JobStatus.CANCELLED) {
        logger.info('JOB-MANAGER', `Job ${reportId} was cancelled`);
        return;
      }
      
      // Simulate work
      await new Promise(resolve => setTimeout(resolve, step.delay));
      
      // Generate content if applicable
      const content = step.progress >= 50 
        ? this.simulateReportContent(job.params.reportType, job.params.topic, step.progress)
        : undefined;
      
      // Create progress update
      const progressUpdate: ProgressUpdate = {
        jobId: reportId,
        status: step.status,
        progress: step.progress,
        currentStep: step.status,
        details: step.details,
        content,
        timestamp: new Date(),
        isComplete: step.progress === 100,
      };
      
      // Persist progress
      await this.storage.updateProgress(reportId, progressUpdate);
      
      // Update job record
      await this.storage.updateJob(reportId, {
        progress: step.progress,
        currentStep: step.status,
        updatedAt: new Date(),
      });
      
      // Broadcast to SSE connections
      this.broadcastProgress(reportId, progressUpdate);
      
      // Also publish to storage pub/sub if available
      await this.storage.publish(reportId, progressUpdate);
    }
    
    // Mark job as completed
    await this.storage.updateJob(reportId, {
      status: JobStatus.COMPLETED,
      progress: 100,
      completedAt: new Date(),
      updatedAt: new Date(),
    });
    
    logger.info('JOB-MANAGER', `Job ${reportId} completed`);
  }
  
  async getJobStatus(reportId: string): Promise<JobRecord | null> {
    return await this.storage.getJob(reportId);
  }
  
  async getJobProgress(reportId: string): Promise<ProgressUpdate | null> {
    return await this.storage.getProgress(reportId);
  }
  
  async getJobsForChat(chatId: string): Promise<JobRecord[]> {
    return await this.storage.getJobsByChatId(chatId);
  }
  
  async cancelJob(reportId: string): Promise<void> {
    await this.storage.updateJob(reportId, {
      status: JobStatus.CANCELLED,
      updatedAt: new Date(),
    });
    
    // Notify SSE connections
    const cancelUpdate: ProgressUpdate = {
      jobId: reportId,
      status: 'Cancelled',
      progress: 0,
      timestamp: new Date(),
      isComplete: false,
      error: 'Job was cancelled',
    };
    
    this.broadcastProgress(reportId, cancelUpdate);
    await this.storage.publish(reportId, cancelUpdate);
  }
  
  private async resumeStalledJobs(): Promise<void> {
    logger.info('JOB-MANAGER', 'Checking for stalled jobs');
    
    // Find jobs that were processing but haven't updated recently
    const stalledJobs = await this.storage.getJobsByStatus(JobStatus.PROCESSING);
    const stalledThreshold = Date.now() - 5 * 60 * 1000; // 5 minutes
    
    for (const job of stalledJobs) {
      if (job.updatedAt.getTime() < stalledThreshold) {
        logger.warn('JOB-MANAGER', `Found stalled job ${job.id}`);
        
        // Mark as stalled
        await this.storage.updateJob(job.id, {
          status: JobStatus.STALLED,
          updatedAt: new Date(),
        });
        
        // Optionally try to resume or fail the job
        if (this.canResumeJob(job)) {
          await this.resumeJob(job);
        } else {
          await this.handleJobFailure(job.id, new Error('Job stalled and cannot be resumed'));
        }
      }
    }
  }
  
  private canResumeJob(job: JobRecord): boolean {
    // Determine if job can be resumed based on progress and type
    // For mock reports, we can't really resume, but for real jobs you might be able to
    return false;
  }
  
  private async resumeJob(job: JobRecord): Promise<void> {
    logger.info('JOB-MANAGER', `Attempting to resume job ${job.id}`);
    
    // Update status
    await this.storage.updateJob(job.id, {
      status: JobStatus.PROCESSING,
      updatedAt: new Date(),
    });
    
    // Continue processing from where it left off
    // This would need custom logic based on job type and progress
    if (!this.processingJobs.has(job.id)) {
      this.processingJobs.add(job.id);
      // Resume processing logic here
    }
  }
  
  private async handleJobFailure(jobId: string, error: Error): Promise<void> {
    logger.error('JOB-MANAGER', `Job ${jobId} failed: ${error.message}`);
    
    await this.storage.updateJob(jobId, {
      status: JobStatus.FAILED,
      error: error.message,
      completedAt: new Date(),
      updatedAt: new Date(),
    });
    
    const failureUpdate: ProgressUpdate = {
      jobId,
      status: 'Failed',
      progress: 0,
      timestamp: new Date(),
      isComplete: false,
      error: error.message,
    };
    
    this.broadcastProgress(jobId, failureUpdate);
    await this.storage.publish(jobId, failureUpdate);
  }
  
  private scheduleCleanup(): void {
    // Clean up old jobs every hour
    setInterval(async () => {
      try {
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours
        const deleted = await this.storage.cleanupOldJobs(cutoff);
        if (deleted > 0) {
          logger.info('JOB-MANAGER', `Cleaned up ${deleted} old jobs`);
        }
      } catch (error) {
        logger.error('JOB-MANAGER', 'Cleanup failed', error);
      }
    }, 60 * 60 * 1000); // Every hour
  }
  
  // SSE Management (unchanged from original)
  registerSSEWriter(reportId: string, writer: SSEWriter): void {
    logger.debug('JOB-MANAGER', `Registering SSE writer for ${reportId}`);
    
    let writers = this.sseWriters.get(reportId);
    if (!writers) {
      writers = new Set<SSEWriter>();
      this.sseWriters.set(reportId, writers);
    }
    writers.add(writer);
    
    // Send current state from storage
    this.sendCurrentStateFromStorage(reportId, writer);
  }
  
  private async sendCurrentStateFromStorage(reportId: string, writer: SSEWriter): Promise<void> {
    try {
      // Get current progress from storage
      const progress = await this.storage.getProgress(reportId);
      if (progress) {
        const sseData = `data: ${JSON.stringify(progress)}\n\n`;
        writer.write(sseData);
        logger.debug('JOB-MANAGER', `Sent stored state to SSE writer for ${reportId}`);
      }
    } catch (error) {
      logger.error('JOB-MANAGER', `Failed to send stored state for ${reportId}`, error);
    }
  }
  
  private broadcastProgress(reportId: string, progressUpdate: ProgressUpdate): void {
    const writers = this.sseWriters.get(reportId);
    if (!writers || writers.size === 0) {
      return;
    }
    
    const sseData = `data: ${JSON.stringify(progressUpdate)}\n\n`;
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
  
  // Helper methods remain the same
  private getReportSteps(reportType: string, topic: string): ReportStep[] {
    // Same as original implementation
  }
  
  private simulateReportContent(reportType: string, topic: string, progress: number): string {
    // Same as original implementation
  }
}

// Export async singleton getter
export const getReportJobManager = () => ReportJobManager.getInstance();

// Context for job creation
export interface JobContext {
  chatId?: string;
  userId?: string;
  sessionId?: string;
}
```

### Updated SSE Endpoint

```typescript
// app/api/reports/[reportId]/stream/route.ts

import { getReportJobManager } from '@/lib/services/report-job-manager';
import type { SSEWriter } from '@/lib/services/report-job-manager';
import { logger } from '@/lib/utils/logger';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;
  
  logger.debug('SSE', `Client connecting to stream for ${reportId}`);
  
  // Get job manager instance (now async)
  const reportJobManager = await getReportJobManager();
  
  // Check if job exists in storage
  const job = await reportJobManager.getJobStatus(reportId);
  if (!job) {
    logger.debug('SSE', `Job not found for ${reportId}`);
    return new Response('Report not found', { status: 404 });
  }
  
  // If job is completed, might want to return the final state directly
  if (job.status === 'completed' && job.completedAt) {
    // Calculate if job completed recently (within last hour)
    const completedRecently = Date.now() - job.completedAt.getTime() < 60 * 60 * 1000;
    
    if (!completedRecently) {
      // Return final state as a simple JSON response
      const finalProgress = await reportJobManager.getJobProgress(reportId);
      return new Response(JSON.stringify(finalProgress), {
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  
  // Create SSE stream
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection event
      const encoder = new TextEncoder();
      const initialData = `event: connected\ndata: ${JSON.stringify({ 
        reportId, 
        message: 'Connected to report stream',
        jobStatus: job.status,
        timestamp: new Date().toISOString() 
      })}\n\n`;
      
      try {
        controller.enqueue(encoder.encode(initialData));
        
        // Create writer interface
        const customWriter: SSEWriter = {
          write: (data: string) => {
            try {
              controller.enqueue(encoder.encode(data));
            } catch (error) {
              logger.error('SSE', `Failed to write data for ${reportId}`, error);
            }
          }
        };
        
        // Register with job manager
        reportJobManager.registerSSEWriter(reportId, customWriter);
        
        // Subscribe to storage pub/sub if available
        reportJobManager.storage.subscribe?.(reportId, (update) => {
          try {
            const sseData = `data: ${JSON.stringify(update)}\n\n`;
            customWriter.write(sseData);
          } catch (error) {
            logger.error('SSE', `Failed to relay pub/sub update for ${reportId}`, error);
          }
        }).then(unsubscribe => {
          // Store unsubscribe function for cleanup
          controller.signal.addEventListener('abort', unsubscribe);
        });
        
      } catch (error) {
        logger.error('SSE', `Failed to initialize stream for ${reportId}`, error);
        controller.close();
      }
    },
    
    cancel() {
      logger.debug('SSE', `Client disconnected from ${reportId}`);
      reportJobManager.unregisterSSEWriter(reportId);
    }
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
```

### Updated Tool Implementation

```typescript
// lib/ai/tools/trigger-report-generation.ts

import { tool } from 'ai';
import { z } from 'zod';
import { getReportJobManager } from '@/lib/services/report-job-manager';
import { logger } from '@/lib/utils/logger';

export const triggerReportGeneration = tool({
  description: 'Generate comprehensive reports with live progress updates',
  inputSchema: z.object({
    topic: z.string(),
    reportType: z.enum(['market-analysis', 'comparison', 'research', 'general']),
  }),
  execute: async ({ topic, reportType }, { chatId, userId }) => {
    const reportId = `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    logger.info('TOOL', `triggerReportGeneration: ${reportId} for "${topic}"`);
    
    // Get job manager instance
    const reportJobManager = await getReportJobManager();
    
    // Start job with context
    await reportJobManager.startJob(
      reportId, 
      { topic, reportType },
      { chatId, userId }  // Pass context for association
    );
    
    const result = {
      reportId,
      status: 'started',
      topic,
      reportType,
      startedAt: new Date().toISOString(),
    };
    
    return result;
  },
});
```

## Implementation Strategies

### Redis Adapter Example

```typescript
// lib/services/storage/adapters/redis-adapter.ts

import { createClient, RedisClientType } from 'redis';
import { JobStorageAdapter, JobRecord, JobStatus, ProgressUpdate, JobEvent, JobFilter } from '../job-storage-adapter';

export class RedisAdapter implements JobStorageAdapter {
  private client: RedisClientType;
  private pubClient: RedisClientType;
  private subClient: RedisClientType;
  private keyPrefix: string;
  private ttl: number;
  
  constructor(config: RedisConfig) {
    this.keyPrefix = config.keyPrefix || 'jobs:';
    this.ttl = config.ttl || 86400; // 24 hours default
    
    // Create Redis clients
    this.client = createClient({ url: config.url });
    this.pubClient = createClient({ url: config.url });
    this.subClient = createClient({ url: config.url });
    
    // Connect all clients
    Promise.all([
      this.client.connect(),
      this.pubClient.connect(),
      this.subClient.connect(),
    ]).catch(error => {
      console.error('Failed to connect to Redis:', error);
      throw error;
    });
  }
  
  private getJobKey(jobId: string): string {
    return `${this.keyPrefix}${jobId}`;
  }
  
  private getProgressKey(jobId: string): string {
    return `${this.keyPrefix}${jobId}:progress`;
  }
  
  private getEventsKey(jobId: string): string {
    return `${this.keyPrefix}${jobId}:events`;
  }
  
  private getIndexKey(index: string, value: string): string {
    return `${this.keyPrefix}index:${index}:${value}`;
  }
  
  async createJob(job: JobRecord): Promise<void> {
    const key = this.getJobKey(job.id);
    const serialized = JSON.stringify(job);
    
    // Store job with TTL
    await this.client.setEx(key, this.ttl, serialized);
    
    // Create indexes
    if (job.chatId) {
      await this.client.sAdd(this.getIndexKey('chat', job.chatId), job.id);
    }
    if (job.userId) {
      await this.client.sAdd(this.getIndexKey('user', job.userId), job.id);
    }
    await this.client.sAdd(this.getIndexKey('status', job.status), job.id);
  }
  
  async updateJob(jobId: string, updates: Partial<JobRecord>): Promise<void> {
    const key = this.getJobKey(jobId);
    const existing = await this.getJob(jobId);
    
    if (!existing) {
      throw new Error(`Job ${jobId} not found`);
    }
    
    // Update indexes if status changed
    if (updates.status && updates.status !== existing.status) {
      await this.client.sRem(this.getIndexKey('status', existing.status), jobId);
      await this.client.sAdd(this.getIndexKey('status', updates.status), jobId);
    }
    
    // Merge updates
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    await this.client.setEx(key, this.ttl, JSON.stringify(updated));
  }
  
  async getJob(jobId: string): Promise<JobRecord | null> {
    const key = this.getJobKey(jobId);
    const data = await this.client.get(key);
    
    if (!data) return null;
    
    const job = JSON.parse(data);
    // Convert date strings back to Date objects
    job.createdAt = new Date(job.createdAt);
    job.updatedAt = new Date(job.updatedAt);
    if (job.startedAt) job.startedAt = new Date(job.startedAt);
    if (job.completedAt) job.completedAt = new Date(job.completedAt);
    if (job.expiresAt) job.expiresAt = new Date(job.expiresAt);
    
    return job;
  }
  
  async deleteJob(jobId: string): Promise<void> {
    const job = await this.getJob(jobId);
    if (!job) return;
    
    // Remove from indexes
    if (job.chatId) {
      await this.client.sRem(this.getIndexKey('chat', job.chatId), jobId);
    }
    if (job.userId) {
      await this.client.sRem(this.getIndexKey('user', job.userId), jobId);
    }
    await this.client.sRem(this.getIndexKey('status', job.status), jobId);
    
    // Delete job and related keys
    await this.client.del([
      this.getJobKey(jobId),
      this.getProgressKey(jobId),
      this.getEventsKey(jobId),
    ]);
  }
  
  async getJobsByStatus(status: JobStatus): Promise<JobRecord[]> {
    const jobIds = await this.client.sMembers(this.getIndexKey('status', status));
    const jobs = await Promise.all(jobIds.map(id => this.getJob(id)));
    return jobs.filter(job => job !== null) as JobRecord[];
  }
  
  async getJobsByChatId(chatId: string): Promise<JobRecord[]> {
    const jobIds = await this.client.sMembers(this.getIndexKey('chat', chatId));
    const jobs = await Promise.all(jobIds.map(id => this.getJob(id)));
    return jobs.filter(job => job !== null) as JobRecord[];
  }
  
  async updateProgress(jobId: string, progress: ProgressUpdate): Promise<void> {
    const key = this.getProgressKey(jobId);
    await this.client.setEx(key, this.ttl, JSON.stringify(progress));
  }
  
  async getProgress(jobId: string): Promise<ProgressUpdate | null> {
    const key = this.getProgressKey(jobId);
    const data = await this.client.get(key);
    
    if (!data) return null;
    
    const progress = JSON.parse(data);
    progress.timestamp = new Date(progress.timestamp);
    return progress;
  }
  
  async appendEvent(jobId: string, event: JobEvent): Promise<void> {
    const key = this.getEventsKey(jobId);
    await this.client.rPush(key, JSON.stringify(event));
    await this.client.expire(key, this.ttl);
  }
  
  async getEvents(jobId: string, afterSequence?: number): Promise<JobEvent[]> {
    const key = this.getEventsKey(jobId);
    const events = await this.client.lRange(key, afterSequence || 0, -1);
    return events.map(e => {
      const event = JSON.parse(e);
      event.timestamp = new Date(event.timestamp);
      return event;
    });
  }
  
  async subscribe(jobId: string, callback: (update: ProgressUpdate) => void): Promise<() => void> {
    const channel = `${this.keyPrefix}updates:${jobId}`;
    
    const listener = (message: string) => {
      try {
        const update = JSON.parse(message);
        update.timestamp = new Date(update.timestamp);
        callback(update);
      } catch (error) {
        console.error('Failed to parse update:', error);
      }
    };
    
    await this.subClient.subscribe(channel, listener);
    
    // Return unsubscribe function
    return async () => {
      await this.subClient.unsubscribe(channel);
    };
  }
  
  async publish(jobId: string, update: ProgressUpdate): Promise<void> {
    const channel = `${this.keyPrefix}updates:${jobId}`;
    await this.pubClient.publish(channel, JSON.stringify(update));
  }
  
  async cleanupOldJobs(olderThan: Date): Promise<number> {
    // Redis TTL handles most cleanup, but we can still clean up indexes
    let cleaned = 0;
    
    // Get all job IDs from all status indexes
    const allStatuses = Object.values(JobStatus);
    for (const status of allStatuses) {
      const jobIds = await this.client.sMembers(this.getIndexKey('status', status));
      
      for (const jobId of jobIds) {
        const job = await this.getJob(jobId);
        if (!job || (job.createdAt && job.createdAt < olderThan)) {
          await this.deleteJob(jobId);
          cleaned++;
        }
      }
    }
    
    return cleaned;
  }
  
  async healthCheck(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch {
      return false;
    }
  }
  
  async getJobs(filter: JobFilter): Promise<JobRecord[]> {
    // Complex filtering would require additional indexes or scanning
    // For simplicity, we'll implement basic filtering
    let jobIds: string[] = [];
    
    if (filter.status) {
      jobIds = await this.client.sMembers(this.getIndexKey('status', filter.status));
    } else if (filter.chatId) {
      jobIds = await this.client.sMembers(this.getIndexKey('chat', filter.chatId));
    } else if (filter.userId) {
      jobIds = await this.client.sMembers(this.getIndexKey('user', filter.userId));
    } else {
      // Get all jobs (expensive operation)
      const allStatuses = Object.values(JobStatus);
      const allJobIdSets = await Promise.all(
        allStatuses.map(status => this.client.sMembers(this.getIndexKey('status', status)))
      );
      jobIds = [...new Set(allJobIdSets.flat())];
    }
    
    // Fetch and filter jobs
    const jobs = await Promise.all(jobIds.map(id => this.getJob(id)));
    let filtered = jobs.filter(job => job !== null) as JobRecord[];
    
    // Apply additional filters
    if (filter.createdAfter) {
      filtered = filtered.filter(job => job.createdAt >= filter.createdAfter!);
    }
    if (filter.createdBefore) {
      filtered = filtered.filter(job => job.createdAt <= filter.createdBefore!);
    }
    if (filter.type) {
      filtered = filtered.filter(job => job.type === filter.type);
    }
    
    // Apply pagination
    if (filter.offset) {
      filtered = filtered.slice(filter.offset);
    }
    if (filter.limit) {
      filtered = filtered.slice(0, filter.limit);
    }
    
    return filtered;
  }
}

interface RedisConfig {
  url?: string;
  keyPrefix?: string;
  ttl?: number;
}
```

### PostgreSQL Schema

```sql
-- migrations/001_create_jobs_table.sql

CREATE TABLE IF NOT EXISTS jobs (
  id VARCHAR(255) PRIMARY KEY,
  chat_id VARCHAR(255),
  user_id VARCHAR(255),
  type VARCHAR(100) NOT NULL,
  params JSONB NOT NULL,
  status VARCHAR(50) NOT NULL,
  progress INTEGER DEFAULT 0,
  current_step TEXT,
  result JSONB,
  error TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for efficient queries
CREATE INDEX idx_jobs_chat_id ON jobs(chat_id);
CREATE INDEX idx_jobs_user_id ON jobs(user_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_type ON jobs(type);
CREATE INDEX idx_jobs_created_at ON jobs(created_at);
CREATE INDEX idx_jobs_expires_at ON jobs(expires_at);

-- Progress tracking table
CREATE TABLE IF NOT EXISTS job_progress (
  job_id VARCHAR(255) PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  progress INTEGER NOT NULL,
  current_step TEXT,
  details TEXT,
  content TEXT,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  is_complete BOOLEAN DEFAULT FALSE,
  error TEXT
);

-- Event sourcing table
CREATE TABLE IF NOT EXISTS job_events (
  id SERIAL PRIMARY KEY,
  job_id VARCHAR(255) REFERENCES jobs(id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL,
  type VARCHAR(50) NOT NULL,
  data JSONB,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  UNIQUE(job_id, sequence)
);

CREATE INDEX idx_job_events_job_id ON job_events(job_id);
CREATE INDEX idx_job_events_timestamp ON job_events(timestamp);
```

## Migration Path

### Phase 1: Dual Mode Operation

```typescript
// lib/services/migration/dual-mode-manager.ts

class DualModeJobManager {
  private inMemoryManager: InMemoryJobManager;
  private persistentManager: PersistentJobManager;
  private migrationMode: 'read-old-write-both' | 'read-both-write-new' | 'read-new-write-new';
  
  async startJob(jobId: string, params: any): Promise<void> {
    if (this.migrationMode === 'read-old-write-both') {
      // Write to both systems
      await Promise.all([
        this.inMemoryManager.startJob(jobId, params),
        this.persistentManager.startJob(jobId, params).catch(e => {
          console.error('Failed to write to persistent storage:', e);
        })
      ]);
    } else {
      // Write only to new system
      await this.persistentManager.startJob(jobId, params);
    }
  }
  
  async getJob(jobId: string): Promise<JobRecord | null> {
    if (this.migrationMode === 'read-old-write-both') {
      // Read from old system
      return this.inMemoryManager.getJob(jobId);
    } else if (this.migrationMode === 'read-both-write-new') {
      // Try new system first, fall back to old
      const job = await this.persistentManager.getJob(jobId);
      if (job) return job;
      return this.inMemoryManager.getJob(jobId);
    } else {
      // Read only from new system
      return this.persistentManager.getJob(jobId);
    }
  }
}
```

### Phase 2: Data Migration Script

```typescript
// scripts/migrate-jobs.ts

async function migrateExistingJobs() {
  const inMemoryJobs = await getInMemoryJobs();
  const storage = await StorageFactory.create();
  
  for (const job of inMemoryJobs) {
    try {
      await storage.createJob(job);
      console.log(`Migrated job ${job.id}`);
    } catch (error) {
      console.error(`Failed to migrate job ${job.id}:`, error);
    }
  }
}
```

## Serverless Considerations

### Edge Function Compatibility

```typescript
// lib/services/storage/edge-compatible-adapter.ts

class EdgeCompatibleAdapter implements JobStorageAdapter {
  constructor(private config: EdgeConfig) {
    // Use KV storage or external API
  }
  
  async createJob(job: JobRecord): Promise<void> {
    // Use Vercel KV, Upstash, or Planetscale
    await fetch(`${this.config.apiUrl}/jobs`, {
      method: 'POST',
      body: JSON.stringify(job),
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }
}
```

### Serverless Job Processing

```typescript
// lib/services/serverless-job-processor.ts

class ServerlessJobProcessor {
  async processJob(jobId: string): Promise<void> {
    // Use external queue service
    await this.queueService.enqueue({
      type: 'process-job',
      jobId,
      attempts: 0,
      maxAttempts: 3,
    });
  }
  
  // Webhook endpoint for queue service
  async handleQueueMessage(message: QueueMessage): Promise<void> {
    const { jobId, step } = message;
    
    // Process one step at a time
    const job = await this.storage.getJob(jobId);
    if (!job) return;
    
    // Do work for current step
    await this.processStep(job, step);
    
    // Queue next step if not complete
    if (step < job.totalSteps) {
      await this.queueService.enqueue({
        type: 'process-job',
        jobId,
        step: step + 1,
      });
    }
  }
}
```

## Best Practices

### 1. Storage Selection Guide

| Storage Type | Best For | Pros | Cons |
|-------------|----------|------|------|
| **Redis** | High-performance, real-time updates | Fast, pub/sub support, TTL | Requires Redis instance, memory limited |
| **PostgreSQL** | Complex queries, long-term storage | ACID compliance, complex queries | Slower for real-time, requires DB |
| **DynamoDB** | Serverless, auto-scaling | Managed, scalable, serverless | AWS specific, eventual consistency |
| **In-Memory** | Development, testing | Simple, fast | No persistence, single instance |

### 2. Error Handling Patterns

```typescript
class ResilientJobManager {
  private async withRetry<T>(
    operation: () => Promise<T>,
    maxAttempts = 3
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < maxAttempts) {
          // Exponential backoff
          await new Promise(resolve => 
            setTimeout(resolve, Math.pow(2, attempt) * 1000)
          );
        }
      }
    }
    
    throw lastError!;
  }
  
  async startJob(jobId: string, params: any): Promise<void> {
    await this.withRetry(() => 
      this.storage.createJob({ id: jobId, params, /* ... */ })
    );
  }
}
```

### 3. Monitoring and Observability

```typescript
class MonitoredJobManager {
  private metrics: MetricsClient;
  
  async startJob(jobId: string, params: any): Promise<void> {
    const startTime = Date.now();
    
    try {
      await this.storage.createJob(/* ... */);
      
      this.metrics.increment('jobs.started', {
        type: params.type,
        status: 'success',
      });
    } catch (error) {
      this.metrics.increment('jobs.started', {
        type: params.type,
        status: 'error',
      });
      throw error;
    } finally {
      this.metrics.histogram('jobs.start.duration', Date.now() - startTime);
    }
  }
}
```

### 4. Security Considerations

```typescript
class SecureJobManager {
  async getJob(jobId: string, userId?: string): Promise<JobRecord | null> {
    const job = await this.storage.getJob(jobId);
    
    if (!job) return null;
    
    // Verify user has access to this job
    if (userId && job.userId && job.userId !== userId) {
      throw new Error('Unauthorized access to job');
    }
    
    // Sanitize sensitive data if needed
    if (job.metadata?.sensitive) {
      delete job.metadata.sensitive;
    }
    
    return job;
  }
}
```

## Conclusion

This persistent storage architecture solves the critical limitation of data loss on server restart while maintaining the real-time streaming capabilities of the original system. The adapter pattern provides flexibility to choose the most appropriate storage backend for your specific requirements, whether that's Redis for speed, PostgreSQL for reliability, or DynamoDB for serverless deployments.

Key benefits of this architecture:

1. **Data Persistence**: Jobs survive server restarts and deployments
2. **Horizontal Scaling**: Multiple servers can share job state
3. **Flexibility**: Swap storage backends without changing application code
4. **Recovery**: Handle stalled jobs and server crashes gracefully
5. **Observability**: Track job history and performance metrics
6. **Serverless Ready**: Compatible with edge functions and serverless deployments

The migration path ensures zero downtime during the transition from in-memory to persistent storage, and the dual-mode operation provides a safety net during the migration process.