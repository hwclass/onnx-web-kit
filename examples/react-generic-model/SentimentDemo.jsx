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

  const bestIndex =
    scores && scores.length ? scores.indexOf(Math.max(...scores)) : null;
  const bestScore =
    bestIndex !== null && bestIndex !== undefined && scores
      ? scores[bestIndex]
      : null;
  const bestLabel =
    (bestIndex !== null &&
      bestIndex !== undefined &&
      sentimentLabels?.[bestIndex]) ||
    label;

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <div style={styles.eyebrow}>ONNX Web Kit</div>
            <h1 style={styles.title}>ONNX Sentiment Analysis</h1>
            <p style={styles.subtitle}>
              Analyze the emotional tone of text using a generic{" "}
              <code>useOnnxModel</code> hook and sentiment wrapper.
            </p>
          </div>
          <div style={styles.statusBadge(ready)}>{statusMessage}</div>
        </header>

        <section style={styles.card}>
          <label style={styles.label} htmlFor="sentiment-text">
            Enter your text
          </label>
          <textarea
            id="sentiment-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Type or paste text here. Try: “I love how simple this SDK makes browser AI!”'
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
              {loading ? "Running..." : "Analyze Sentiment →"}
            </button>
            <span style={styles.helper}>
              WebGPU preferred, falls back to WASM automatically.
            </span>
          </div>
        </section>

        {error && (
          <div style={{ ...styles.card, ...styles.errorBox }}>
            <strong>Error:</strong> {error.message}
          </div>
        )}

        {hasRun && !error && (
          <>
            <h2 style={styles.sectionTitle}>Analysis Results</h2>
            <section style={styles.resultsGrid}>
              <div style={styles.sentimentCard}>
                <div style={styles.sentimentEmoji}>
                  {bestIndex === null || bestIndex === undefined
                    ? "😐"
                    : bestIndex <= 1
                    ? "😞"
                    : bestIndex === 2
                    ? "😐"
                    : "😊"}
                </div>
                <div style={styles.sentimentMeta}>
                  <div style={styles.sentimentLabel}>
                    {(bestLabel || "Sentiment").toUpperCase()}
                  </div>
                  <div style={styles.sentimentValue}>
                    {bestLabel || "—"}
                  </div>
                  <div style={styles.confidence}>
                    <label style={styles.confidenceLabel}>Confidence</label>
                    <div style={styles.confidenceValue}>
                      {bestScore !== null && bestScore !== undefined
                        ? `p=${bestScore.toFixed(3)}`
                        : "—"}
                    </div>
                    <div style={styles.progress}>
                      <div
                        style={{
                          ...styles.progressBar,
                          width:
                            bestScore !== null && bestScore !== undefined
                              ? `${Math.min(100, bestScore * 100).toFixed(0)}%`
                              : "0%",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div style={styles.technical}>
                <h3 style={styles.techHeading}>Technical Details</h3>
                <div style={styles.techGrid}>
                  <div style={styles.techItem}>
                    <div style={styles.techLabel}>Inference Status</div>
                    <div style={styles.techValue}>{statusMessage}</div>
                  </div>
                  <div style={styles.techItem}>
                    <div style={styles.techLabel}>Scores</div>
                    <div style={styles.techValue}>
                      {scores
                        ? scores
                            .map((s, idx) => {
                              const lbl =
                                sentimentLabels?.[idx] ?? `class_${idx}`;
                              return `${lbl}: ${s.toFixed(3)}`;
                            })
                            .join(" · ")
                        : "Awaiting results"}
                    </div>
                  </div>
                  <div style={styles.techItem}>
                    <div style={styles.techLabel}>Top Label</div>
                    <div style={styles.techValue}>
                      {bestLabel ?? "—"}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section style={styles.rawCard}>
              <div style={styles.rawHeader}>Raw Model Scores</div>
              <pre style={styles.pre}>
                {logits ? JSON.stringify(logits, null, 2) : "No logits yet."}
              </pre>
            </section>
          </>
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
  shell: {
    maxWidth: "1100px",
    margin: "0 auto",
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    boxShadow: "0 15px 60px rgba(15, 23, 42, 0.08)",
    padding: "24px",
    marginBottom: "18px",
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "16px",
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
    fontSize: "32px",
    fontWeight: 800,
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
    background: "rgba(239, 68, 68, 0.08)",
    color: "#b91c1c",
    border: "1px solid rgba(239, 68, 68, 0.3)",
  },
  sectionTitle: {
    margin: "12px 0 10px",
    fontSize: "20px",
    fontWeight: 800,
  },
  resultsGrid: {
    display: "grid",
    gridTemplateColumns: "2fr 1.3fr",
    gap: "16px",
    alignItems: "stretch",
  },
  sentimentCard: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "20px",
    boxShadow: "0 12px 40px rgba(15, 23, 42, 0.08)",
    display: "grid",
    gridTemplateColumns: "auto 1fr",
    gap: "16px",
  },
  sentimentEmoji: {
    fontSize: "48px",
    lineHeight: 1,
  },
  sentimentMeta: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  sentimentLabel: {
    fontSize: "12px",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "#475569",
    fontWeight: 700,
  },
  sentimentValue: {
    fontSize: "26px",
    fontWeight: 800,
    color: "#0f172a",
  },
  confidence: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  confidenceLabel: {
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#475569",
  },
  confidenceValue: {
    fontWeight: 700,
    color: "#1d4ed8",
  },
  progress: {
    position: "relative",
    width: "100%",
    height: "10px",
    background: "#e2e8f0",
    borderRadius: "999px",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    background: "linear-gradient(120deg, #2563eb, #7c3aed)",
    borderRadius: "999px",
    transition: "width 200ms ease",
  },
  technical: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "20px",
    boxShadow: "0 12px 40px rgba(15, 23, 42, 0.08)",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  techHeading: {
    margin: 0,
    fontSize: "16px",
    fontWeight: 800,
  },
  techGrid: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "10px",
  },
  techItem: {
    background: "#f8fafc",
    borderRadius: "12px",
    padding: "12px",
    border: "1px solid #e2e8f0",
  },
  techLabel: {
    fontSize: "12px",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "#475569",
    fontWeight: 700,
  },
  techValue: {
    marginTop: "4px",
    fontWeight: 700,
    color: "#0f172a",
    fontFamily: "Menlo, Consolas, monospace",
  },
  rawCard: {
    marginTop: "16px",
    background: "#0f172a",
    color: "#e2e8f0",
    borderRadius: "12px",
    padding: "16px",
    border: "1px solid #111827",
  },
  rawHeader: {
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    fontSize: "12px",
    color: "#9ca3af",
    marginBottom: "8px",
  },
  pre: {
    margin: 0,
    background: "transparent",
    color: "#e2e8f0",
    padding: 0,
    borderRadius: "10px",
    overflowX: "auto",
    fontSize: "13px",
  },
};
