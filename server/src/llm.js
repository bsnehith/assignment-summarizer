import OpenAI from 'openai';
import { buildSummarizerPrompt } from './prompt.js';
import { parseModelJson, validateOutputShape } from './validate.js';

const API_KEY = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || process.env.OPENAI_MODEL || 'gemini-3-flash-preview';
const BASE_URL =
  process.env.GEMINI_BASE_URL ||
  process.env.OPENAI_BASE_URL ||
  'https://generativelanguage.googleapis.com/v1beta/openai';

if (!API_KEY) {
  console.warn(
    'GEMINI_API_KEY is missing. Add it to server/.env before calling /api/summarize.'
  );
}

const client = new OpenAI({
  apiKey: API_KEY,
  baseURL: BASE_URL,
});

export async function summarizeText(inputText) {
  if (!API_KEY) {
    const error = new Error('Server is missing GEMINI_API_KEY.');
    error.code = 'MISSING_API_KEY';
    throw error;
  }

  const prompt = buildSummarizerPrompt(inputText);

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content:
          'You are a strict JSON information extractor. Return only valid JSON.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const content = completion.choices?.[0]?.message?.content;
  if (!content) {
    const error = new Error('Model returned an empty response.');
    error.code = 'EMPTY_MODEL_RESPONSE';
    throw error;
  }

  const parsed = parseModelJson(content);
  if (!parsed) {
    const error = new Error('Model response is not valid JSON.');
    error.code = 'INVALID_JSON';
    throw error;
  }

  const validated = validateOutputShape(parsed);
  if (!validated.valid) {
    const error = new Error(validated.error);
    error.code = 'INVALID_OUTPUT_SHAPE';
    throw error;
  }

  return validated.value;
}
