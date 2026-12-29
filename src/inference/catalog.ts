// Keep the WebLLM bundle in the worker. The catalog test checks these IDs and
// memory estimates against its prebuilt records. Download sizes are approximate
// decimal MB from each mlc-ai model's public file list, excluding runtime code.
export const models = [
  { provider: 'qwen', name: 'Qwen3', size: '0.6B', id: 'Qwen3-0.6B-q4f32_1-MLC', vramMB: 1924.98, downloadMB: 352 },
  { provider: 'qwen', name: 'Qwen3', size: '1.7B', id: 'Qwen3-1.7B-q4f32_1-MLC', vramMB: 2635.44, downloadMB: 985 },
  { provider: 'meta', name: 'Llama 3.2', size: '1B', id: 'Llama-3.2-1B-Instruct-q4f32_1-MLC', vramMB: 1128.82, downloadMB: 705 },
  { provider: 'meta', name: 'Llama 3.2', size: '3B', id: 'Llama-3.2-3B-Instruct-q4f32_1-MLC', vramMB: 2951.51, downloadMB: 1817 },
  { provider: 'google', name: 'Gemma 3', size: '1B', id: 'gemma3-1b-it-q4f16_1-MLC', vramMB: 711.07, downloadMB: 603 },
  { provider: 'google', name: 'Gemma 2', size: '2B', id: 'gemma-2-2b-it-q4f32_1-MLC', vramMB: 2508.75, downloadMB: 1494 },
] as const

export type Model = (typeof models)[number]

// Mirror WebLLM's minimum adapter requirements before requesting any weights.
export async function checkDevice(model?: Model): Promise<string | null> {
  if (!globalThis.isSecureContext) return 'Open WebBench over HTTPS or on localhost to use WebGPU.'
  if (!navigator.gpu) return 'WebGPU is unavailable. Try a recent version of Chrome or Edge with hardware acceleration enabled.'
  let timer: ReturnType<typeof setTimeout> | undefined
  let adapter: GPUAdapter | null | 'timeout'
  try {
    adapter = await Promise.race([
      navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }),
      new Promise<'timeout'>(resolve => { timer = setTimeout(() => resolve('timeout'), 15_000) }),
    ])
  } catch {
    adapter = null
  } finally {
    clearTimeout(timer)
  }
  if (adapter === 'timeout') return 'The browser didn’t finish checking WebGPU. Restart it or try Chrome or Edge.'
  if (!adapter) return 'No WebGPU adapter was found. Enable hardware acceleration and restart your browser.'
  const limits = adapter.limits
  if (limits.maxComputeWorkgroupStorageSize < 32768 || limits.maxStorageBuffersPerShaderStage < 10 ||
      limits.maxBufferSize < 2 ** 28 || limits.maxStorageBufferBindingSize < 2 ** 27) {
    return 'This GPU falls below WebLLM’s compute limits. Try another device or update your graphics driver.'
  }
  if (model?.id.includes('-q4f16') && !adapter.features.has('shader-f16')) {
    return 'Gemma 3 needs 16-bit shader support. Try Qwen3 or Llama 3.2 on this device.'
  }
  return null
}
