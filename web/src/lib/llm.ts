// OpenAI 兼容 LLM 客户端。只在服务端使用，API key 不会出现在前端。
// 端侧推理（Flutter 版的 ModelDownloadService / MnnInferenceService）已砍掉，统一走云端。

export const LLM_TIMEOUT_MS = 30_000;

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

export type LlmResult =
  | { ok: true; content: string }
  | { ok: false; reason: 'not_configured' | 'timeout' | 'http_error' | 'network_error' | 'empty_response'; detail?: string };

/** 读取并校验三个 env，任一为空即视为未配置 */
export function getLlmConfig(): LlmConfig | null {
  const baseUrl = (process.env.LLM_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const apiKey = (process.env.LLM_API_KEY ?? '').trim();
  const model = (process.env.LLM_MODEL ?? '').trim();
  if (!baseUrl || !apiKey || !model) return null;
  return { baseUrl, apiKey, model };
}

export function isLlmConfigured(): boolean {
  return getLlmConfig() !== null;
}

function extractContent(data: unknown): string {
  const choice = (data as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0];
  const content = choice?.message?.content;
  if (typeof content === 'string') return content.trim();
  // 部分兼容端点返回 content 为数组（多模态格式）
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'object' && part && 'text' in part ? String((part as { text: unknown }).text) : ''))
      .join('')
      .trim();
  }
  return '';
}

/**
 * 调用 {LLM_BASE_URL}/chat/completions。
 * 任何失败都以 { ok: false } 返回，绝不抛异常 —— 上层据此降级。
 */
export async function chatCompletion(
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number; timeoutMs?: number } = {},
): Promise<LlmResult> {
  const config = getLlmConfig();
  if (!config) return { ok: false, reason: 'not_configured' };

  const { temperature = 0.8, maxTokens = 300, timeoutMs = LLM_TIMEOUT_MS } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 300);
      return { ok: false, reason: 'http_error', detail: `${res.status} ${detail}` };
    }

    const data = await res.json();
    const content = extractContent(data);
    if (!content) return { ok: false, reason: 'empty_response' };
    return { ok: true, content };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, reason: 'timeout' };
    }
    return { ok: false, reason: 'network_error', detail: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}
