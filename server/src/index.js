import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import chalk from 'chalk';
import { summarizeText } from './llm.js';
import { validateInputText } from './validate.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Not allowed by CORS.'));
    },
  })
);

app.use(express.json({ limit: '1mb' }));

// Basic request logger to show method, route, status, and duration.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusText = String(res.statusCode);
    const coloredStatus =
      res.statusCode >= 500
        ? chalk.red(statusText)
        : res.statusCode >= 400
          ? chalk.yellow(statusText)
          : chalk.green(statusText);

    console.log(
      `${chalk.cyan(req.method)} ${req.originalUrl} ${coloredStatus} - ${duration}ms`
    );
  });
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'assignment-summarizer-api' });
});

app.post('/api/summarize', async (req, res) => {
  const inputValidation = validateInputText(req.body?.text);
  if (!inputValidation.valid) {
    return res.status(400).json({ error: inputValidation.error });
  }

  try {
    const result = await summarizeText(inputValidation.value);
    return res.status(200).json(result);
  } catch (error) {
    console.error(chalk.red('Summarization error:'), error);

    if (error?.code === 'MISSING_API_KEY') {
      return res.status(500).json({
        error: 'Server configuration error: missing GEMINI_API_KEY.',
      });
    }

    if (error?.status === 429 || error?.code === 'insufficient_quota') {
      return res.status(429).json({
        error:
          'Quota exceeded for the LLM provider. Please check billing/usage and try again.',
      });
    }

    if (error?.code === 'INVALID_JSON' || error?.code === 'INVALID_OUTPUT_SHAPE') {
      return res.status(502).json({
        error:
          'Model returned an invalid format. Please try again with clearer input.',
      });
    }

    return res.status(500).json({
      error: 'Failed to summarize text. Please try again.',
    });
  }
});

app.use((err, _req, res, _next) => {
  console.error(chalk.red('Unhandled server error:'), err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(chalk.green(`Server running on http://localhost:${PORT}`));
});
