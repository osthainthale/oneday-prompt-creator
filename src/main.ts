import './styles/main.css';

import {
  AI_PLATFORMS,
  AI_PROVIDERS,
  CUSTOM_MODEL_SENTINEL,
  GAS_SERVICES,
  GAS_TRIGGERS,
  getProviderPreset,
  STACK_OPTIONS,
  TEMPLATES,
} from './data/catalog';
import {
  enhancePromptWithAi,
  extractPromptFromChat,
  generateWizardQuestions,
  sendChatTurn,
  synthesizeWizardPrompt,
  validateAiConfig,
} from './engine/aiClient';
import { buildPrompt, resolveOutputLang } from './engine/promptBuilder';
import { applyTranslations, t } from './i18n';
import type {
  AiPlatform,
  AiProviderId,
  AiSettings,
  AppMode,
  ChatMessage,
  DifficultyLevel,
  DraftState,
  OutputLang,
  OutputViewMode,
  PromptHistoryItem,
  ResolvedAiConfig,
  SelectOption,
  Theme,
  UiLang,
  UiTone,
  WizardQuestion,
} from './types';
import { buildDownloadFilename, downloadTextFile } from './utils/download';
import { computePromptStats, renderMarkdownSafe } from './utils/markdown';
import {
  clearHistory,
  DEFAULT_DRAFT,
  loadAiSettings,
  loadDraft,
  loadHistory,
  loadLang,
  loadTheme,
  pushHistory,
  resolveAiConfig,
  saveAiSettings,
  saveDraft,
  saveLang,
  saveTheme,
} from './utils/storage';
import { showToast } from './utils/toast';

function byId<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as unknown as T;
}

function populateSelect(select: HTMLSelectElement, options: SelectOption[], selectedValue: string): void {
  select.innerHTML = '';
  for (const opt of options) {
    const optionEl = document.createElement('option');
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    if (opt.value === selectedValue) {
      optionEl.selected = true;
    }
    select.appendChild(optionEl);
  }
}

class PromptCreatorApp {
  private lang: UiLang = loadLang();
  private theme: Theme = loadTheme();
  private aiSettings: AiSettings = loadAiSettings();
  private draft: DraftState = loadDraft();
  private history: PromptHistoryItem[] = loadHistory();
  private outputView: OutputViewMode = 'raw';
  private activeTemplateId: string | null = null;
  private chatHistory: ChatMessage[] = [];
  private wizardQuestions: WizardQuestion[] = [];
  private draftTimer: number | null = null;

  // Cached DOM references
  private readonly langToggle = byId<HTMLButtonElement>('lang-toggle');
  private readonly themeToggle = byId<HTMLButtonElement>('theme-toggle');
  private readonly themeSun = byId<SVGElement>('theme-icon-sun');
  private readonly themeMoon = byId<SVGElement>('theme-icon-moon');

  private readonly aiProviderSelect = byId<HTMLSelectElement>('ai-provider');
  private readonly aiModelSelect = byId<HTMLSelectElement>('ai-model');
  private readonly aiCustomFields = byId<HTMLElement>('ai-custom-fields');
  private readonly aiBaseUrlWrap = byId<HTMLElement>('ai-base-url-wrap');
  private readonly aiBaseUrlInput = byId<HTMLInputElement>('ai-base-url');
  private readonly aiCustomModelWrap = byId<HTMLElement>('ai-custom-model-wrap');
  private readonly aiCustomModelInput = byId<HTMLInputElement>('ai-custom-model');
  private readonly apiKeyInput = byId<HTMLInputElement>('api-key-input');
  private readonly apiKeyToggle = byId<HTMLButtonElement>('api-key-toggle');
  private readonly apiKeySave = byId<HTMLButtonElement>('api-key-save');
  private readonly apiKeyValidate = byId<HTMLButtonElement>('api-key-validate');
  private readonly apiKeyValidateLabel = byId<HTMLSpanElement>('api-key-validate-label');
  private readonly apiKeyClear = byId<HTMLButtonElement>('api-key-clear');

  private readonly sectionTemplates = byId<HTMLElement>('section-templates');
  private readonly templateGrid = byId<HTMLElement>('template-grid');
  private readonly sectionGas = byId<HTMLElement>('section-gas');
  private readonly sectionStack = byId<HTMLElement>('section-stack');
  private readonly sectionSettings = byId<HTMLElement>('section-settings');
  private readonly sectionChat = byId<HTMLElement>('section-chat');
  private readonly sectionWizard = byId<HTMLElement>('section-wizard');
  private readonly projectFieldsWrapper = byId<HTMLElement>('project-fields-wrapper');
  private readonly uiToneGroup = byId<HTMLElement>('ui-tone-group');

  private readonly aiPlatformSelect = byId<HTMLSelectElement>('ai-platform');
  private readonly outputLangSelect = byId<HTMLSelectElement>('output-lang');
  private readonly projectNameInput = byId<HTMLInputElement>('project-name');
  private readonly projectReqInput = byId<HTMLTextAreaElement>('project-requirements');
  private readonly resetFormBtn = byId<HTMLButtonElement>('reset-form-btn');

