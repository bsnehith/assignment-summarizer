import { z } from 'zod';

const inputSchema = z.object({
  text: z
    .string({ invalid_type_error: 'Input text must be a string.' })
    .trim()
    .min(1, 'Input text is required.')
    .max(12000, 'Input text is too long. Please keep it under 12,000 characters.'),
});

const outputSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(1, 'summary must be a non-empty string.')
    .refine(isSingleSentence, 'summary must be exactly one sentence.'),
  keyPoints: z
    .array(z.string().trim().min(1, 'Each key point must be a non-empty string.'))
    .length(3, 'keyPoints must contain exactly 3 items.'),
  sentiment: z.enum(['positive', 'neutral', 'negative'], {
    errorMap: () => ({
      message: 'sentiment must be one of: positive, neutral, negative.',
    }),
  }),
});

export function validateInputText(text) {
  const parsed = inputSchema.safeParse({ text });
  if (!parsed.success) {
    return {
      valid: false,
      error: parsed.error.issues[0]?.message || 'Invalid input.',
    };
  }

  return { valid: true, value: parsed.data.text };
}

export function parseModelJson(rawContent) {
  const directParse = tryParseJson(rawContent);
  if (directParse) {
    return directParse;
  }

  const fencedMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    const fencedParse = tryParseJson(fencedMatch[1]);
    if (fencedParse) {
      return fencedParse;
    }
  }

  const objectMatch = rawContent.match(/\{[\s\S]*\}/);
  if (objectMatch?.[0]) {
    const objectParse = tryParseJson(objectMatch[0]);
    if (objectParse) {
      return objectParse;
    }
  }

  return null;
}

export function validateOutputShape(data) {
  const parsed = outputSchema.safeParse(data);
  if (!parsed.success) {
    return {
      valid: false,
      error: parsed.error.issues[0]?.message || 'Invalid output shape.',
    };
  }

  return {
    valid: true,
    value: {
      summary: parsed.data.summary,
      keyPoints: parsed.data.keyPoints,
      sentiment: parsed.data.sentiment,
    },
  };
}

function tryParseJson(input) {
  try {
    return JSON.parse(input);
  } catch {
    return null;
  }
}

function isSingleSentence(text) {
  const cleaned = text.trim();
  const sentenceMatches = cleaned.match(/[.!?]+(?=\s|$)/g) || [];
  return sentenceMatches.length === 1;
}
