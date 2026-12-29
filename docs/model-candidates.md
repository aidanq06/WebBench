# Models to try next

Start with **Ministral 3 3B Instruct** and **Phi-4 Mini Instruct**. They add Mistral AI and Microsoft, and give Llama 3.2 3B two peers for a roughly size-matched comparison. Keep Qwen3 0.6B as the first selection for a small initial download.

## Fit for WebBench

These are candidates for testing. No candidate was scored. The comparison uses the [WebLLM 0.2.89 catalog](https://github.com/mlc-ai/web-llm/blob/v0.2.89/src/config.ts) installed in this project. Each download links to the exact 4-bit build's file list. Memory is WebLLM's estimate in MB for a 4,096-token context.

| Candidate | First download | GPU memory, q4f32 | GPU memory, q4f16 | Why try it |
| --- | ---: | ---: | ---: | --- |
| [Mistral AI · Ministral 3 3B Instruct](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512#recommended-settings) | [1,947 MB](https://huggingface.co/mlc-ai/Ministral-3-3B-Instruct-2512-BF16-q4f32_1-MLC/tree/main) | 3,532 | 2,864 | First pick. Mistral recommends low temperatures for production, which fits our temperature-zero tests. Use the Instruct variant. |
| [Microsoft · Phi-4 Mini Instruct](https://huggingface.co/microsoft/Phi-4-mini-instruct) | [2,180 MB](https://huggingface.co/mlc-ai/Phi-4-mini-instruct-q4f32_1-MLC/tree/main) | 4,221 | 3,438 | A [3.8B model](https://www.microsoft.com/en-us/research/publication/phi-4-mini-technical-report-compact-yet-powerful-multimodal-language-models-via-mixture-of-loras/) for comparing math, code tracing and instruction following. |
| [Hugging Face · SmolLM2 360M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) | [207 MB](https://huggingface.co/mlc-ai/SmolLM2-360M-Instruct-q4f32_1-MLC/tree/main) | 580 | 376 | A small baseline for visitors trying WebGPU for the first time. Compare with Qwen3 0.6B. |
| [Liquid AI · LFM2.5 1.2B Instruct](https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct) | [663 MB](https://huggingface.co/mlc-ai/LFM2.5-1.2B-Instruct-q4f32_1-MLC/tree/main) | 1,172 | 1,001 | A low-memory alternative near the download size of Llama 3.2 1B and Gemma 3 1B. |
| [DeepSeek · R1 Distill Qwen 7B](https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-7B) | [4,292 MB](https://huggingface.co/mlc-ai/DeepSeek-R1-Distill-Qwen-7B-q4f32_1-MLC/tree/main) | 5,900 | 5,107 | Reserve for a reasoning suite with its own generation settings and results. |

## DeepSeek in WebBench

[WebLLM disables its 1.5B build](https://github.com/mlc-ai/web-llm/blob/v0.2.89/src/config.ts#L480-L535) because of a correctness issue. The smallest enabled R1 distillation in that runtime is 7B. WebBench runs [R1 Distill Qwen 1.5B](https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B) through [Transformers.js on WebGPU](https://github.com/huggingface/transformers.js-examples/tree/main/deepseek-r1-webgpu), with [1.37 GB of q4f16 weights](https://huggingface.co/onnx-community/DeepSeek-R1-Distill-Qwen-1.5B-ONNX/tree/main/onnx).

The [R1 worker](../src/inference/deepseek.ts) uses a 1,024-token limit and greedy decoding for repeatability. [DeepSeek recommends sampling at 0.5–0.7](https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B#usage-recommendations) for its own evaluations. WebBench scores should be interpreted under the settings used here. The standard WebLLM models have a 160-token limit.

## Verification and rollout

For each row in the WebLLM table, the download estimate sums the public repository's file sizes in decimal MB for `q4f32_1`, excluding the WebAssembly runtime. Both precision variants had reachable chat configs and runtime URLs when checked. Actual memory depends on the device. No weights were downloaded or run for this comparison.

- Start with `q4f32_1` for broad compatibility. The [device check](../src/inference/catalog.ts) requires `shader-f16` for `q4f16_1`. If both builds are offered, keep their exact IDs in results so speed comparisons use matching builds.
- Run the same twelve questions on each candidate and the existing Llama 3.2 3B. Check cold downloads, cached reloads, missing final answers, formatting failures, accuracy and speed separately. Keep simulated leaderboard runs out of this comparison.
- As the catalog grows beyond seven choices, consider a full model picker so the launch controls remain easy to reach on small screens.
