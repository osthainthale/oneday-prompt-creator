export type UiLang = 'th' | 'en';
export type OutputLang = 'auto' | 'en' | 'th';
export type Theme = 'dark' | 'light';
export type AppMode = 'manual' | 'chat' | 'wizard' | 'gas';
export type AiPlatform = 'claude' | 'chatgpt' | 'gemini' | 'cursor';
export type DifficultyLevel = 'beginner' | 'balanced' | 'expert';
export type UiTone = 'modern' | 'playful' | 'corporate' | 'minimal' | 'bold';
export type OutputViewMode = 'raw' | 'preview';

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'openrouter'
  | 'deepseek'
  | 'groq'
  | 'xai'
  | 'custom';

export type AiProtocol = 'gemini' | 'anthropic' | 'openai-compatible';

export interface AiProviderPreset {
  id: AiProviderId;
  name: string;
  protocol: AiProtocol;
  defaultBaseUrl: string;
  requiresApiKey: boolean;
  keyPlaceholder: string;
  models: Array<{ value: string; label: string }>;
}

export interface ProviderProfile {
  apiKey: string;
  model: string;
  customModel: string;
  baseUrl: string;
}

export interface AiSettings {
  activeProvider: AiProviderId;
  profiles: Record<AiProviderId, ProviderProfile>;
}

export interface ResolvedAiConfig {
  provider: AiProviderId;
  providerName: string;
  protocol: AiProtocol;
  apiKey: string;
  model: string;
  baseUrl: string;
  requiresApiKey: boolean;
}

export interface TechStack {
  platform: string;
  language: string;
  database: string;
  css: string;
  auth: string;
  deployment: string;
}

export interface GasConfig {
  service: string;
  trigger: string;
  spreadsheetId: string;
}

export interface DraftState {
  mode: AppMode;
  aiPlatform: AiPlatform;
  outputLang: OutputLang;
  projectName: string;
  projectRequirements: string;
  difficulty: DifficultyLevel;
  uiTone: UiTone;
  techStack: TechStack;
  gas: GasConfig;
  generatedPrompt: string;
}

export interface PromptHistoryItem {
  id: string;
  createdAt: number;
  projectName: string;
  mode: AppMode;
  aiPlatform: AiPlatform;
  outputLang: 'th' | 'en';
  prompt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface WizardQuestion {
  id: string;
  question: string;
  placeholder: string;
  suggestions: string[];
  answer: string;
}

export interface TemplatePreset {
  id: string;
  icon: string;
  title: Record<UiLang, string>;
  description: Record<UiLang, string>;
  projectName: Record<UiLang, string>;
  requirements: Record<UiLang, string>;
  recommendedStack: Partial<TechStack>;
  recommendedTone: UiTone;
}

export interface SelectOption {
  value: string;
  label: string;
  gasCompatible?: boolean;
}
