---
title: ONNX Web Kit
description: Browser-native ONNX runtime with WebGPU acceleration and WASM fallback.
---

<p align="center">
  <img
    src="./assets/banner.png"
    alt="ONNX Web Kit banner"
    width="100%"
    style="max-width: 1200px;"
  />
</p>

<p align="center">
  Lightweight JavaScript SDK for running ONNX models directly in the browser with <strong>WebGPU</strong> and <strong>WASM</strong>.
</p>
<p align="center">
  <a href="{{ site.github.repository_url | default: 'https://github.com/hwclass/onnx-web-kit' }}" target="_blank">GitHub Repo</a>
</p>

---

## 🚀 Overview

**ONNX Web Kit** gives Frontend teams a quick path to client-side AI — no backend GPUs, no Python stack. Built to feel like a front-end library, not an ML toolchain.

- ⚡ WebGPU-first with automatic WASM fallback
- 🧩 Simple model registry and tokenizer loading
- 🔒 Zero server cost and data stays on-device
- 📦 Tiny SDK footprint; works with any bundler
- 🎮 Retro-inspired branding, FE-friendly DX

---

## 🤔 What is ONNX, and why should FE care?

- **ONNX = Open Neural Network Exchange.** It’s a common format that lets you move trained models between frameworks (PyTorch, TensorFlow, etc.) and run them consistently.
- **Frontend superpower:** Because ONNX models are portable, you can ship them straight to the browser. That means no custom backends, no GPU servers, and no Python stack for production.
- **Optimized runtimes:** ONNX Runtime Web gives you WebGPU speed with WASM fallback, so the same model runs on high-end desktops and lower-power devices.
- **DX for JS teams:** Treat models like static assets (`.onnx` + tokenizer files), register them once, then call a simple helper to run inference—no deep ML glue code required.

---

## 📦 Installation

```bash
npm install onnx-web-kit
```

---

## 🧩 Quick Start

```js
import { createRuntime, registerModel } from "onnx-web-kit";
import { runTextModel } from "onnx-web-kit/core/text-utils.js";

// Create a runtime
const runtime = createRuntime({
  preferredBackend: "webgpu", // falls back to "wasm"
  modelBasePath: "/models",
  onLog: console.log,
});

// Register your ONNX model + tokenizer
registerModel("sentiment", {
  version: "v1",
  path: "sentiment/v1/model.onnx",
  tokenizer: "sentiment/v1/tokenizer.json",
  labels: ["very negative", "negative", "neutral", "positive", "very positive"],
});

// Run inference
const result = await runTextModel(runtime, "sentiment", "I love this!");
console.log(result.label ?? result.logits);
```

## ⚛️ React hook example

```jsx
import React from "react";
import useOnnxModel from "onnx-web-kit/examples/react-generic-model/useOnnxModel.js";

export function SentimentWidget() {
  const { ready, loading, error, analyze, output } = useOnnxModel({
    modelName: "sentiment",
    modelPath: "sentiment/v1/model.onnx",
    tokenizerPath: "sentiment/v1/tokenizer.json",
    modelBasePath: "/models",
    preferredBackend: "webgpu",
  });

  const run = () => analyze("I love how simple this SDK makes browser AI!");

  return (
    <div>
      <button onClick={run} disabled={!ready || loading}>
        {loading ? "Running…" : "Analyze sentiment"}
      </button>
      {error && <p>Error: {error.message}</p>}
      {output && <pre>{JSON.stringify(output, null, 2)}</pre>}
    </div>
  );
}
```

**Recommended model layout**

```
public/models/sentiment/v1/
  model.onnx
  tokenizer.json
  tokenizer_config.json
  vocab.txt
```

---

## 🛠 Demo

- **Local:**
  ```bash
  npm install
  npm run dev   # sentiment demo at http://localhost:3000
  ```
- **Model file:** Set `MODEL_ONNX_URL` before `npm install` (or run `npm run fetch-model`) to auto-download `model.onnx`, or drop your own model at `public/models/sentiment/v1/model.onnx`.
- **Build the demo for GitHub Pages:**
  ```bash
  npm run build
  # If publishing under a repo subpath (e.g., /onnx-web-kit/), use:
  # npm run build -- --base=/onnx-web-kit/
  rm -rf docs/demo
  mkdir -p docs/demo
  cp -R dist/examples/sentiment/* docs/demo/
  ```
  Enable GitHub Pages to serve from `docs/` and the demo will be available at `/demo/`.

---

## 💡 Features

- ⚡ WebGPU inference when available; WASM SIMD fallback otherwise
- 🧠 Tokenizer-friendly helpers powered by `@xenova/transformers`
- 🧩 Built-in model registry with optional label decoding
- 🎛 Works with React, Vue, Svelte, Astro, or vanilla JS
- 📦 No runtime peer deps beyond `onnxruntime-web`
- 🔒 Runs fully in-browser; ideal for privacy-sensitive apps

---

## 📚 Use Cases

- Client-side chatbots or intent classifiers
- Browser-native RAG and UI copilots
- Offline-ready extensions and dashboards
- Low-latency analytics or edge intelligence

---

## 🤝 Contributing

PRs welcome! If you have ideas for new utilities, model presets, or demos, open an issue or discussion on the repo.

---

## 📜 License

ISC License © {{ site.time | date: '%Y' }} ONNX Web Kit contributors

---

## 🧪 Local Testing With `jgd`

From the repo root:

```bash
jgd .
```

Open `http://localhost:4000` to view the site exactly as GitHub Pages will render it.

**Folder structure for Pages**

```
docs/
  index.md
  assets/
    banner.png
  demo/
    index.html
    ...
public/
src/
package.json
vite.config.js
```
