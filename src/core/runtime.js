// src/core/runtime.js
export function createRuntime(config = {}) {
  return {
    preferredBackend: config.preferredBackend || "webgpu",
    modelBasePath: config.modelBasePath || "/models",
    optimize: config.optimize ?? true,
    debug: config.debug ?? false,
    onLog: config.onLog || (() => {}),
  };
}

export async function resolveBackend(runtime) {
  const preferred = runtime.preferredBackend;

  if (preferred === "webgpu") {
    if (navigator.gpu) {
      runtime.onLog("[onnx-web-kit] Using WebGPU backend");
      return "webgpu";
    }
    runtime.onLog("[onnx-web-kit] WebGPU not available, falling back to wasm");
  }

  // Default fallback:
  runtime.onLog("[onnx-web-kit] Using WASM backend");
  return "wasm";
}
