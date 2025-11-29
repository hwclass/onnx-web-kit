// src/core/text-utils.js
import * as ort from "onnxruntime-web/webgpu";
import { loadModel } from "./loader.js";
import { AutoTokenizer, env as hfEnv } from "@xenova/transformers";
import { getModelConfig } from "./model-registry.js";

// Cache for loaded tokenizers
const tokenizerCache = new Map();

/**
 * Load tokenizer for a model
 */
async function loadTokenizer(runtime, modelName) {
  if (tokenizerCache.has(modelName)) {
    return tokenizerCache.get(modelName);
  }

  const cfg = getModelConfig(modelName);

  if (!cfg.tokenizer) {
    throw new Error(`No tokenizer configured for model "${modelName}"`);
  }

  // Extract directory path from tokenizer file path
  // e.g., "sentiment/v1/tokenizer.json" -> "sentiment/v1"
  const tokenizerFilePath = cfg.tokenizer;
  const tokenizerDir = tokenizerFilePath.substring(0, tokenizerFilePath.lastIndexOf('/'));

  // Configure transformers.js to prefer locally-served assets and avoid HF fetches
  hfEnv.allowRemoteModels = false;
  hfEnv.localModelPath = runtime.modelBasePath.endsWith("/")
    ? runtime.modelBasePath
    : `${runtime.modelBasePath}/`;

  runtime.onLog?.(
    `[onnx-web-kit] Loading tokenizer from ${hfEnv.localModelPath}${tokenizerDir}`
  );

  try {
    // Load tokenizer from directory containing tokenizer.json and tokenizer_config.json
    const tokenizer = await AutoTokenizer.from_pretrained(tokenizerDir, {
      // Force local fetch so we don't hit HF; path resolved via env.localModelPath
      local_files_only: true,
    });
    tokenizerCache.set(modelName, tokenizer);
    return tokenizer;
  } catch (err) {
    throw new Error(
      `[onnx-web-kit] Failed to load tokenizer from ${tokenizerPath}: ${err.message}`
    );
  }
}

// --------------------------
// Main inference API
// --------------------------

export async function runTextModel(runtime, modelName, text) {
  const session = await loadModel(runtime, modelName);
  const tokenizer = await loadTokenizer(runtime, modelName);
  const cfg = getModelConfig(modelName);

  // Debug: Log model inputs and outputs
  runtime.onLog?.(
    `[onnx-web-kit] Model inputs: ${session.inputNames.join(", ")}`
  );
  runtime.onLog?.(
    `[onnx-web-kit] Model outputs: ${session.outputNames.join(", ")}`
  );

  // Tokenize using the actual tokenizer
  const encoded = await tokenizer(text, {
    padding: true,
    truncation: true,
    max_length: 512,
    // Request plain arrays/typed arrays to simplify downstream handling
    return_tensors: "np",
  });

  runtime.onLog?.(
    `[onnx-web-kit] Tokenized text into ${
      encoded.input_ids?.length ??
      encoded.input_ids?.data?.length ??
      encoded.input_ids?.size ??
      "unknown"
    } tokens`
  );

  const describeVal = (val) => {
    if (!val) return "null/undefined";
    const keys = Object.keys(val);
    return `type=${val.constructor?.name ?? typeof val} keys=${keys.join(",")} len=${
      val.length ?? "n/a"
    } data_len=${val.data?.length ?? val.cpuData?.length ?? "n/a"} dims=${
      val.dims ?? "n/a"
    } size=${val.size ?? "n/a"}`;
  };

  // Normalize tokenizer outputs to plain arrays (tokenizers.js may return tensors)
  const toArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val.flat();
    if (val.cpuData) return Array.from(val.cpuData);
    if (val.data) return Array.from(val.data);
    if (val.dims && val.data) return Array.from(val.data);
    if (ArrayBuffer.isView(val)) {
      return Array.from(val);
    }
    if (typeof val.tolist === "function") {
      try {
        return val.tolist().flat();
      } catch {
        // fall through
      }
    }
    return [];
  };

  const inputIds = toArray(encoded.input_ids);
  let attentionMask = toArray(encoded.attention_mask);
  // If no attention mask returned, create a default all-ones mask
  if (!attentionMask.length && inputIds.length) {
    attentionMask = Array(inputIds.length).fill(1);
  }

  if (!inputIds.length) {
    runtime.onLog?.(
      `[onnx-web-kit] Tokenizer outputs: input_ids: ${describeVal(
        encoded.input_ids
      )}, attention_mask: ${describeVal(encoded.attention_mask)}`
    );
    throw new Error("[onnx-web-kit] Tokenizer returned empty input_ids; cannot run inference.");
  }

  const feeds = {};

  // Build feeds based on actual input names
  session.inputNames.forEach((inputName) => {
    if (inputName.toLowerCase().includes("input_ids") || inputName === "input_ids") {
      // Input IDs tensor
      feeds[inputName] = new ort.Tensor(
        "int64",
        BigInt64Array.from(inputIds.map((id) => BigInt(id))),
        [1, inputIds.length]
      );
      runtime.onLog?.(`[onnx-web-kit] Added ${inputName}: shape [1, ${inputIds.length}]`);
    } else if (inputName.toLowerCase().includes("attention") || inputName === "attention_mask") {
      // Attention mask tensor
      feeds[inputName] = new ort.Tensor(
        "int64",
        BigInt64Array.from(attentionMask.map((m) => BigInt(m))),
        [1, attentionMask.length]
      );
      runtime.onLog?.(`[onnx-web-kit] Added ${inputName}: shape [1, ${attentionMask.length}]`);
    } else if (inputName.toLowerCase().includes("token_type") || inputName === "token_type_ids") {
      // Provide token_type_ids if the model expects them; default zeros
      const tokenTypes = new Array(inputIds.length).fill(0);
      feeds[inputName] = new ort.Tensor(
        "int64",
        BigInt64Array.from(tokenTypes.map((m) => BigInt(m))),
        [1, tokenTypes.length]
      );
      runtime.onLog?.(`[onnx-web-kit] Added ${inputName}: shape [1, ${tokenTypes.length}]`);
    }
  });

  runtime.onLog?.(
    `[onnx-web-kit] Running inference with feeds: ${Object.keys(feeds).join(", ")}`
  );

  const outputMap = await session.run(feeds);
  const outputName = session.outputNames[0];
  const outputTensor = outputMap[outputName];

  const logits = Array.from(outputTensor.data);

  // If labels are provided in the registry config, return decoded label info
  if (Array.isArray(cfg.labels) && cfg.labels.length > 0) {
    const maxIdx = logits.indexOf(Math.max(...logits));
    const probs = (() => {
      const maxLogit = Math.max(...logits);
      const exps = logits.map((v) => Math.exp(v - maxLogit));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map((v) => v / sum);
    })();

    return {
      logits,
      probs,
      label: cfg.labels[maxIdx] ?? `class_${maxIdx}`,
      labelIndex: maxIdx,
      labelProb: probs[maxIdx],
    };
  }

  return logits;
}
