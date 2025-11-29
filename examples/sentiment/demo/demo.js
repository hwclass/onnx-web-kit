import { createRuntime, registerModel } from "onnx-web-kit";
import { runTextModel } from "onnx-web-kit/core/text-utils.js";

const textInput = document.getElementById("text-input");
const analyzeBtn = document.getElementById("analyze-btn");
const loadingEl = document.getElementById("loading");
const resultsEl = document.getElementById("results");
const sentimentEmoji = document.getElementById("sentiment-emoji");
const sentimentLabel = document.getElementById("sentiment-label");
const sentimentValue = document.getElementById("sentiment-value");
const confidenceValue = document.getElementById("confidence-value");
const progressBar = document.getElementById("progress-bar");
const techStatus = document.getElementById("tech-status");
const techProb = document.getElementById("tech-prob");
const techTime = document.getElementById("tech-time");
const rawScoresEl = document.getElementById("raw-scores");

const LABELS = [
  "very negative",
  "negative",
  "neutral",
  "positive",
  "very positive",
];

let lastLog = "Idle";

const runtime = createRuntime({
  preferredBackend: "webgpu",
  modelBasePath: "/models",
  debug: true,
  onLog: (msg) => {
    lastLog = msg;
    techStatus.textContent = msg;
  },
});

registerModel("sentiment", {
  version: "v1",
  path: "sentiment/v1/model.onnx",
  tokenizer: "sentiment/v1/tokenizer.json",
  labels: LABELS,
});

function softmax(logits) {
  const maxLogit = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

function formatScores(scores) {
  return `[\n  ${scores.map((v) => Number(v).toFixed(14)).join(",\n  ")}\n]`;
}

function pickEmoji(labelIndex) {
  if (labelIndex <= 1) return "😞";
  if (labelIndex === 2) return "😐";
  return "😊";
}

function updateUI(result, elapsedMs) {
  const logits = result.logits || result;
  const probs = result.probs || softmax(logits);
  const idx = result.labelIndex ?? probs.indexOf(Math.max(...probs));
  const label = result.label ?? LABELS[idx] ?? `class_${idx}`;
  const prob = result.labelProb ?? probs[idx] ?? 0;
  const elapsedSec = elapsedMs / 1000;

  sentimentEmoji.textContent = pickEmoji(idx);
  sentimentLabel.textContent = label.toUpperCase();
  sentimentValue.textContent = label
    .split(" ")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(" ");

  confidenceValue.textContent = `p=${prob.toFixed(3)}`;
  progressBar.style.width = `${(prob * 100).toFixed(0)}%`;
  techStatus.textContent = lastLog;
  techProb.textContent = `p=${prob.toFixed(3)}`;
  techTime.textContent = `${elapsedMs.toFixed(2)} ms (${elapsedSec.toFixed(2)} s)`;
  rawScoresEl.textContent = formatScores(logits);

  resultsEl.classList.add("visible");
}

function setLoading(isLoading) {
  if (isLoading) {
    loadingEl.classList.remove("hidden");
    resultsEl.classList.add("hidden");
    analyzeBtn.disabled = true;
  } else {
    loadingEl.classList.add("hidden");
    resultsEl.classList.remove("hidden");
    analyzeBtn.disabled = false;
  }
}

async function runAnalysis() {
  const text = textInput.value.trim();
  if (!text) return;
  resultsEl.classList.remove("visible");
  setLoading(true);
  try {
    const t0 = performance.now();
    const result = await runTextModel(runtime, "sentiment", text);
    const t1 = performance.now();
    updateUI(result, t1 - t0);
  } catch (err) {
    console.error(err);
    techStatus.textContent = "Error running inference";
    rawScoresEl.textContent = err.message;
  } finally {
    setLoading(false);
  }
}

analyzeBtn.addEventListener("click", runAnalysis);
textInput.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    runAnalysis();
  }
});

// Prefill demo text
textInput.value = "I love how simple this SDK makes browser AI!";
