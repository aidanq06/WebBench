import type { ChatMessage } from './index'

// Match the WebLLM catalog and keep R1's working set bounded on a laptop GPU.
// Leave room for the model's system prompt, generation header and role markers.
const context = 4096
const templateTokens = 128
const roleTokens = 16
const replyReserve = 1024

export class ChatInputError extends Error {}
export const tooLong = 'This message is too long for the local model. Send it in smaller parts.'

// Count the actual text with the loaded model's tokenizer. Discard only whole
// user/assistant pairs, keeping the latest question intact even if it's long.
export async function chatWindow(messages: ChatMessage[], count: (text: string) => number | Promise<number>) {
  let first = messages.length - 1
  const latest = messages[first]
  if (latest?.role !== 'user' || !latest.content.trim()) throw new ChatInputError('Enter a message to start chatting.')
  let available = context - templateTokens - roleTokens - await count(latest.content)
  if (available < 256) throw new ChatInputError(tooLong)

  while (first >= 2 && available > replyReserve) {
    const question = messages[first - 2]
    const answer = messages[first - 1]
    if (question.role !== 'user' || answer.role !== 'assistant') break
    const cost = 2 * roleTokens + await count(question.content) + await count(answer.content)
    if (available - cost < replyReserve) break
    available -= cost
    first -= 2
  }
  return { messages: messages.slice(first), maxTokens: Math.min(available, 1536) }
}
