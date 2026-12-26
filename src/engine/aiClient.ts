import type { AiPlatform, ChatMessage, ResolvedAiConfig, WizardQuestion } from '../types';

interface GeminiPart {
  text?: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
  error?: {
    message?: string;
  };
}

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

interface AnthropicResponse {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
  error?: {
    message?: string;
  };
}

async function fetchWithRetry(url: string, init: RequestInit, retries = 2): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, init);
      if ((response.status === 429 || response.status === 503) && attempt < retries) {
        const delayMs = 700 * Math.pow(2, attempt);
        await new Promise((resolve) => window.setTimeout(resolve, delayMs));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => window.setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  if (lastError instanceof TypeError) {
    throw new Error('Network or CORS error — verify the Base URL and that the endpoint allows browser requests.');
  }
  throw lastError instanceof Error ? lastError : new Error('Network error while contacting AI API');
}

function buildOpenAiHeaders(config: ResolvedAiConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'ONEDAY Prompt Creator';
  }
  return headers;
}

function buildAnthropicHeaders(config: ResolvedAiConfig): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-api-key': config.apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  };
}

export async function validateAiConfig(config: ResolvedAiConfig): Promise<{ ok: boolean; error?: string }> {
  if (config.requiresApiKey && !config.apiKey) {
    return { ok: false, error: 'EMPTY_KEY' };
  }
  if (!config.baseUrl) {
    return { ok: false, error: 'EMPTY_URL' };
  }

  try {
    if (config.protocol === 'gemini') {
      const res = await fetch(`${config.baseUrl}/models?pageSize=1`, {
        method: 'GET',
        headers: { 'x-goog-api-key': config.apiKey },
      });
      if (res.ok) return { ok: true };
      const data = (await res.json().catch(() => ({}))) as GeminiResponse;
      return { ok: false, error: data.error?.message ?? `HTTP ${res.status}` };
    }

    if (config.protocol === 'anthropic') {
      const res = await fetch(`${config.baseUrl}/models?limit=1`, {
        method: 'GET',
        headers: buildAnthropicHeaders(config),
      });
      if (res.ok) return { ok: true };
      const data = (await res.json().catch(() => ({}))) as AnthropicResponse;
      return { ok: false, error: data.error?.message ?? `HTTP ${res.status}` };
    }

    // OpenAI-compatible: check GET /models first
    const headers = buildOpenAiHeaders(config);
    const modelsRes = await fetch(`${config.baseUrl}/models`, {
      method: 'GET',
      headers,
    });
    if (modelsRes.ok) {
      return { ok: true };
    }

    // Some custom OpenAI-compatible servers don't implement GET /models (404/405): try a tiny completion ping
    if (modelsRes.status === 404 || modelsRes.status === 405) {
      const pingRes = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: config.model,
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 1,
        }),
      });
      if (pingRes.ok) return { ok: true };
      const pingData = (await pingRes.json().catch(() => ({}))) as OpenAiChatResponse;
      return { ok: false, error: pingData.error?.message ?? `HTTP ${pingRes.status}` };
    }

    const data = (await modelsRes.json().catch(() => ({}))) as OpenAiChatResponse;
    return { ok: false, error: data.error?.message ?? `HTTP ${modelsRes.status}` };
  } catch (err) {
    if (err instanceof TypeError) {
      return { ok: false, error: 'CORS_OR_NETWORK' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

async function generateText(params: {
  config: ResolvedAiConfig;
  systemInstruction: string;
  messages: ChatMessage[];
  temperature?: number;
  expectJson?: boolean;
}): Promise<string> {
  const { config, systemInstruction, messages, temperature = 0.55, expectJson = false } = params;

  if (!config.model) {
    throw new Error('Model ID is required');
  }

  // 1. Google Gemini Native Protocol
  if (config.protocol === 'gemini') {
    const body: Record<string, unknown> = {
      system_instruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: messages.map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.text }],
      })),
      generationConfig: {
        temperature,
        ...(expectJson ? { responseMimeType: 'application/json' } : {}),
      },
    };

    const res = await fetchWithRetry(
      `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey,
        },
        body: JSON.stringify(body),
      },
    );

    const data = (await res.json().catch(() => ({}))) as GeminiResponse;
    if (!res.ok) {
      throw new Error(data.error?.message ?? `HTTP ${res.status}`);
    }
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();
    if (!text) throw new Error('Empty response returned by Gemini API');
    return text;
  }

  // 2. Anthropic Claude Messages Protocol
  if (config.protocol === 'anthropic') {
    const res = await fetchWithRetry(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: buildAnthropicHeaders(config),
      body: JSON.stringify({
        model: config.model,
        max_tokens: 4096,
        temperature,
        system: systemInstruction,
        messages: messages.map((m) => ({
          role: m.role === 'model' ? 'assistant' : 'user',
          content: m.text,
        })),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as AnthropicResponse;
    if (!res.ok) {
      throw new Error(data.error?.message ?? `HTTP ${res.status}`);
    }
    const text = data.content
      ?.filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('')
      .trim();
    if (!text) throw new Error('Empty response returned by Anthropic API');
    return text;
  }

  // 3. OpenAI-Compatible Chat Completions Protocol (OpenAI, OpenRouter, DeepSeek, Groq, xAI, Ollama, Typhoon, Custom)
  const payload: Record<string, unknown> = {
    model: config.model,
    messages: [
      { role: 'system', content: systemInstruction },
      ...messages.map((m) => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.text,
      })),
    ],
  };

  // Reasoning models like OpenAI o3-mini disallow custom temperature
  if (!/^o[134](-|$)/i.test(config.model)) {
    payload.temperature = temperature;
  }

  const res = await fetchWithRetry(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: buildOpenAiHeaders(config),
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as OpenAiChatResponse;
  if (!res.ok) {
    throw new Error(data.error?.message ?? `HTTP ${res.status}`);
  }

  const rawContent = data.choices?.[0]?.message?.content;
  const text =
    typeof rawContent === 'string'
      ? rawContent.trim()
      : Array.isArray(rawContent)
        ? rawContent
            .map((part) => part.text ?? '')
            .join('')
            .trim()
        : '';

  if (!text) throw new Error(`Empty response returned by ${config.providerName}`);
  return text;
}

function extractJsonArray(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI response did not contain a valid JSON array');
  }
}

export async function enhancePromptWithAi(params: {
  config: ResolvedAiConfig;
  currentPrompt: string;
  aiPlatform: AiPlatform;
  outputLang: 'th' | 'en';
}): Promise<string> {
  const langDirective =
    params.outputLang === 'th'
      ? 'Write the enhanced prompt in clear, natural Thai (keep technical identifiers/code terms in English).'
      : 'Write the enhanced prompt in crisp, high-signal English.';

  const systemInstruction = `You are a Principal Prompt Engineer specializing in coding assistant prompts (Claude, ChatGPT, Gemini, Cursor IDE, Google Apps Script).
Upgrade the user's draft prompt so an AI coding assistant produces higher-quality, bug-free, production-ready code on the first pass.
Rules:
- Preserve the user's chosen tech stack and constraints (never introduce conflicting frameworks or databases).
- Add concrete acceptance criteria, edge-case handling, security boundaries, and verification steps.
- Target platform style: ${params.aiPlatform}.
- ${langDirective}
- Output ONLY the final Markdown prompt with no meta commentary.`;

  return generateText({
    config: params.config,
    systemInstruction,
    messages: [{ role: 'user', text: params.currentPrompt }],
    temperature: 0.45,
  });
}

export async function sendChatTurn(params: {
  config: ResolvedAiConfig;
  history: ChatMessage[];
  uiLang: 'th' | 'en';
}): Promise<string> {
  const systemInstruction =
    params.uiLang === 'th'
      ? 'คุณคือผู้เชี่ยวชาญด้าน Product & Software Architecture ที่ช่วยผู้ใช้คุยเพื่อตกผลึกความต้องการก่อนสร้าง Prompt สำหรับ AI เขียนโค้ด ถามคำถามที่สำคัญและกระชับ (ครั้งละ 2-3 ข้อ) เช่น กลุ่มผู้ใช้ ฟีเจอร์หลัก การเก็บข้อมูล และข้อจำกัด ตอบเป็นภาษาไทยอย่างเป็นมิตรและชัดเจน'
      : 'You are a senior product & software architect helping the user refine requirements before generating a coding prompt. Ask 2-3 concise, high-leverage clarifying questions per turn (users, core workflows, data model, constraints).';

  return generateText({
    config: params.config,
    systemInstruction,
    messages: params.history,
    temperature: 0.65,
  });
}

export async function extractPromptFromChat(params: {
  config: ResolvedAiConfig;
  history: ChatMessage[];
  aiPlatform: AiPlatform;
  outputLang: 'th' | 'en';
}): Promise<string> {
  const transcript = params.history
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    .join('\n\n');

  const langDirective =
    params.outputLang === 'th'
      ? 'Write the final prompt in clear Thai (keeping technical terms in English).'
      : 'Write the final prompt in crisp English.';

  const systemInstruction = `Synthesize the conversation transcript into a complete, well-structured, production-ready coding prompt optimized for ${params.aiPlatform}.
- Include: Project Overview, Confirmed Requirements, Suggested Tech Stack (only what fits the discussion), Architecture & Edge Cases, UI/UX Guidelines, and Deliverables.
- ${langDirective}
- Return ONLY the Markdown prompt.`;

  return generateText({
    config: params.config,
    systemInstruction,
    messages: [{ role: 'user', text: transcript }],
    temperature: 0.4,
  });
}

export async function generateWizardQuestions(params: {
  config: ResolvedAiConfig;
  projectName: string;
  requirements: string;
  uiLang: 'th' | 'en';
}): Promise<WizardQuestion[]> {
  const langName = params.uiLang === 'th' ? 'Thai' : 'English';
  const systemInstruction = `You are an expert technical discovery interviewer.
Given a project name and rough description, generate exactly 4 high-impact clarifying questions in ${langName} that will dramatically improve an AI coding prompt.
Return ONLY valid JSON matching this array schema (no markdown fences, no prose):
[
  {
    "id": "q1",
    "question": "...",
    "placeholder": "...",
    "suggestions": ["option 1", "option 2", "option 3"]
  }
]`;

  const raw = await generateText({
    config: params.config,
    systemInstruction,
    messages: [
      {
        role: 'user',
        text: `Project Name: ${params.projectName || 'Untitled'}\nIdea / Requirements:\n${params.requirements || 'General web app'}`,
      },
    ],
    temperature: 0.5,
    expectJson: true,
  });

  const parsed = extractJsonArray(raw) as Array<{
    id?: string;
    question?: string;
    placeholder?: string;
    suggestions?: string[];
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Could not parse wizard questions');
  }

  return parsed.slice(0, 5).map((item, idx) => ({
    id: item.id || `q${idx + 1}`,
    question: item.question || `Question ${idx + 1}`,
    placeholder: item.placeholder || '',
    suggestions: Array.isArray(item.suggestions) ? item.suggestions.slice(0, 4) : [],
    answer: '',
  }));
}

export async function synthesizeWizardPrompt(params: {
  config: ResolvedAiConfig;
  projectName: string;
  requirements: string;
  questions: WizardQuestion[];
  aiPlatform: AiPlatform;
  outputLang: 'th' | 'en';
}): Promise<string> {
  const qaBlock = params.questions
    .map((q, idx) => `${idx + 1}. Q: ${q.question}\n   A: ${q.answer.trim() || '(No preference / use best practice)'}`)
    .join('\n\n');

  const langDirective =
    params.outputLang === 'th'
      ? 'Write the final prompt in clear Thai (keeping technical terms in English).'
      : 'Write the final prompt in crisp English.';

  const systemInstruction = `Create a comprehensive, structured developer prompt optimized for ${params.aiPlatform} using the project brief and discovery Q&A below.
- ${langDirective}
- Output ONLY the final Markdown prompt.`;

  return generateText({
    config: params.config,
    systemInstruction,
    messages: [
      {
        role: 'user',
        text: `Project: ${params.projectName || 'Untitled'}\nInitial Brief:\n${params.requirements}\n\nDiscovery Q&A:\n${qaBlock}`,
      },
    ],
    temperature: 0.45,
  });
}
