import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outputPath = path.resolve(__dirname, "../public/models/sentiment/v1/model.onnx");
const modelUrl =
  process.env.MODEL_ONNX_URL ||
  process.env.ONNX_MODEL_URL ||
  ""; // provide your model URL via env

const skipDownload =
  process.env.SKIP_MODEL_DOWNLOAD === "1" ||
  process.env.CI === "true" ||
  process.env.CI === "1";

function log(msg) {
  console.log(`[fetch-model] ${msg}`);
}

if (skipDownload) {
  log("Skipping model download (SKIP_MODEL_DOWNLOAD/CI set).");
  process.exit(0);
}

if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
  log("Model already present, skipping download.");
  process.exit(0);
}

if (!modelUrl) {
  log("MODEL_ONNX_URL not set; skipping download. Set it to a direct .onnx URL to auto-fetch.");
  process.exit(0);
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });

function download(url, dest, redirectCount = 0) {
  const maxRedirects = 5;
  if (redirectCount > maxRedirects) {
    console.error(`[fetch-model] Too many redirects while fetching ${url}`);
    process.exit(1);
  }

  https
    .get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = res.headers.location.startsWith("http")
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        return download(nextUrl, dest, redirectCount + 1);
      }

      if (res.statusCode && res.statusCode >= 400) {
        console.error(`[fetch-model] Download failed (${res.statusCode}) from ${url}`);
        res.resume();
        process.exit(1);
      }

      const tempPath = `${dest}.download`;
      const fileStream = fs.createWriteStream(tempPath);

      res.pipe(fileStream);
      fileStream.on("finish", () => {
        fileStream.close(() => {
          fs.renameSync(tempPath, dest);
          log(`Saved model to ${dest}`);
        });
      });

      res.on("error", (err) => {
        console.error(`[fetch-model] Error while receiving data: ${err.message}`);
        fs.rmSync(tempPath, { force: true });
        process.exit(1);
      });
    })
    .on("error", (err) => {
      console.error(`[fetch-model] Request error: ${err.message}`);
      process.exit(1);
    });
}

log(`Downloading model from ${modelUrl}`);
download(modelUrl, outputPath);
