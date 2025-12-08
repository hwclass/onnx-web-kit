import { useState } from "react";
import useOnnxSentiment from "./useOnnxSentiment.js";

export default function SentimentDemo() {
  const {
    ready,
    initializing,
    loading,
    error,
    label,
    scores,
    logits,
    analyze,
    labels: sentimentLabels,
  } = useOnnxSentiment();

  const [text, setText] = useState(
    "I love how simple this SDK makes browser AI!"
  );
  const [hasRun, setHasRun] = useState(false);

  const disabled = loading || !ready || !text.trim();

  const statusMessage = (() => {
    if (loading) return "Running inference...";
    if (initializing) return "Setting up runtime and loading model...";
    if (!ready) return "Waiting for model to finish loading...";
    return "Ready";
  })();

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    try {
      setHasRun(true);
      await analyze(text.trim());
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <header style={styles.header}>
          <div>
            <div style={styles.eyebrow}>ONNX Web Kit</div>
            <h1 style={styles.title}>React Generic Model Demo</h1>
            <p style={styles.subtitle}>
              Generic <code>useOnnxModel</code> hook + sentiment wrapper.
            </p>
          </div>
          <div style={styles.statusBadge(ready)}>
            {statusMessage}
          </div>
        </header>

        <section style={styles.section}>
          <label style={styles.label} htmlFor="sentiment-text">
            Enter text to analyze
          </label>
          <textarea
            id="sentiment-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type something to gauge sentiment..."
            style={styles.textarea}
            rows={4}
          />
          <div style={styles.controls}>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={disabled}
              style={{
                ...styles.button,
                ...(disabled ? styles.buttonDisabled : {}),
              }}
            >
              {loading ? "Running..." : "Run sentiment"}
            </button>
            <span style={styles.helper}>
              WebGPU preferred, falls back to WASM automatically.
            </span>
          </div>
        </section>

        {error && (
          <div style={styles.errorBox}>
            <strong>Error:</strong> {error.message}
          </div>
        )}

        {hasRun && !error && (
          <section style={styles.results}>
            <div style={styles.resultRow}>
              <div style={styles.resultLabel}>Sentiment</div>
              <div style={styles.resultValue}>
                {label ?? "—"}
              </div>
            </div>

            <div style={styles.resultRow}>
              <div style={styles.resultLabel}>Scores</div>
              <div style={styles.resultValue}>
                {scores
                  ? scores
                      .map((s, idx) => {
                        const lbl = sentimentLabels?.[idx] ?? `class_${idx}`;
                        return `${s.toFixed(3)} (${lbl})`;
                      })
                      .join("   ")
                  : "Awaiting results"}
              </div>
            </div>

            <details style={styles.details}>
              <summary style={styles.summary}>Raw logits</summary>
              <pre style={styles.pre}>
                {logits ? JSON.stringify(logits, null, 2) : "No logits yet."}
              </pre>
            </details>
          </section>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at 20% 20%, #f0f4ff, #fff 35%), radial-gradient(circle at 80% 0%, #eef7ff, #fff 30%)",
    padding: "32px",
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    color: "#0f172a",
  },
  card: {
    maxWidth: "800px",
    margin: "0 auto",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    boxShadow: "0 15px 60px rgba(15, 23, 42, 0.08)",
    padding: "24px 24px 16px",
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "12px",
  },
  eyebrow: {
    fontSize: "12px",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#4b5563",
    fontWeight: 600,
  },
  title: {
    margin: "4px 0",
    fontSize: "24px",
    fontWeight: 700,
  },
  subtitle: {
    margin: 0,
    color: "#475569",
  },
  statusBadge: (ready) => ({
    padding: "8px 12px",
    borderRadius: "999px",
    background: ready ? "rgba(16, 185, 129, 0.12)" : "rgba(59, 130, 246, 0.12)",
    color: ready ? "#0f766e" : "#1d4ed8",
    fontWeight: 600,
    border: `1px solid ${ready ? "rgba(16, 185, 129, 0.4)" : "rgba(59, 130, 246, 0.4)"}`,
    whiteSpace: "nowrap",
  }),
  section: {
    marginTop: "20px",
  },
  label: {
    display: "block",
    fontWeight: 600,
    marginBottom: "8px",
  },
  textarea: {
    width: "100%",
    borderRadius: "12px",
    border: "1px solid #d7dde7",
    padding: "12px 14px",
    fontSize: "16px",
    resize: "vertical",
    outline: "none",
    boxSizing: "border-box",
    background: "#f8fafc",
  },
  controls: {
    marginTop: "12px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  button: {
    border: "none",
    background: "linear-gradient(120deg, #2563eb, #7c3aed)",
    color: "#fff",
    padding: "10px 16px",
    borderRadius: "12px",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 10px 30px rgba(37, 99, 235, 0.25)",
    transition: "transform 120ms ease, box-shadow 120ms ease, opacity 120ms ease",
  },
  buttonDisabled: {
    opacity: 0.6,
    cursor: "not-allowed",
    boxShadow: "none",
  },
  helper: {
    color: "#475569",
    fontSize: "14px",
  },
  errorBox: {
    marginTop: "16px",
    padding: "12px",
    borderRadius: "12px",
    background: "rgba(239, 68, 68, 0.08)",
    color: "#b91c1c",
    border: "1px solid rgba(239, 68, 68, 0.3)",
  },
  results: {
    marginTop: "18px",
    borderTop: "1px solid #e2e8f0",
    paddingTop: "14px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  resultRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
  },
  resultLabel: {
    fontWeight: 600,
    color: "#475569",
  },
  resultValue: {
    fontFamily: "Menlo, Consolas, monospace",
    fontWeight: 700,
    color: "#0f172a",
  },
  details: {
    background: "#f8fafc",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    padding: "12px",
  },
  summary: {
    cursor: "pointer",
    fontWeight: 600,
    outline: "none",
  },
  pre: {
    marginTop: "8px",
    background: "#0f172a",
    color: "#e2e8f0",
    padding: "12px",
    borderRadius: "10px",
    overflowX: "auto",
    fontSize: "13px",
  },
};
