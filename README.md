# AI Developer Intern Assignment - Assignment Summarizer

A minimal full-stack app that accepts unstructured text, sends it to an LLM, and returns a structured result:

- `summary` (exactly one sentence)
- `keyPoints` (exactly 3 points)
- `sentiment` (`positive | neutral | negative`)

The project is intentionally small, readable, and easy to explain in an interview.

## Tech Stack

- Frontend: React + Vite + Axios
- Backend: Node.js + Express
- LLM: OpenAI-compatible SDK configured for Gemini endpoint
- Utilities: dotenv, cors, zod, chalk

### Why Gemini API

I used Gemini via an OpenAI-compatible endpoint because it is easy to integrate with the OpenAI SDK, fast for short summarization tasks, and practical for rapid prototyping in a take-home assignment.

## Project Structure

```text
assignment-summarizer/
  client/
    src/
      App.jsx
      App.css
      index.css
      components/
        ResultCard.jsx
    .env.example
    package.json
    vite.config.js
  server/
    src/
      index.js
      llm.js
      prompt.js
      validate.js
    .env.example
    package.json
  README.md
```

## Setup Instructions

### 1) Clone and open project

```bash
git clone <your-repo-url>
cd assignment-summarizer
```

### 2) Install dependencies

```bash
cd server
npm install
cd ../client
npm install
```

### 3) Configure environment variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3-flash-preview
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
```

For local frontend development, no `client/.env` is required.
`VITE_API_BASE_URL` can stay empty because Vite proxy forwards `/api` to `http://localhost:5000`.

### 4) Run backend

```bash
cd server
npm run dev
```

Backend runs on `http://localhost:5000`.

### 5) Run frontend

```bash
cd client
npm run dev
```

Frontend runs on `http://localhost:5173`.

## API Contract

### `POST /api/summarize`

Request body:

```json
{
  "text": "Unstructured input text..."
}
```

Success response:

```json
{
  "summary": "The beta launch received positive feedback while the team planned performance and export improvements.",
  "keyPoints": [
    "Users liked the simple interface and summaries.",
    "Bulk uploads caused performance issues.",
    "Engineering will optimize API speed and add PDF export."
  ],
  "sentiment": "positive"
}
```

## Prompt Design

The backend prompt enforces strict JSON output with fixed keys and constraints:

- one-sentence `summary`
- exactly 3 `keyPoints`
- `sentiment` in allowed labels only
- no markdown, no extra keys

This reduces parsing errors and keeps output predictable.

## Error Handling

Handled scenarios:

- Empty or invalid input text
- Missing API key
- Invalid model output (non-JSON / wrong shape)
- Quota/rate-limit errors from provider (returns clear `429` message)
- Generic provider/network failures
- Schema-safe validation for request and response data using `zod`

## Real Example Output

### Input

Yesterday our product team met to review the beta launch results for the new student assignment app. Most users said the interface is easy to understand, and teachers liked that they could quickly see summaries instead of reading long submissions. However, a few users reported slow loading when many assignments were uploaded at once, and one school requested support for exporting results to PDF. The engineering team agreed to optimize API response times this week and add export functionality in the next sprint. Overall, the launch feedback was encouraging, with higher engagement than expected and several useful improvement requests.

### Output

- Summary: The beta launch of the student assignment app received positive feedback for its interface and summaries, while the team plans to address performance issues and add a PDF export feature.
- Key Points:
  - Users praised the intuitive interface and teacher-focused summaries.
  - Performance issues were noted during bulk assignment uploads.
  - Engineering will prioritize API optimization and PDF export functionality.
- Sentiment: positive

## Screenshots

### Input Screen

![Input Screen](docs/screenshots/input-screen.png)

### Result Screen

![Result Screen](docs/screenshots/result-screen.png)

## Trade-offs and Shortcuts

- Implemented a single focused endpoint (`/api/summarize`) for clarity.
- Used prompt + schema validation (`zod`) to keep output strict and predictable.
- Kept UI intentionally simple and responsive to focus on LLM integration.
- Skipped authentication because it was not required for this assignment.

## Future Improvements

- Add file upload support (txt/pdf/docx extraction)
- Add retry/backoff for transient provider failures
- Add test coverage for validation and API route
- Add optional output schema customization

