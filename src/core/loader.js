// src/core/loader.js
import { getModelConfig } from "./model-registry.js";
import { resolveBackend } from "./runtime.js";
import * as ort from "onnxruntime-web/webgpu";

/**
 * Cache for loaded InferenceSession objects.
 * Key: model name
 */
const sessionCache = new Map();

/**
 * Load a model using ONNX Runtime Web.
 * This function:
 * - resolves the backend (webgpu/wasm)
 * - builds the model URL based on registry + runtime config
 * - creates and caches the InferenceSession
 */
export async function loadModel(runtime, modelName) {
  const cacheKey = modelName;

  // Return cached session if exists
  if (sessionCache.has(cacheKey)) {
    return sessionCache.get(cacheKey);
  }

  const backend = await resolveBackend(runtime);
  const cfg = getModelConfig(modelName);

  // Determine URL
  const url = cfg.url
    ? cfg.url
    : `${runtime.modelBasePath}/${cfg.path}`;

  runtime.onLog?.(
    `[onnx-web-kit] Loading model "${modelName}" (backend: ${backend}) from ${url}`
  );

  // Session options
  const options = {
    executionProviders: [backend],
    graphOptimizationLevel: runtime.optimize ? "all" : "disabled",
  };

  let session;
  try {
    // Load the model directly (single-file ONNX for browser)
    session = await ort.InferenceSession.create(url, options);
  } catch (err) {
    throw new Error(
      `[onnx-web-kit] Failed to load model "${modelName}" from ${url}:\n${err.message}`
    );
  }

  sessionCache.set(cacheKey, session);
  return session;
}
