import { useMemo, useState } from 'react';
import axios from 'axios';
import ResultCard from './components/ResultCard';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const initialResult = {
  summary: '',
  keyPoints: [],
  sentiment: '',
};

const sampleInputs = [
  {
    id: 'product',
    label: 'Product update sample',
    text: 'Yesterday our product team met to review the beta launch results for the new student assignment app. Most users said the interface is easy to understand, and teachers liked that they could quickly see summaries instead of reading long submissions. However, a few users reported slow loading when many assignments were uploaded at once, and one school requested support for exporting results to PDF. The engineering team agreed to optimize API response times this week and add export functionality in the next sprint. Overall, the launch feedback was encouraging, with higher engagement than expected and several useful improvement requests.',
  },
  {
    id: 'incident',
    label: 'Incident report sample',
    text: 'The latest release caused multiple issues in production. Users reported frequent login timeouts and some were unable to submit assignments on time. Support ticket volume increased, and teachers said they had to manually collect submissions. The team deployed a hotfix, but performance remained unstable during peak hours. Management requested a rollback plan and a full incident review.',
  },
];

function App() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(initialResult);
  const [copied, setCopied] = useState(false);

  const hasResult = useMemo(() => {
    return Boolean(result.summary || result.keyPoints.length || result.sentiment);
  }, [result]);
  const wordCount = useMemo(() => {
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
  }, [text]);
  const charCount = text.length;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedText = text.trim();

    if (!trimmedText) {
      setError('Please paste some text before submitting.');
      setResult(initialResult);
      return;
    }

    setLoading(true);
    setError('');
    setCopied(false);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/summarize`, {
        text: trimmedText,
      });

      const payload = response.data || {};
      setResult({
        summary: payload.summary || '',
        keyPoints: Array.isArray(payload.keyPoints) ? payload.keyPoints : [],
        sentiment: payload.sentiment || '',
      });
    } catch (requestError) {
      const message =
        requestError?.response?.data?.error ||
        'Unable to summarize right now. Please try again.';
      setError(message);
      setResult(initialResult);
    } finally {
      setLoading(false);
    }
  };

  const handleUseSample = (sampleText) => {
    setText(sampleText);
    setError('');
  };

  const handleReset = () => {
    setText('');
    setError('');
    setResult(initialResult);
    setCopied(false);
  };

  const handleCopyResult = async () => {
    if (!hasResult) return;
    const output = [
      `Summary: ${result.summary}`,
      'Key Points:',
      ...result.keyPoints.map((point, index) => `${index + 1}. ${point}`),
      `Sentiment: ${result.sentiment}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="app-shell">
      <section className="app-header">
        <span className="app-badge">AI Developer Intern Assignment</span>
        <h1>Assignment Summarizer</h1>
        <p>
          Paste unstructured text and get a structured result with a one-sentence
          summary, 3 key points, and sentiment.
        </p>
      </section>

      <section className="toolbar-card">
        <div className="sample-buttons">
          {sampleInputs.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className="sample-btn"
              onClick={() => handleUseSample(sample.text)}
              disabled={loading}
            >
              {sample.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="secondary-btn"
          onClick={handleReset}
          disabled={loading && !text}
        >
          Clear
        </button>
      </section>

      <form className="summarizer-form" onSubmit={handleSubmit}>
        <label htmlFor="inputText">Input text</label>
        <textarea
          id="inputText"
          placeholder="Paste your notes, meeting transcript, or paragraph here..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
        />
        <div className="form-footer">
          <small>
            {wordCount} words | {charCount} characters
          </small>
          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Analyzing...' : 'Summarize Text'}
            </button>
          </div>
        </div>
      </form>

      {loading && (
        <section className="loading-card" aria-live="polite">
          <div className="loading-line"></div>
          <div className="loading-line short"></div>
          <div className="loading-line"></div>
        </section>
      )}

      {error && <p className="error-message">{error}</p>}

      {hasResult && !error && !loading && (
        <>
          <section className="result-header">
            <h3>Structured Output</h3>
            <button type="button" className="secondary-btn" onClick={handleCopyResult}>
              {copied ? 'Copied' : 'Copy Result'}
            </button>
          </section>

          <section className="result-grid">
            <ResultCard title="One-sentence summary">
              <p>{result.summary || 'No summary returned.'}</p>
            </ResultCard>

            <ResultCard title="Key points">
              {result.keyPoints.length > 0 ? (
                <ul>
                  {result.keyPoints.map((point, index) => (
                    <li key={`${point}-${index}`}>{point}</li>
                  ))}
                </ul>
              ) : (
                <p>No key points returned.</p>
              )}
            </ResultCard>

            <ResultCard title="Sentiment">
              <p className={`sentiment-pill ${result.sentiment?.toLowerCase() || ''}`}>
                {result.sentiment || 'Not available'}
              </p>
            </ResultCard>
          </section>
        </>
      )}
    </main>
  );
}

export default App;
