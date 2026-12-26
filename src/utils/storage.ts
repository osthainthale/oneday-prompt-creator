import { AI_PROVIDERS, CUSTOM_MODEL_SENTINEL, getProviderPreset } from '../data/catalog';
import type {
  AiProviderId,
  AiSettings,
  DraftState,
  PromptHistoryItem,
  ProviderProfile,
  ResolvedAiConfig,
  Theme,
  UiLang,
} from '../types';

const KEYS = {
  theme: 'oneday_v2_theme',
  lang: 'oneday_v2_lang',
  aiSettings: 'oneday_v2_ai_settings',
  legacyGeminiKey: 'oneday_v2_gemini_key',
  draft: 'oneday_v2_draft',
  history: 'oneday_v2_history',
} as const;

export const DEFAULT_DRAFT: DraftState = {
  mode: 'manual',
  aiPlatform: 'claude',
  outputLang: 'auto',
  projectName: '',
  projectRequirements: '',
  difficulty: 'balanced',
  uiTone: 'modern',
  techStack: {
    platform: 'nextjs',
    language: 'typescript',
    database: 'supabase',
    css: 'tailwind',
    auth: 'supabase_auth',
    deployment: 'cloudflare',
  },
  gas: {
    service: 'sheets',
    trigger: 'manual',
    spreadsheetId: '',
  },
  generatedPrompt: '',
};

function createDefaultProfiles(): Record<AiProviderId, ProviderProfile> {
  const profiles = {} as Record<AiProviderId, ProviderProfile>;
  for (const preset of AI_PROVIDERS) {
    profiles[preset.id] = {
      apiKey: '',
      model: preset.models[0]?.value ?? CUSTOM_MODEL_SENTINEL,
      customModel: '',
      baseUrl: preset.defaultBaseUrl,
    };
  }
  return profiles;
}

export function createDefaultAiSettings(): AiSettings {
  return {
    activeProvider: 'gemini',
    profiles: createDefaultProfiles(),
  };
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function loadTheme(): Theme {
  const saved = safeGet(KEYS.theme);
  if (saved === 'light' || saved === 'dark') return saved;
  return 'dark';
}

export function saveTheme(theme: Theme): void {
  safeSet(KEYS.theme, theme);
}

export function loadLang(): UiLang {
  const saved = safeGet(KEYS.lang);
  if (saved === 'en' || saved === 'th') return saved;
  return 'th';
}

export function saveLang(lang: UiLang): void {
  safeSet(KEYS.lang, lang);
}

export function loadAiSettings(): AiSettings {
  const defaults = createDefaultAiSettings();
  const raw = safeGet(KEYS.aiSettings);
  if (!raw) {
    const legacyKey = safeGet(KEYS.legacyGeminiKey);
    if (legacyKey) {
      defaults.profiles.gemini.apiKey = legacyKey;
    }
    return defaults;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    const validProvider = AI_PROVIDERS.some((p) => p.id === parsed.activeProvider)
      ? (parsed.activeProvider as AiProviderId)
      : 'gemini';

    const mergedProfiles = createDefaultProfiles();
    if (parsed.profiles) {
      for (const preset of AI_PROVIDERS) {
        const savedProfile = parsed.profiles[preset.id];
        if (savedProfile) {
          mergedProfiles[preset.id] = {
            apiKey: typeof savedProfile.apiKey === 'string' ? savedProfile.apiKey : '',
            model: typeof savedProfile.model === 'string' && savedProfile.model ? savedProfile.model : mergedProfiles[preset.id].model,
            customModel: typeof savedProfile.customModel === 'string' ? savedProfile.customModel : '',
            baseUrl: typeof savedProfile.baseUrl === 'string' && savedProfile.baseUrl.trim()
              ? savedProfile.baseUrl
              : preset.defaultBaseUrl,
          };
        }
      }
    }

    return {
      activeProvider: validProvider,
      profiles: mergedProfiles,
    };
  } catch {
    return defaults;
  }
}

export function saveAiSettings(settings: AiSettings): void {
  safeSet(KEYS.aiSettings, JSON.stringify(settings));
}

export function resolveAiConfig(settings: AiSettings): ResolvedAiConfig {
  const preset = getProviderPreset(settings.activeProvider);
  const profile = settings.profiles[preset.id];
  const resolvedModel =
    profile.model === CUSTOM_MODEL_SENTINEL
      ? profile.customModel.trim() || preset.models[0]?.value || ''
      : profile.model;

  return {
    provider: preset.id,
    providerName: preset.name,
    protocol: preset.protocol,
    apiKey: profile.apiKey.trim(),
    model: resolvedModel,
    baseUrl: (profile.baseUrl.trim() || preset.defaultBaseUrl).replace(/\/+$/, ''),
    requiresApiKey: preset.requiresApiKey,
  };
}

export function loadDraft(): DraftState {
  const raw = safeGet(KEYS.draft);
  if (!raw) return structuredClone(DEFAULT_DRAFT);
  try {
    const parsed = JSON.parse(raw) as Partial<DraftState>;
    return {
      ...DEFAULT_DRAFT,
      ...parsed,
      techStack: {
        ...DEFAULT_DRAFT.techStack,
        ...(parsed.techStack ?? {}),
      },
      gas: {
        ...DEFAULT_DRAFT.gas,
        ...(parsed.gas ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_DRAFT);
  }
}

export function saveDraft(draft: DraftState): void {
  safeSet(KEYS.draft, JSON.stringify(draft));
}

export function loadHistory(): PromptHistoryItem[] {
  const raw = safeGet(KEYS.history);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PromptHistoryItem[]).slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function pushHistory(item: Omit<PromptHistoryItem, 'id' | 'createdAt'>): PromptHistoryItem[] {
  const current = loadHistory();
  const next: PromptHistoryItem[] = [
    {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    },
    ...current.filter((entry) => entry.prompt !== item.prompt),
  ].slice(0, 10);
  safeSet(KEYS.history, JSON.stringify(next));
  return next;
}

export function clearHistory(): void {
  safeRemove(KEYS.history);
}
