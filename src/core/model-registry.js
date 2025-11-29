// src/core/model-registry.js
const registry = new Map();

export function registerModel(name, config) {
  if (!name || !config || !config.path) {
    throw new Error("registerModel requires name and config.path");
  }

  // Normalize optional text-specific metadata
  if (config.labels && !Array.isArray(config.labels)) {
    throw new Error("config.labels must be an array when provided");
  }

  registry.set(name, config);
}

export function getModelConfig(name) {
  const cfg = registry.get(name);
  if (!cfg) throw new Error(`Model "${name}" is not registered`);
  return cfg;
}