  private readonly techPlatformSelect = byId<HTMLSelectElement>('tech-platform');
  private readonly techLanguageSelect = byId<HTMLSelectElement>('tech-language');
  private readonly techDatabaseSelect = byId<HTMLSelectElement>('tech-database');
  private readonly techCssSelect = byId<HTMLSelectElement>('tech-css');
  private readonly techAuthSelect = byId<HTMLSelectElement>('tech-auth');
  private readonly techDeploymentSelect = byId<HTMLSelectElement>('tech-deployment');
  private readonly stackGasNotice = byId<HTMLElement>('stack-gas-notice');
  private readonly stackCssWrap = byId<HTMLElement>('stack-css-wrap');
  private readonly stackDeployWrap = byId<HTMLElement>('stack-deploy-wrap');

  private readonly gasServiceSelect = byId<HTMLSelectElement>('gas-service');
  private readonly gasTriggerSelect = byId<HTMLSelectElement>('gas-trigger');
  private readonly gasSpreadsheetInput = byId<HTMLInputElement>('gas-spreadsheet-id');

  private readonly chatMessagesEl = byId<HTMLElement>('chat-messages');
  private readonly chatInput = byId<HTMLInputElement>('chat-input');
  private readonly chatSendBtn = byId<HTMLButtonElement>('chat-send');
  private readonly chatExtractBtn = byId<HTMLButtonElement>('chat-extract');
  private readonly chatClearBtn = byId<HTMLButtonElement>('chat-clear');

  private readonly wizardStartBtn = byId<HTMLButtonElement>('wizard-start');
  private readonly wizardStartLabel = byId<HTMLSpanElement>('wizard-start-label');
  private readonly wizardIntroEl = byId<HTMLElement>('wizard-intro');
  private readonly wizardQuestionsEl = byId<HTMLElement>('wizard-questions');
  private readonly wizardActionsEl = byId<HTMLElement>('wizard-actions');
  private readonly wizardSynthesizeBtn = byId<HTMLButtonElement>('wizard-synthesize');
  private readonly wizardRestartBtn = byId<HTMLButtonElement>('wizard-restart');

  private readonly generateBtn = byId<HTMLButtonElement>('generate-btn');
  private readonly enhanceBtn = byId<HTMLButtonElement>('enhance-btn');
  private readonly enhanceBtnLabel = byId<HTMLSpanElement>('enhance-btn-label');
  private readonly outputToolbar = byId<HTMLElement>('output-toolbar');
  private readonly outputStats = byId<HTMLElement>('output-stats');
  private readonly outputEmpty = byId<HTMLElement>('output-empty');
  private readonly outputRaw = byId<HTMLPreElement>('output-raw');
  private readonly outputPreview = byId<HTMLElement>('output-preview');
  private readonly viewRawBtn = byId<HTMLButtonElement>('view-raw-btn');
  private readonly viewPreviewBtn = byId<HTMLButtonElement>('view-preview-btn');
  private readonly copyBtn = byId<HTMLButtonElement>('copy-btn');
  private readonly downloadBtn = byId<HTMLButtonElement>('download-btn');

  private readonly historyListEl = byId<HTMLElement>('history-list');
  private readonly historyClearBtn = byId<HTMLButtonElement>('history-clear-btn');

  public init(): void {
    this.initSelects();
    this.syncProviderControls();
    this.syncControlsFromState();
    this.applyTheme();
    this.applyLang();
    this.renderTemplates();
    this.updateModeVisibility();
    this.syncGasStackCompatibility();
    this.renderOutput();
    this.renderChat();
    this.renderHistory();
    this.bindEvents();
  }

  private initSelects(): void {
    populateSelect(
      this.aiProviderSelect,
      AI_PROVIDERS.map((p) => ({ value: p.id, label: p.name })),
      this.aiSettings.activeProvider,
    );
    populateSelect(
      this.aiPlatformSelect,
      AI_PLATFORMS.map((p) => ({ value: p.value, label: p.label })),
      this.draft.aiPlatform,
    );
    populateSelect(this.techPlatformSelect, STACK_OPTIONS.platform, this.draft.techStack.platform);
    populateSelect(this.techLanguageSelect, STACK_OPTIONS.language, this.draft.techStack.language);
    populateSelect(this.techDatabaseSelect, STACK_OPTIONS.database, this.draft.techStack.database);
    populateSelect(this.techCssSelect, STACK_OPTIONS.css, this.draft.techStack.css);
    populateSelect(this.techAuthSelect, STACK_OPTIONS.auth, this.draft.techStack.auth);
    populateSelect(this.techDeploymentSelect, STACK_OPTIONS.deployment, this.draft.techStack.deployment);
    populateSelect(this.gasServiceSelect, GAS_SERVICES, this.draft.gas.service);
    populateSelect(this.gasTriggerSelect, GAS_TRIGGERS, this.draft.gas.trigger);
  }

