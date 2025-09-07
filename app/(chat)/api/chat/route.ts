import {
  convertToModelMessages,
  createUIMessageStream,
  JsonToSseTransformStream,
  smoothStream,
  stepCountIs,
  streamText,
} from 'ai';
import { auth } from '@/app/(auth)/auth';
import { type RequestHints, systemPrompt } from '@/lib/ai/prompts';
import {
  createStreamId,
} from '@/lib/db/queries';
// Client-side persistence - saveChat, saveMessages, getChatById, getMessagesByChatId handled on client
import { generateUUID } from '@/lib/utils';
import { createDocument } from '@/lib/ai/tools/create-document';
import { updateDocument } from '@/lib/ai/tools/update-document';
import { requestSuggestions } from '@/lib/ai/tools/request-suggestions';
import { getWeather } from '@/lib/ai/tools/get-weather';
import { triggerReportGeneration } from '@/lib/ai/tools/trigger-report-generation';
import { isProductionEnvironment } from '@/lib/constants';
import { myProvider } from '@/lib/ai/providers';
import { geolocation } from '@vercel/functions';
import { ChatSDKError } from '@/lib/errors';
import type { ChatMessage } from '@/lib/types';
import type { ChatModel } from '@/lib/ai/models';
import type { VisibilityType } from '@/components/visibility-selector';
import { runs } from '@trigger.dev/sdk/v3';
import { reportMappingService } from '@/lib/services/report-mapping';
import { logger } from '@/lib/utils/logger';

export const maxDuration = 60;

interface RequestBody {
  id: string;
  messages: ChatMessage[];
  selectedChatModel: ChatModel['id'];
  selectedVisibilityType: VisibilityType;
}

async function enrichModelMessages(modelMessages: any[]): Promise<any[]> {
  // Deep clone to avoid mutating original
  const enrichedMessages = JSON.parse(JSON.stringify(modelMessages));
  
  // Iterate through all messages
  for (const message of enrichedMessages) {
    // Only process tool result messages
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
          
          // Try to get runId from tool output first, then from mapping service
          const runId = content.output.value.triggerDevRunId || 
                       await reportMappingService.getRunId(reportId);
          
          if (runId) {
            try {
              const run = await runs.retrieve(runId);
              
              if (run?.metadata?.status) {
                const statusData = run.metadata.status;
                const pdfName = run.metadata.pdfName;
                
                // Build enriched output with real Trigger.dev data
                const enrichedValue: any = {
                  // Original data preserved
                  reportId: content.output.value.reportId,
                  topic: content.output.value.topic,
                  reportType: content.output.value.reportType,
                  startedAt: content.output.value.startedAt,
                  triggerDevRunId: content.output.value.triggerDevRunId,
                  
                  // Live data from Trigger.dev
                  status: run.status,
                  progress: statusData.progress || 0,
                  currentStatus: statusData.label || '',
                  currentDetails: statusData.details || statusData.label,
                  isComplete: statusData.progress === 100,
                  pdfUrl: pdfName ? `/api/pdf/${pdfName}` : undefined,
                  lastUpdated: new Date().toISOString()
                };
                
                // Add completion time if available
                if (run.finishedAt) {
                  enrichedValue.completedAt = run.finishedAt;
                }
                
                // Replace the output value while maintaining the proper structure
                message.content[i] = {
                  ...content,
                  output: {
                    type: 'json',
                    value: enrichedValue
                  }
                };
                
                logger.debug('ENRICHMENT', `Report ${reportId} enriched with Trigger.dev data: ${statusData.progress}% - ${statusData.label}`);
              }
            } catch (error) {
              logger.error('ENRICHMENT', `Failed to enrich message for run ${runId}:`, error);
            }
          }
        }
      }
    }
  }
  
  return enrichedMessages;
}

