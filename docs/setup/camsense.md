# CamSense: on-device counts

CamSense counts **people, bikes and buses** on a camera's live frame, in the viewer's own browser. It is off until the viewer presses **CamSense** on a camera page. No setup or keys are needed.

## How it works

1. The camera page already loads a DOT frame every 15s through `/api/camera-image/[id]` (same-origin, so the canvas isn't tainted).
2. When CamSense is on, each loaded frame is turned into an `ImageBitmap` and transferred to a Web Worker (`src/features/camsense/camsense.worker.ts`).
3. The worker runs **D-FINE small** (COCO) through **Transformers.js**, on **WebGPU** where the browser has it and **WASM** otherwise.
4. The worker returns labelled boxes. `lib/counts.ts` keeps person and bicycle at 0.4 confidence or more (DOT frames are small and dark, so real people often score 0.4–0.5; 0.3 counted traffic lights) and bus above 0.5, drops duplicate boxes of the same class, and shows the median over the last 4 frames (about a minute).

CamSense never fetches a frame itself. It adds **no requests to NYC DOT, no proxy calls and no server compute**.

## External resources

| Resource                   | Host                                                          | When fetched                          | Size                                                                                   |
| -------------------------- | ------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------- |
| Model weights              | Hugging Face Hub (`huggingface.co`, CDN on `*.hf.co`)         | First time a viewer turns CamSense on | 11.2 MB int8 (WASM), 41.5 MB fp32 (WebGPU; 21 MB fp16 with `?camsense-precision=fp16`) |
| ONNX Runtime Web (JS+WASM) | jsDelivr, pinned to `ORT_WASM_CDN` in `src/lib/assets/cdn.ts` | Same                                  | ~27 MB WASM before compression                                                         |

Both are cached by the browser after the first load (Transformers.js uses Cache Storage for the model).

- **Model**: [`onnx-community/dfine_s_coco-ONNX`](https://huggingface.co/onnx-community/dfine_s_coco-ONNX), an ONNX export of `ustc-community/dfine-small-coco` (Apache-2.0 on its card). The onnx-community repo states no license of its own. Nano (`dfine_n_coco-ONNX`) was tried first and missed about half the people on dark frames.
- **Why not YOLO**: Ultralytics YOLO weights are AGPL-3.0, which doesn't fit this MIT repo.
- **Auth**: none. **Rate limits**: none documented for public model downloads; each viewer downloads once and then reads from the browser cache.
- **Privacy**: the viewer's browser contacts Hugging Face and jsDelivr when CamSense is turned on, which shares their IP address with those hosts. No camera image or result leaves the browser. Self-hosting both in `mketiku/nycgrid-assets` would remove the Hugging Face request if that matters.

## CSP

`src/lib/security/headers.ts` adds:

- `'wasm-unsafe-eval'` in `script-src`: lets WebAssembly compile. It does not allow JS `eval`.
- `ORT_WASM_CDN` (one exact jsDelivr path) in `script-src` and `connect-src`: the worker imports ONNX Runtime's loader from there. `env.useWasmCache = false` makes it import the file directly instead of re-wrapping it as a `blob:` script.
- Hugging Face hosts in `connect-src`: model downloads.

**When Dependabot bumps `@huggingface/transformers`**, `src/lib/assets/cdn.test.ts` fails if `onnxruntime-web` moved. Update `ORT_WEB_VERSION` to the new version.

## Terms of Service review (NYC DOT)

- The public NYC DOT pages ([cameras](https://www.nyc.gov/html/dot/html/motorist/atis.shtml), [data feeds](https://www.nyc.gov/html/dot/html/about/datafeeds.shtml)) state no restriction on analysing camera images. The data-feeds page says developers who want the cameras' **data feed** must sign a data-sharing agreement, and asks for a disclaimer when DOT data is used in an application. NycGrid uses the public image endpoint, not the feed.
- The subscriber agreement's terms, as summarised in [data-sources.md](../context/data-sources.md): permitted use (§5) is "interactive and related news-oriented services"; no mirroring (§6); attribution (§4). CamSense stores nothing, mirrors nothing, and keeps the existing "Source: NYC DOT" attribution.
- CamSense **counts objects in a single frame**. It doesn't identify, track or link anyone across frames, and keeps no history beyond four sets of counts in memory. That keeps it inside AGENTS.md's no-surveillance rule.
- The agreement is still unsigned (see ROADMAP). CamSense doesn't change that, but it's another non-news use worth naming in the §5 written-approval request.

## Failure modes

| Failure                           | What the viewer sees                                         |
| --------------------------------- | ------------------------------------------------------------ |
| No WebGPU                         | Falls back to WASM; status line shows "WASM"                 |
| Model or runtime download blocked | "CamSense couldn't run here: …"; the live feed is unaffected |
| Camera offline or frame fails     | No new counts; last counts stay until the next frame         |
| Switching cameras                 | Counts reset; a result still in flight is ignored            |

## Cost

Zero server cost: inference runs on the viewer's device and reuses frames already loaded. Vercel bandwidth is unchanged because the model and runtime come from Hugging Face and jsDelivr.
