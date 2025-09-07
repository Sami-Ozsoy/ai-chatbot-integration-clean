import {
  customProvider,
} from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import {
  artifactModel,
  chatModel,
  reasoningModel,
  titleModel,
} from './models.test';
import { isTestEnvironment } from '../constants';

// Configure Google with Helicone logging
const google = process.env.HELICONE_API_KEY 
  ? createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_API_KEY,
      baseURL: "https://gateway.helicone.ai/v1beta",
      headers: {
        "Helicone-Auth": `Bearer ${process.env.HELICONE_API_KEY}`,
        "Helicone-Target-URL": "https://generativelanguage.googleapis.com",
      },
    })
  : createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_API_KEY,
    });

export const myProvider = isTestEnvironment
  ? customProvider({
      languageModels: {
        'chat-model': chatModel,
        'chat-model-reasoning': reasoningModel,
        'title-model': titleModel,
        'artifact-model': artifactModel,
      },
    })
  : customProvider({
      languageModels: {
        'chat-model': google('gemini-2.5-flash'),
        'chat-model-reasoning': google('gemini-2.5-flash'), // Use gemini-2.5-flash for native thinking
        'title-model': google('gemini-2.5-flash'),
        'artifact-model': google('gemini-2.5-flash'),
      },
    });
