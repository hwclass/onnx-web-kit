// src/index.js

// Runtime
export {
  createRuntime,
  resolveBackend,
} from "./core/runtime.js";

// Model Registry
export {
  registerModel,
  getModelConfig,
} from "./core/model-registry.js";

// Loader
export {
  loadModel,
} from "./core/loader.js";

// Text utilities (high-level API for text models)
export {
  runTextModel,
} from "./core/text-utils.js";
