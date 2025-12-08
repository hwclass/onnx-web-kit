# React Generic ONNX Model Example

This example shows how to use a reusable `useOnnxModel` React hook to load any ONNX model with ONNX Web Kit, plus a small sentiment wrapper hook (`useOnnxSentiment`) and a demo component.

## Requirements
- Node.js 18+
- Model + tokenizer assets served locally under `public/models/sentiment/v1/` (included in this repo). The paths in the hooks assume `/models/sentiment/v1/model.onnx` and `/models/sentiment/v1/tokenizer.json`.
- WebGPU-capable browser is preferred; the runtime falls back to WASM automatically.

## Run the demo
```bash
cd examples/react-generic-model
npm install
npm run dev
```
Then open the Vite dev server URL (default `http://localhost:3000`).

## Hook design (`useOnnxModel`)
- Creates a runtime (`createRuntime`) with a preferred backend and model base path.
- Registers the model (`registerModel`) and preloads the ONNX session + tokenizer (when provided).
- Exposes `ready`, `initializing`, `loading`, `error`, `analyze`, and `output`.
- Defaults to `runTextModel` when a tokenizer path is provided; otherwise requires a custom `inferenceFn`.
- Works for any ONNX model; swap `modelPath`, `tokenizerPath`, and/or `inferenceFn` to plug in new models.

## Sentiment demo (`useOnnxSentiment` + `SentimentDemo`)
- Wraps `useOnnxModel` with sentiment defaults and post-processes logits into `negative / neutral / positive`.
- The `SentimentDemo` component renders a textarea, run button, loading/error states, and logits output in a `<details>` block.
- The example keeps styling inline and is ready to drop into any Vite + React project.