export async function POST(request: Request) {
  let requestBody: RequestBody;

  try {
    const json = await request.json();
    
    // Basic validation
    if (!json.id || !json.messages || !json.selectedChatModel || !json.selectedVisibilityType) {
      return new ChatSDKError('bad_request:api').toResponse();
    }
    
    requestBody = json as RequestBody;
  } catch (_) {
    return new ChatSDKError('bad_request:api').toResponse();
  }

  try {
    const {
      id,
      messages,
      selectedChatModel,
      selectedVisibilityType,
    } = requestBody;

    const session = await auth();

    if (!session?.user) {
      return new ChatSDKError('unauthorized:chat').toResponse();
    }


    // TODO: Implement localStorage-based rate limiting if needed
    // const messageCount = await getMessageCountByUserId({
    //   id: session.user.id,
    //   differenceInHours: 24,
    // });

    // if (messageCount > entitlementsByUserType[userType].maxMessagesPerDay) {
    //   return new ChatSDKError('rate_limit:chat').toResponse();
    // }

    // Client handles persistence and sends full message history
    // Server uses all messages for context
    const uiMessages = messages;

    logger.debug('CHAT', `Processing conversation with ${uiMessages.length} messages`);
    
    // Convert to model messages first
    const modelMessages = convertToModelMessages(uiMessages);
    
    // Log full message details if LOG_LEVEL=DEBUG and VERBOSE_DEBUG=true
    if (process.env.VERBOSE_DEBUG === 'true') {
      // Summarize messages to avoid huge logs
      const summarizeMessages = (messages: any[]) => {
        return messages.map((msg, idx) => {
          const summary: any = { 
            index: idx,
            role: msg.role || msg.id 
          };
          
          // For UI messages with parts
          if (msg.parts) {
            summary.parts = msg.parts.map((part: any) => {
              if (part.type === 'text') return { type: 'text', text: part.text?.substring(0, 100) + (part.text?.length > 100 ? '...' : '') };
              if (part.type === 'step-start') return { type: 'step-start' };
              if (part.type?.startsWith('tool-')) return { type: part.type, toolCallId: part.toolCallId };
              return { type: part.type };
            }).filter((p: any) => p.type !== 'step-start'); // Filter out step-start
          }
          
          // For model messages with content
          if (msg.content) {
            if (Array.isArray(msg.content)) {
              summary.content = msg.content.map((c: any) => {
                if (c.type === 'text') return { type: 'text', text: c.text?.substring(0, 100) + (c.text?.length > 100 ? '...' : '') };
                if (c.type === 'tool-call') return { type: 'tool-call', toolName: c.toolName };
                if (c.type === 'tool-result') {
                  const result: any = { type: 'tool-result', toolName: c.toolName };
                  // Summarize large tool outputs (like weather data)
                  if (c.output?.value && typeof c.output.value === 'object') {
                    const keys = Object.keys(c.output.value);
                    result.outputKeys = keys.slice(0, 5);
                    if (keys.length > 5) result.outputKeys.push(`... +${keys.length - 5} more`);
                  }
                  return result;
                }
                return { type: c.type };
              });
            } else {
              summary.content = typeof msg.content === 'string' 
                ? msg.content.substring(0, 100) + (msg.content.length > 100 ? '...' : '')
                : msg.content;
            }
          }
          
          return summary;
        });
      };
      
      logger.debug('CHAT', 'UI Messages Summary:', summarizeMessages(uiMessages));
      logger.debug('CHAT', 'Model Messages Summary:', summarizeMessages(modelMessages));
    }
    
    // Then enrich the model messages with current report statuses
    const enrichedModelMessages = await enrichModelMessages(modelMessages);
    logger.debug('CHAT', `Enriched ${modelMessages.length} messages for model`);

    const { longitude, latitude, city, country } = geolocation(request);

    const requestHints: RequestHints = {
      longitude,
      latitude,
      city,
      country,
    };

    // Messages are saved on the client side

    const streamId = generateUUID();
    await createStreamId({ streamId, chatId: id });

    const stream = createUIMessageStream({
      execute: ({ writer: dataStream }) => {
        const result = streamText({
          model: myProvider.languageModel(selectedChatModel),
          system: systemPrompt({ selectedChatModel, requestHints }),
          messages: enrichedModelMessages,
          stopWhen: stepCountIs(5),
          experimental_activeTools:
            selectedChatModel === 'chat-model-reasoning'
              ? []
              : [
                  'getWeather',
                  'createDocument',
                  'updateDocument',
                  'requestSuggestions',
                  'triggerReportGeneration',
                ],
          experimental_transform: smoothStream({ chunking: 'word' }),
          // Enable Gemini 2.5 native thinking for reasoning model
          ...(selectedChatModel === 'chat-model-reasoning' && {
            providerOptions: {
              google: {
                thinkingConfig: {
                  thinkingBudget: 8192,
                  includeThoughts: true,
                },
              },
            },
          }),
          tools: {
            getWeather,
            createDocument: createDocument({ session, dataStream }),
            updateDocument: updateDocument({ session, dataStream }),
            requestSuggestions: requestSuggestions({
              session,
              dataStream,
            }),
            triggerReportGeneration,
          },
          experimental_telemetry: {
            isEnabled: isProductionEnvironment,
            functionId: 'stream-text',
          },
        });

        result.consumeStream();

        dataStream.merge(
          result.toUIMessageStream({
            sendReasoning: true,
          }),
        );
      },
      generateId: generateUUID,
      onFinish: async () => {
        // Messages are saved on the client side
      },
      onError: () => {
        return 'Oops, an error occurred!';
      },
    });

    return new Response(stream.pipeThrough(new JsonToSseTransformStream()));
  } catch (error) {
    if (error instanceof ChatSDKError) {
      return error.toResponse();
    }
  }
}

export async function DELETE(_request: Request) {
  // TODO: Implement localStorage-based chat deletion
  // For now, deletion is handled client-side
  return new ChatSDKError('bad_request:api').toResponse();
}
