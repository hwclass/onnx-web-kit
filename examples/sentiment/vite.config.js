import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  root: resolve(__dirname, "demo"),
  publicDir: resolve(__dirname, "../../public"),

  resolve: {
    alias: {
      // Force Vite to use the ESM build of ORT WebGPU so `registerBackend` is defined
      "onnxruntime-web/webgpu": resolve(
        __dirname,
        "../../node_modules/onnxruntime-web/dist/ort.webgpu.min.mjs"
      ),
      // Ensure all imports (including nested deps) share the same ORT build
      "onnxruntime-web": resolve(__dirname, "../../node_modules/onnxruntime-web"),
      // SDK aliases for the local workspace source
      "onnx-web-kit$": resolve(__dirname, "../../src/index.js"),
      "onnx-web-kit/core": resolve(__dirname, "../../src/core"),
    },
    dedupe: ["onnxruntime-web"],
  },

  server: {
    port: 3000,
    headers: {
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Opener-Policy": "same-origin",
    },
  },

  optimizeDeps: {
    exclude: ["onnxruntime-web", "@xenova/transformers"],
  },

  assetsInclude: ["**/*.wasm", "**/*.onnx"],
  build: {
    outDir: resolve(__dirname, "../../dist/examples/sentiment"),
    emptyOutDir: true,
  },
});