  private syncProviderControls(): void {
    const providerId = this.aiSettings.activeProvider;
    const preset = getProviderPreset(providerId);
    const profile = this.aiSettings.profiles[providerId];

    this.aiProviderSelect.value = providerId;

    const modelOptions: SelectOption[] = [
      ...preset.models,
      { value: CUSTOM_MODEL_SENTINEL, label: t(this.lang, 'api.customModelOption') },
    ];
    populateSelect(this.aiModelSelect, modelOptions, profile.model);

    this.apiKeyInput.value = profile.apiKey;
    this.apiKeyInput.placeholder = preset.keyPlaceholder;
    this.aiBaseUrlInput.value = profile.baseUrl || preset.defaultBaseUrl;
    this.aiCustomModelInput.value = profile.customModel;

    const showBaseUrl = providerId === 'custom';
    const showCustomModel = profile.model === CUSTOM_MODEL_SENTINEL;
    const showRow = showBaseUrl || showCustomModel;

    this.aiCustomFields.classList.toggle('hidden', !showRow);
    this.aiBaseUrlWrap.classList.toggle('hidden', !showBaseUrl);
    this.aiCustomModelWrap.classList.toggle('hidden', !showCustomModel);
  }

  private syncControlsFromState(): void {
    this.aiPlatformSelect.value = this.draft.aiPlatform;
    this.outputLangSelect.value = this.draft.outputLang;
    this.projectNameInput.value = this.draft.projectName;
    this.projectReqInput.value = this.draft.projectRequirements;

    this.techPlatformSelect.value = this.draft.techStack.platform;
    this.techLanguageSelect.value = this.draft.techStack.language;
    this.techDatabaseSelect.value = this.draft.techStack.database;
    this.techCssSelect.value = this.draft.techStack.css;
    this.techAuthSelect.value = this.draft.techStack.auth;
    this.techDeploymentSelect.value = this.draft.techStack.deployment;

    this.gasServiceSelect.value = this.draft.gas.service;
    this.gasTriggerSelect.value = this.draft.gas.trigger;
    this.gasSpreadsheetInput.value = this.draft.gas.spreadsheetId;

    this.updatePressedGroup('.mode-card', 'mode', this.draft.mode);
    this.updatePressedGroup('.difficulty-btn', 'level', this.draft.difficulty);
    this.updatePressedGroup('.tone-chip', 'tone', this.draft.uiTone);
  }

