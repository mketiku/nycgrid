export const ASSETS_CDN = "https://cdn.jsdelivr.net/gh/mketiku/nycgrid-assets@v1.4.0";

// CamSense: ONNX Runtime Web's WASM runtime, loaded by Transformers.js from
// jsDelivr. Must match the onnxruntime-web version Transformers.js resolves to
// (checked by src/lib/assets/cdn.test.ts), because the JS glue and the .wasm
// binary have to come from the same build. The CSP allows only this exact path.
export const ORT_WEB_VERSION = "1.31.0-dev.20260914-8d85527a0";
export const ORT_WASM_CDN = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_WEB_VERSION}/dist/`;

// CamSense model weights come from the Hugging Face Hub, which redirects file
// downloads to its own CDN hosts.
export const HF_MODEL_ORIGINS = "https://huggingface.co https://*.huggingface.co https://*.hf.co";
