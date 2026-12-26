# ONEDAY Prompt Creator v2

High-performance, accessible, bilingual (`TH` / `EN`) AI Prompt Creator built with **Vite + TypeScript + Precompiled Tailwind CSS v4**, supporting **any AI API provider** and ready for **Cloudflare Pages**.

## Supported AI API Providers (Bring Your Own Key)
- **Google Gemini** (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.5-flash-lite`, `gemini-flash-latest`)
- **OpenAI** (`gpt-4o-mini`, `gpt-4o`, `gpt-4.1`, `gpt-4.1-mini`, `o3-mini`)
- **Anthropic Claude** (`claude-sonnet-4-20250514`, `claude-3-7-sonnet-latest`, `claude-3-5-haiku-latest`)
- **OpenRouter** (200+ models from one API key, including free-tier models)
- **DeepSeek** (`deepseek-chat`, `deepseek-reasoner`)
- **Groq** (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `qwen-qwq-32b`)
- **xAI Grok** (`grok-3-mini`, `grok-3`, `grok-2-latest`)
- **Custom OpenAI-Compatible** (Ollama, LM Studio, Typhoon, vLLM, LiteLLM, Together, Fireworks, etc. — custom Base URL + any Custom Model ID)

API keys are stored separately per provider in `localStorage` only and sent directly to the selected provider endpoint via HTTP headers.

## Key Optimizations Over v1
- **Static Precompiled CSS**: Replaces Tailwind Play CDN runtime compilation with minified, purged static CSS (`@tailwindcss/vite`).
- **Non-Blocking Typography**: Preloads `Inter`, `IBM Plex Sans Thai`, and `JetBrains Mono`.
- **Fixed Bugs & UX**:
  - Bulletproof `#download-btn` file export (`Blob` + DOM-attached `<a download>`) with smart filenames (`cursorrules-*.mdc`, `gas-prompt-*.md`, etc.).
  - Preserves `data-i18n` spans on `#generate-btn` and async buttons so `TH`/`EN` switching never leaves stale labels.
  - Bottom-right viewport-clamped Toast notifications with high-contrast variants (never overlaps sticky header).
  - Full WCAG AA contrast on selected Difficulty cards in both Light and Dark themes, plus semantic `<button>` and `<label for>` accessibility.
  - Draft autosave + Prompt History (last 10 prompts) + Reset Form + Raw Markdown / Safe Preview toggle + live char/word/token stats.
- **Smarter Prompt Engine**:
  - Context-aware `.cursorrules` (no hardcoded Next.js/SQL rules for non-matching stacks).
  - Clean Google Apps Script mode (hides irrelevant web stack UI and prints human-readable labels).
  - Conditional DB / Auth / Deployment sections and independent Prompt Output Language (`Auto`, `English`, `Thai`).
- **Cloudflare Pages Ready**: Includes `public/_headers` for immutable asset caching (`max-age=31536000, immutable`) and security headers.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```

## Deploy on Cloudflare Pages (Git Integration)
1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Import an existing Git repository**.
2. Select `osthainthale/oneday-prompt-creator`.
3. Configure build settings:
   - **Framework preset**: `Vite` (or `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**.