  private updatePressedGroup(selector: string, datasetKey: string, activeValue: string): void {
    document.querySelectorAll<HTMLButtonElement>(selector).forEach((btn) => {
      const isActive = btn.dataset[datasetKey] === activeValue;
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  private scheduleDraftSave(): void {
    if (this.draftTimer !== null) {
      window.clearTimeout(this.draftTimer);
    }
    this.draftTimer = window.setTimeout(() => {
      saveDraft(this.draft);
      this.draftTimer = null;
    }, 180);
  }

  private applyTheme(): void {
    const isDark = this.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    this.themeSun.classList.toggle('hidden', !isDark);
    this.themeMoon.classList.toggle('hidden', isDark);
    saveTheme(this.theme);
  }

  private applyLang(): void {
    applyTranslations(this.lang);
    this.langToggle.textContent = this.lang === 'th' ? 'EN' : 'TH';
    saveLang(this.lang);
    this.syncProviderControls();
    this.renderTemplates();
    this.renderOutputStats();
    this.renderChat();
    this.renderHistory();
  }

  private renderTemplates(): void {
    this.templateGrid.innerHTML = '';
    for (const tpl of TEMPLATES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'template-card';
      btn.dataset.template = tpl.id;
      btn.setAttribute('aria-pressed', String(this.activeTemplateId === tpl.id));

      const iconDiv = document.createElement('div');
      iconDiv.className = 'text-xl mb-1.5';
      iconDiv.setAttribute('aria-hidden', 'true');
      iconDiv.textContent = tpl.icon;

      const titleDiv = document.createElement('div');
      titleDiv.className = 'font-semibold text-sm text-slate-900 dark:text-white';
      titleDiv.textContent = tpl.title[this.lang];

      const descDiv = document.createElement('div');
      descDiv.className = 'text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed';
      descDiv.textContent = tpl.description[this.lang];

      btn.append(iconDiv, titleDiv, descDiv);
      btn.addEventListener('click', () => this.applyTemplate(tpl.id));
      this.templateGrid.appendChild(btn);
    }
  }

  private applyTemplate(templateId: string): void {
    const tpl = TEMPLATES.find((item) => item.id === templateId);
    if (!tpl) return;

    this.activeTemplateId = tpl.id;
    this.draft.projectName = tpl.projectName[this.lang];
    this.draft.projectRequirements = tpl.requirements[this.lang];
    this.draft.uiTone = tpl.recommendedTone;
    this.draft.techStack = {
      ...this.draft.techStack,
      ...tpl.recommendedStack,
    };

    this.syncControlsFromState();
    this.syncGasStackCompatibility();
    this.renderTemplates();
    this.scheduleDraftSave();
    showToast(`${t(this.lang, 'toast.templateLoaded')}: ${tpl.title[this.lang]}`, 'success');
  }

  private updateModeVisibility(): void {
    const mode = this.draft.mode;
    this.sectionTemplates.classList.toggle('hidden', mode !== 'manual');
    this.sectionStack.classList.toggle('hidden', mode !== 'manual');
    this.sectionGas.classList.toggle('hidden', mode !== 'gas');
    this.sectionSettings.classList.toggle('hidden', mode !== 'manual' && mode !== 'gas');
    this.uiToneGroup.classList.toggle('hidden', mode === 'gas');
    this.sectionChat.classList.toggle('hidden', mode !== 'chat');
    this.sectionWizard.classList.toggle('hidden', mode !== 'wizard');
    this.projectFieldsWrapper.classList.toggle('hidden', mode === 'chat');
  }

  private syncGasStackCompatibility(): void {
    const isGas = this.draft.techStack.platform === 'gas';
    this.stackGasNotice.classList.toggle('hidden', !isGas);
    this.stackCssWrap.classList.toggle('hidden', isGas);
    this.stackDeployWrap.classList.toggle('hidden', isGas);

    if (isGas) {
      populateSelect(
        this.techLanguageSelect,
        STACK_OPTIONS.language.filter((o) => o.gasCompatible),
        'javascript',
      );
      const safeDb =
        this.draft.techStack.database === 'googlesheets' || this.draft.techStack.database === 'none'
          ? this.draft.techStack.database
          : 'googlesheets';
      populateSelect(
        this.techDatabaseSelect,
        STACK_OPTIONS.database.filter((o) => o.gasCompatible),
        safeDb,
      );
      const safeAuth =
        this.draft.techStack.auth === 'google' || this.draft.techStack.auth === 'none'
          ? this.draft.techStack.auth
          : 'google';
      populateSelect(
        this.techAuthSelect,
        STACK_OPTIONS.auth.filter((o) => o.gasCompatible),
        safeAuth,
      );
      this.draft.techStack.language = 'javascript';
      this.draft.techStack.database = safeDb;
      this.draft.techStack.auth = safeAuth;
    } else {
      populateSelect(this.techLanguageSelect, STACK_OPTIONS.language, this.draft.techStack.language);
      populateSelect(this.techDatabaseSelect, STACK_OPTIONS.database, this.draft.techStack.database);
      populateSelect(this.techAuthSelect, STACK_OPTIONS.auth, this.draft.techStack.auth);
    }
  }

  private setGeneratedPrompt(prompt: string, recordInHistory = true): void {
    this.draft.generatedPrompt = prompt;
    this.scheduleDraftSave();
    this.renderOutput();

    if (recordInHistory && prompt.trim()) {
      this.history = pushHistory({
        projectName: this.draft.projectName.trim() || (this.lang === 'th' ? 'ไม่มีชื่อโปรเจกต์' : 'Untitled Project'),
        mode: this.draft.mode,
        aiPlatform: this.draft.aiPlatform,
        outputLang: resolveOutputLang(this.draft, this.lang),
        prompt,
      });
      this.renderHistory();
    }
  }

  private renderOutput(): void {
    const text = this.draft.generatedPrompt;
    const hasContent = Boolean(text.trim());

    this.outputEmpty.classList.toggle('hidden', hasContent);
    this.outputToolbar.classList.toggle('hidden', !hasContent);
    this.outputToolbar.classList.toggle('flex', hasContent);

    if (!hasContent) {
      this.outputRaw.classList.add('hidden');
      this.outputPreview.classList.add('hidden');
      return;
    }

    this.outputRaw.textContent = text;
    this.outputPreview.innerHTML = renderMarkdownSafe(text);

    const isRaw = this.outputView === 'raw';
    this.outputRaw.classList.toggle('hidden', !isRaw);
    this.outputPreview.classList.toggle('hidden', isRaw);

    this.viewRawBtn.setAttribute('aria-selected', String(isRaw));
    this.viewPreviewBtn.setAttribute('aria-selected', String(!isRaw));
    this.viewRawBtn.className = isRaw
      ? 'px-3 py-1 rounded-md text-xs font-semibold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs transition cursor-pointer'
      : 'px-3 py-1 rounded-md text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer';
    this.viewPreviewBtn.className = !isRaw
      ? 'px-3 py-1 rounded-md text-xs font-semibold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs transition cursor-pointer'
      : 'px-3 py-1 rounded-md text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer';

    this.renderOutputStats();
  }

  private renderOutputStats(): void {
    if (!this.draft.generatedPrompt.trim()) {
      this.outputStats.textContent = '';
      return;
    }
    const { chars, words, estTokens } = computePromptStats(this.draft.generatedPrompt);
    this.outputStats.textContent = `${chars.toLocaleString()} ${t(this.lang, 'output.statsChars')} · ${words.toLocaleString()} ${t(this.lang, 'output.statsWords')} · ~${estTokens.toLocaleString()} ${t(this.lang, 'output.statsTokens')}`;
  }

  private renderChat(): void {
    this.chatMessagesEl.innerHTML = '';

    const items: ChatMessage[] = [
      { role: 'model', text: t(this.lang, 'chat.greeting') },
      ...this.chatHistory,
    ];

    for (const msg of items) {
      const row = document.createElement('div');
      row.className = msg.role === 'user' ? 'flex justify-end' : 'flex justify-start';

      const bubble = document.createElement('div');
      bubble.className =
        msg.role === 'user'
          ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 text-white px-3.5 py-2.5 text-sm whitespace-pre-wrap'
          : 'max-w-[85%] rounded-2xl rounded-bl-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 px-3.5 py-2.5 text-sm whitespace-pre-wrap';
      bubble.textContent = msg.text;

      row.appendChild(bubble);
      this.chatMessagesEl.appendChild(row);
    }

    this.chatMessagesEl.scrollTop = this.chatMessagesEl.scrollHeight;
  }

  private renderWizardQuestions(): void {
    const hasQuestions = this.wizardQuestions.length > 0;
    this.wizardIntroEl.classList.toggle('hidden', hasQuestions);
    this.wizardQuestionsEl.classList.toggle('hidden', !hasQuestions);
    this.wizardActionsEl.classList.toggle('hidden', !hasQuestions);

    if (!hasQuestions) return;

    this.wizardQuestionsEl.innerHTML = '';
    this.wizardQuestions.forEach((q, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5';

      const label = document.createElement('label');
      label.htmlFor = `wizard-q-${idx}`;
      label.className = 'block text-sm font-semibold text-slate-900 dark:text-slate-100';
      label.textContent = `${idx + 1}. ${q.question}`;

      const input = document.createElement('input');
      input.id = `wizard-q-${idx}`;
      input.type = 'text';
      input.className = 'form-field';
      input.placeholder = q.placeholder;
      input.value = q.answer;
      input.addEventListener('input', () => {
        q.answer = input.value;
      });

      card.append(label, input);

      if (q.suggestions.length > 0) {
        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'flex flex-wrap gap-1.5';
        for (const suggestion of q.suggestions) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className =
            'px-2.5 py-1 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer';
          chip.textContent = suggestion;
          chip.addEventListener('click', () => {
            q.answer = suggestion;
            input.value = suggestion;
          });
          chipsWrap.appendChild(chip);
        }
        card.appendChild(chipsWrap);
      }

      this.wizardQuestionsEl.appendChild(card);
    });
  }

  private renderHistory(): void {
    this.historyListEl.innerHTML = '';
    this.historyClearBtn.classList.toggle('hidden', this.history.length === 0);

    if (this.history.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'text-xs text-slate-500 dark:text-slate-400';
      empty.textContent = t(this.lang, 'history.empty');
      this.historyListEl.appendChild(empty);
      return;
    }

    for (const item of this.history) {
      const row = document.createElement('div');
      row.className =
        'flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60';

      const info = document.createElement('div');
      info.className = 'min-w-0';

      const title = document.createElement('div');
      title.className = 'text-sm font-semibold text-slate-900 dark:text-slate-100 truncate';
      title.textContent = item.projectName;

      const meta = document.createElement('div');
      meta.className = 'text-xs text-slate-500 dark:text-slate-400 mt-0.5';
      const timeStr = new Date(item.createdAt).toLocaleString(this.lang === 'th' ? 'th-TH' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      meta.textContent = `${item.mode.toUpperCase()} · ${item.aiPlatform.toUpperCase()} · ${item.outputLang.toUpperCase()} · ${timeStr}`;

      info.append(title, meta);

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className =
        'px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition cursor-pointer shrink-0 self-start sm:self-auto';
      loadBtn.textContent = t(this.lang, 'history.restore');
      loadBtn.addEventListener('click', () => {
        this.setGeneratedPrompt(item.prompt, false);
        showToast(t(this.lang, 'toast.historyRestored'), 'info');
      });

      row.append(info, loadBtn);
      this.historyListEl.appendChild(row);
    }
  }

  private captureCurrentProviderInputs(): void {
    const providerId = this.aiSettings.activeProvider;
    const profile = this.aiSettings.profiles[providerId];
    profile.apiKey = this.apiKeyInput.value.trim();
    profile.model = this.aiModelSelect.value;
    profile.customModel = this.aiCustomModelInput.value.trim();
    if (providerId === 'custom') {
      profile.baseUrl = this.aiBaseUrlInput.value.trim();
    }
    saveAiSettings(this.aiSettings);
  }

  private requireAiConfig(): ResolvedAiConfig | null {
    this.captureCurrentProviderInputs();
    const config = resolveAiConfig(this.aiSettings);

    if (config.provider === 'custom' && !config.baseUrl) {
      showToast(t(this.lang, 'toast.urlEmpty'), 'warning');
      this.aiBaseUrlInput.focus();
      return null;
    }

    if (config.requiresApiKey && !config.apiKey) {
      showToast(`${t(this.lang, 'toast.needKey')} (${config.providerName})`, 'warning');
      this.apiKeyInput.focus();
      return null;
    }

    return config;
  }

  private bindEvents(): void {
    // Header controls
    this.langToggle.addEventListener('click', () => {
      this.lang = this.lang === 'th' ? 'en' : 'th';
      this.applyLang();
    });

    this.themeToggle.addEventListener('click', () => {
      this.theme = this.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme();
    });

    // Multi-provider API controls
    this.aiProviderSelect.addEventListener('change', () => {
      this.captureCurrentProviderInputs();
      this.aiSettings.activeProvider = this.aiProviderSelect.value as AiProviderId;
      saveAiSettings(this.aiSettings);
      this.syncProviderControls();
    });

    this.aiModelSelect.addEventListener('change', () => {
      const profile = this.aiSettings.profiles[this.aiSettings.activeProvider];
      profile.model = this.aiModelSelect.value;
      saveAiSettings(this.aiSettings);
      this.syncProviderControls();
    });

    this.aiBaseUrlInput.addEventListener('input', () => {
      this.aiSettings.profiles[this.aiSettings.activeProvider].baseUrl = this.aiBaseUrlInput.value.trim();
      saveAiSettings(this.aiSettings);
    });

    this.aiCustomModelInput.addEventListener('input', () => {
      this.aiSettings.profiles[this.aiSettings.activeProvider].customModel = this.aiCustomModelInput.value.trim();
      saveAiSettings(this.aiSettings);
    });

    this.apiKeyToggle.addEventListener('click', () => {
      const isPassword = this.apiKeyInput.type === 'password';
      this.apiKeyInput.type = isPassword ? 'text' : 'password';
      this.apiKeyToggle.setAttribute('aria-pressed', String(isPassword));
    });

    this.apiKeySave.addEventListener('click', () => {
      this.captureCurrentProviderInputs();
      const config = resolveAiConfig(this.aiSettings);
      if (config.requiresApiKey && !config.apiKey) {
        showToast(t(this.lang, 'toast.keyEmpty'), 'warning');
        this.apiKeyInput.focus();
        return;
      }
      if (config.provider === 'custom' && !config.baseUrl) {
        showToast(t(this.lang, 'toast.urlEmpty'), 'warning');
        this.aiBaseUrlInput.focus();
        return;
      }
      showToast(`${t(this.lang, 'toast.keySaved')} (${config.providerName})`, 'success');
    });

    this.apiKeyClear.addEventListener('click', () => {
      const profile = this.aiSettings.profiles[this.aiSettings.activeProvider];
      profile.apiKey = '';
      this.apiKeyInput.value = '';
      saveAiSettings(this.aiSettings);
      showToast(t(this.lang, 'toast.keyCleared'), 'info');
    });

    this.apiKeyValidate.addEventListener('click', async () => {
      const config = this.requireAiConfig();
      if (!config) return;

      this.apiKeyValidate.disabled = true;
      this.apiKeyValidateLabel.dataset.i18n = 'api.validating';
      this.apiKeyValidateLabel.textContent = t(this.lang, 'api.validating');

      const result = await validateAiConfig(config);

      this.apiKeyValidate.disabled = false;
      this.apiKeyValidateLabel.dataset.i18n = 'api.validate';
      this.apiKeyValidateLabel.textContent = t(this.lang, 'api.validate');

      if (result.ok) {
        showToast(`${t(this.lang, 'toast.keyValid')} (${config.providerName})`, 'success');
      } else if (result.error === 'CORS_OR_NETWORK') {
        showToast(t(this.lang, 'toast.corsHint'), 'error', 5500);
      } else {
        showToast(`${t(this.lang, 'toast.keyInvalid')}${result.error ? ` (${result.error})` : ''}`, 'error', 4800);
      }
    });

    // Mode selection
    document.querySelectorAll<HTMLButtonElement>('.mode-card').forEach((card) => {
      card.addEventListener('click', () => {
        const mode = card.dataset.mode as AppMode | undefined;
        if (!mode) return;
        this.draft.mode = mode;
        this.updatePressedGroup('.mode-card', 'mode', mode);
        this.updateModeVisibility();
        this.scheduleDraftSave();
      });
    });

    // Project fields
    this.aiPlatformSelect.addEventListener('change', () => {
      this.draft.aiPlatform = this.aiPlatformSelect.value as AiPlatform;
      this.scheduleDraftSave();
    });

    this.outputLangSelect.addEventListener('change', () => {
      this.draft.outputLang = this.outputLangSelect.value as OutputLang;
      this.scheduleDraftSave();
    });

    this.projectNameInput.addEventListener('input', () => {
      this.draft.projectName = this.projectNameInput.value;
      this.scheduleDraftSave();
    });

    this.projectReqInput.addEventListener('input', () => {
      this.draft.projectRequirements = this.projectReqInput.value;
      this.scheduleDraftSave();
    });

    this.resetFormBtn.addEventListener('click', () => {
      const currentMode = this.draft.mode;
      this.draft = {
        ...structuredClone(DEFAULT_DRAFT),
        mode: currentMode,
      };
      this.activeTemplateId = null;
      this.syncControlsFromState();
      this.syncGasStackCompatibility();
      this.renderTemplates();
      this.renderOutput();
      saveDraft(this.draft);
      showToast(t(this.lang, 'toast.formReset'), 'info');
    });

    // Stack selects
    this.techPlatformSelect.addEventListener('change', () => {
      this.draft.techStack.platform = this.techPlatformSelect.value;
      this.syncGasStackCompatibility();
      this.scheduleDraftSave();
    });
    this.techLanguageSelect.addEventListener('change', () => {
      this.draft.techStack.language = this.techLanguageSelect.value;
      this.scheduleDraftSave();
    });
    this.techDatabaseSelect.addEventListener('change', () => {
      this.draft.techStack.database = this.techDatabaseSelect.value;
      this.scheduleDraftSave();
    });
    this.techCssSelect.addEventListener('change', () => {
      this.draft.techStack.css = this.techCssSelect.value;
      this.scheduleDraftSave();
    });
    this.techAuthSelect.addEventListener('change', () => {
      this.draft.techStack.auth = this.techAuthSelect.value;
      this.scheduleDraftSave();
    });
    this.techDeploymentSelect.addEventListener('change', () => {
      this.draft.techStack.deployment = this.techDeploymentSelect.value;
      this.scheduleDraftSave();
    });

    // GAS controls
    this.gasServiceSelect.addEventListener('change', () => {
      this.draft.gas.service = this.gasServiceSelect.value;
      this.scheduleDraftSave();
    });
    this.gasTriggerSelect.addEventListener('change', () => {
      this.draft.gas.trigger = this.gasTriggerSelect.value;
      this.scheduleDraftSave();
    });
    this.gasSpreadsheetInput.addEventListener('input', () => {
      this.draft.gas.spreadsheetId = this.gasSpreadsheetInput.value;
      this.scheduleDraftSave();
    });

    // Difficulty & UI Tone
    document.querySelectorAll<HTMLButtonElement>('.difficulty-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const level = btn.dataset.level as DifficultyLevel | undefined;
        if (!level) return;
        this.draft.difficulty = level;
        this.updatePressedGroup('.difficulty-btn', 'level', level);
        this.scheduleDraftSave();
      });
    });

    document.querySelectorAll<HTMLButtonElement>('.tone-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tone = btn.dataset.tone as UiTone | undefined;
        if (!tone) return;
        this.draft.uiTone = tone;
        this.updatePressedGroup('.tone-chip', 'tone', tone);
        this.scheduleDraftSave();
      });
    });

    // Generate Prompt (instant, zero artificial delay, preserves data-i18n span!)
    this.generateBtn.addEventListener('click', () => {
      const prompt = buildPrompt(this.draft, this.lang);
      this.setGeneratedPrompt(prompt, true);
      showToast(t(this.lang, 'toast.promptGenerated'), 'success');
    });

    // Enhance with AI (any provider!)
    this.enhanceBtn.addEventListener('click', async () => {
      const config = this.requireAiConfig();
      if (!config) return;

      const basePrompt = this.draft.generatedPrompt.trim() || buildPrompt(this.draft, this.lang);
      this.enhanceBtn.disabled = true;
      this.enhanceBtnLabel.dataset.i18n = 'output.enhancing';
      this.enhanceBtnLabel.textContent = t(this.lang, 'output.enhancing');

      try {
        const enhanced = await enhancePromptWithAi({
          config,
          currentPrompt: basePrompt,
          aiPlatform: this.draft.aiPlatform,
          outputLang: resolveOutputLang(this.draft, this.lang),
        });
        this.setGeneratedPrompt(enhanced, true);
        showToast(`${t(this.lang, 'toast.promptEnhanced')} (${config.providerName})`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`${t(this.lang, 'toast.aiError')}${msg}`, 'error', 4800);
      } finally {
        this.enhanceBtn.disabled = false;
        this.enhanceBtnLabel.dataset.i18n = 'output.enhance';
        this.enhanceBtnLabel.textContent = t(this.lang, 'output.enhance');
      }
    });

    // Output View Toggle
    this.viewRawBtn.addEventListener('click', () => {
      this.outputView = 'raw';
      this.renderOutput();
    });
    this.viewPreviewBtn.addEventListener('click', () => {
      this.outputView = 'preview';
      this.renderOutput();
    });

    // Copy & Download
    this.copyBtn.addEventListener('click', async () => {
      const content = this.draft.generatedPrompt;
      if (!content.trim()) return;
      try {
        await navigator.clipboard.writeText(content);
        showToast(t(this.lang, 'toast.copied'), 'success');
      } catch {
        try {
          const ta = document.createElement('textarea');
          ta.value = content;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          showToast(t(this.lang, 'toast.copied'), 'success');
        } catch {
          showToast(t(this.lang, 'toast.copyFailed'), 'error');
        }
      }
    });

    this.downloadBtn.addEventListener('click', () => {
      const content = this.draft.generatedPrompt;
      if (!content.trim()) return;
      const filename = buildDownloadFilename(this.draft.projectName, this.draft.mode, this.draft.aiPlatform);
      downloadTextFile(content, filename);
      showToast(`${t(this.lang, 'toast.downloaded')} (${filename})`, 'success');
    });

    // AI Chat handlers
    const sendChat = async () => {
      const text = this.chatInput.value.trim();
      if (!text) return;
      const config = this.requireAiConfig();
      if (!config) return;

      this.chatHistory.push({ role: 'user', text });
      this.chatInput.value = '';
      this.renderChat();

      this.chatSendBtn.disabled = true;
      try {
        const reply = await sendChatTurn({
          config,
          history: this.chatHistory,
          uiLang: this.lang,
        });
        this.chatHistory.push({ role: 'model', text: reply });
        this.renderChat();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`${t(this.lang, 'toast.aiError')}${msg}`, 'error', 4800);
      } finally {
        this.chatSendBtn.disabled = false;
      }
    };

    this.chatSendBtn.addEventListener('click', sendChat);
    this.chatInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        void sendChat();
      }
    });

    this.chatClearBtn.addEventListener('click', () => {
      this.chatHistory = [];
      this.renderChat();
    });

    this.chatExtractBtn.addEventListener('click', async () => {
      if (this.chatHistory.length === 0) {
        showToast(t(this.lang, 'toast.needChat'), 'warning');
        return;
      }
      const config = this.requireAiConfig();
      if (!config) return;

      this.chatExtractBtn.disabled = true;
      try {
        const extracted = await extractPromptFromChat({
          config,
          history: this.chatHistory,
          aiPlatform: this.draft.aiPlatform,
          outputLang: resolveOutputLang(this.draft, this.lang),
        });
        this.setGeneratedPrompt(extracted, true);
        showToast(t(this.lang, 'toast.promptGenerated'), 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`${t(this.lang, 'toast.aiError')}${msg}`, 'error', 4800);
      } finally {
        this.chatExtractBtn.disabled = false;
      }
    });

    // AI Wizard handlers
    this.wizardStartBtn.addEventListener('click', async () => {
      if (!this.draft.projectName.trim() && !this.draft.projectRequirements.trim()) {
        showToast(t(this.lang, 'toast.needInput'), 'warning');
        this.projectNameInput.focus();
        return;
      }
      const config = this.requireAiConfig();
      if (!config) return;

      this.wizardStartBtn.disabled = true;
      this.wizardStartLabel.dataset.i18n = 'wizard.analyzing';
      this.wizardStartLabel.textContent = t(this.lang, 'wizard.analyzing');

      try {
        this.wizardQuestions = await generateWizardQuestions({
          config,
          projectName: this.draft.projectName,
          requirements: this.draft.projectRequirements,
          uiLang: this.lang,
        });
        this.renderWizardQuestions();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`${t(this.lang, 'toast.aiError')}${msg}`, 'error', 4800);
      } finally {
        this.wizardStartBtn.disabled = false;
        this.wizardStartLabel.dataset.i18n = 'wizard.start';
        this.wizardStartLabel.textContent = t(this.lang, 'wizard.start');
      }
    });

    this.wizardSynthesizeBtn.addEventListener('click', async () => {
      const config = this.requireAiConfig();
      if (!config) return;

      this.wizardSynthesizeBtn.disabled = true;
      try {
        const result = await synthesizeWizardPrompt({
          config,
          projectName: this.draft.projectName,
          requirements: this.draft.projectRequirements,
          questions: this.wizardQuestions,
          aiPlatform: this.draft.aiPlatform,
          outputLang: resolveOutputLang(this.draft, this.lang),
        });
        this.setGeneratedPrompt(result, true);
        showToast(t(this.lang, 'toast.promptGenerated'), 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`${t(this.lang, 'toast.aiError')}${msg}`, 'error', 4800);
      } finally {
        this.wizardSynthesizeBtn.disabled = false;
      }
    });

    this.wizardRestartBtn.addEventListener('click', () => {
      this.wizardQuestions = [];
      this.renderWizardQuestions();
    });

    // History clear
    this.historyClearBtn.addEventListener('click', () => {
      clearHistory();
      this.history = [];
      this.renderHistory();
      showToast(t(this.lang, 'toast.historyCleared'), 'info');
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new PromptCreatorApp();
  app.init();
});
