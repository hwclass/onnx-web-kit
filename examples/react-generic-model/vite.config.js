import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  root: resolve(__dirname),
  publicDir: resolve(__dirname, "../../public"),

  plugins: [react()],

  resolve: {
    alias: {
      "onnxruntime-web/webgpu": resolve(
        __dirname,
        "../../node_modules/onnxruntime-web/dist/ort.webgpu.min.mjs"
      ),
      "onnxruntime-web": resolve(
        __dirname,
        "../../node_modules/onnxruntime-web"
      ),
      "onnx-web-kit$": resolve(__dirname, "../../src/index.js"),
      "onnx-web-kit/core": resolve(__dirname, "../../src/core"),
    },
    dedupe: ["react", "react-dom", "onnxruntime-web"],
  },

  server: {
    port: 3000,
    headers: {
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Opener-Policy": "same-origin",
    },
    // Allow Vite to serve the root-level node_modules where ORT lives
    fs: {
      allow: [
        resolve(__dirname, "../../"),
        resolve(__dirname, "../../node_modules"),
      ],
    },
  },

  optimizeDeps: {
    exclude: ["onnxruntime-web", "@xenova/transformers"],
  },

  assetsInclude: ["**/*.wasm", "**/*.onnx"],

  build: {
    outDir: resolve(__dirname, "../../dist/examples/react-generic-model"),
    emptyOutDir: true,
  },
});
