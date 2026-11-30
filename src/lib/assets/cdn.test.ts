import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { ORT_WEB_VERSION, ORT_WASM_CDN } from "./cdn";

// The copy Transformers.js actually imports: its own nested one if present, else the hoisted one.
function installedOrtVersion(): string {
  const root = process.cwd();
  const candidates = [
    join(root, "node_modules/@huggingface/transformers/node_modules/onnxruntime-web/package.json"),
    join(root, "node_modules/onnxruntime-web/package.json"),
  ];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("onnxruntime-web is not installed");
  return (JSON.parse(readFileSync(found, "utf-8")) as { version: string }).version;
}

describe("ORT_WEB_VERSION", () => {
  // Regression guard: a dependency bump that moves onnxruntime-web without
  // updating this constant would load mismatched WASM and break CamSense,
  // and the CSP would block the new path.
  it("matches the installed onnxruntime-web that Transformers.js uses", () => {
    expect(ORT_WEB_VERSION).toBe(installedOrtVersion());
  });

  it("pins an exact package path, not the whole npm namespace", () => {
    expect(ORT_WASM_CDN).toBe(
      `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_WEB_VERSION}/dist/`
    );
  });
});
