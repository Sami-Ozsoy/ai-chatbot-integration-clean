import { createGoogleGenerativeAI } from '@ai-sdk/google';

// Configure Google with Helicone logging for trigger.dev tasks
const createGoogleWithHelicone = () => {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const heliconeKey = process.env.HELICONE_API_KEY;
  
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY environment variable is required");
  }
  
  if (!heliconeKey) {
    console.warn("HELICONE_API_KEY not found - using direct Google API");
    return createGoogleGenerativeAI({ apiKey });
  }
  
  return createGoogleGenerativeAI({
    apiKey,
    baseURL: "https://gateway.helicone.ai/v1beta",
    headers: {
      "Helicone-Auth": `Bearer ${heliconeKey}`,
      "Helicone-Target-URL": "https://generativelanguage.googleapis.com",
    },
  });
};

const googleClient = createGoogleWithHelicone();

// Three model options with different capabilities
export const proModel = googleClient("gemini-2.5-pro");
export const flashModel = googleClient("gemini-2.5-flash");
export const flashLiteModel = googleClient("gemini-2.5-flash-lite");

// Default export for backward compatibility
export const mainModel = flashLiteModel;

// Helper function to get tracking headers for session correlation
export const getTrackingHeaders = (
  sessionId: string,
  sessionPath: string,
  reportId?: string,
  taskType?: string,
  modelType?: string
) => {
  const trackingHeaders: Record<string, string> = {
    "Helicone-Session-Id": sessionId,
    "Helicone-Session-Path": sessionPath,
    "Helicone-Session-Name": "Healthcare Facility Report Generation",
    "Helicone-Property-Environment": process.env.NODE_ENV || "development",
  };
  
  if (modelType) {
    trackingHeaders["Helicone-Property-ModelType"] = modelType;
  }
  
  if (reportId) {
    trackingHeaders["Helicone-Property-ReportId"] = reportId;
  }
  
  if (taskType) {
    trackingHeaders["Helicone-Property-TaskType"] = taskType;
  }
  
  return trackingHeaders;
};
