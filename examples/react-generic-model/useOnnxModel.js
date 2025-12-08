import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AutoTokenizer, env as hfEnv } from "@xenova/transformers";
import {
  createRuntime,
  registerModel,
  loadModel,
} from "onnx-web-kit";
import { runTextModel } from "onnx-web-kit/core/text-utils.js";

function getTokenizerDir(tokenizerPath = "") {
  const lastSlash = tokenizerPath.lastIndexOf("/");
  if (lastSlash === -1) return tokenizerPath;
  return tokenizerPath.slice(0, lastSlash);
}

function ensureSlash(path) {
  if (!path) return "/";
  return path.endsWith("/") ? path : `${path}/`;
}

/**
 * Generic React hook to load and run any ONNX model with ONNX Web Kit.
 */
export default function useOnnxModel(options) {
  const {
    modelName,
    modelPath,
    tokenizerPath,
    modelBasePath = "/models",
    preferredBackend = "webgpu",
    inferenceFn,
    labels,
  } = options || {};

  const [ready, setReady] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [output, setOutput] = useState(null);

  const sessionRef = useRef(null);
  const tokenizerRef = useRef(null);

  const runtime = useMemo(
    () =>
      createRuntime({
        preferredBackend,
        modelBasePath,
        onLog: () => {},
      }),
    [modelBasePath, preferredBackend]
  );

  const resolvedInference = useMemo(() => {
    if (typeof inferenceFn === "function") return inferenceFn;
    if (tokenizerPath) {
      return async (_session, _tokenizer, input) =>
        runTextModel(runtime, modelName, input);
    }
    throw new Error(
      "useOnnxModel requires inferenceFn when no tokenizerPath is provided."
    );
  }, [inferenceFn, tokenizerPath, runtime, modelName]);

  const ensureSession = useCallback(async () => {
    if (sessionRef.current) return sessionRef.current;
    const session = await loadModel(runtime, modelName);
    sessionRef.current = session;
    return session;
  }, [runtime, modelName]);

  const ensureTokenizer = useCallback(async () => {
    if (!tokenizerPath) return null;
    if (tokenizerRef.current) return tokenizerRef.current;

    const tokenizerDir = getTokenizerDir(tokenizerPath);
    hfEnv.allowRemoteModels = false;
    hfEnv.localModelPath = ensureSlash(modelBasePath);

    const tokenizer = await AutoTokenizer.from_pretrained(tokenizerDir, {
      local_files_only: true,
    });
    tokenizerRef.current = tokenizer;
    return tokenizer;
  }, [modelBasePath, tokenizerPath]);

  useEffect(() => {
    if (!modelName || !modelPath) {
      setError(
        new Error("useOnnxModel requires modelName and modelPath options.")
      );
      return () => {};
    }

    let isCancelled = false;
    setReady(false);
    setOutput(null);
    setError(null);

    async function init() {
      setInitializing(true);
      try {
        registerModel(modelName, {
          path: modelPath,
          tokenizer: tokenizerPath,
          labels,
        });

        await ensureSession();
        await ensureTokenizer();

        if (!isCancelled) {
          setReady(true);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err);
          setReady(false);
        }
      } finally {
        if (!isCancelled) {
          setInitializing(false);
        }
      }
    }

    init();

    return () => {
      isCancelled = true;
    };
  }, [modelName, modelPath, tokenizerPath, ensureSession, ensureTokenizer]);

  const analyze = useCallback(
    async (input) => {
      setLoading(true);
      setError(null);
      try {
        const session = await ensureSession();
        const tokenizer = await ensureTokenizer();
        const result = await resolvedInference(session, tokenizer, input);
        setOutput(result);
        return result;
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [ensureSession, ensureTokenizer, resolvedInference]
  );

  return {
    ready,
    initializing,
    loading,
    error,
    analyze,
    output,
  };
}
