import { useMemo } from "react";
import useOnnxModel from "./useOnnxModel.js";

const SENTIMENT_LABELS = ["negative", "neutral", "positive"];

function softmax(logits = []) {
  if (!logits.length) return [];
  const maxVal = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - maxVal));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

export default function useOnnxSentiment() {
  const { output, analyze, ...state } = useOnnxModel({
    modelName: "sentiment",
    modelPath: "sentiment/v1/model.onnx",
    tokenizerPath: "sentiment/v1/tokenizer.json",
    modelBasePath: "/models",
    preferredBackend: "webgpu",
  });

  const logits = useMemo(() => {
    if (!output) return null;
    if (Array.isArray(output)) return output;
    if (Array.isArray(output.logits)) return output.logits;
    return null;
  }, [output]);

  const scores = useMemo(() => {
    if (!logits) return null;
    return softmax(logits);
  }, [logits]);

  const label = useMemo(() => {
    if (!scores || !scores.length) return null;
    const idx = scores.indexOf(Math.max(...scores));
    return SENTIMENT_LABELS[idx] ?? `class_${idx}`;
  }, [scores]);

  return {
    ...state,
    analyze,
    label,
    scores,
    logits,
  };
}
