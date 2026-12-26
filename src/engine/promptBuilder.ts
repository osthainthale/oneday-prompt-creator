import {
  findOptionLabel,
  GAS_SERVICES,
  GAS_TRIGGERS,
  STACK_OPTIONS,
  UI_TONE_GUIDELINES,
} from '../data/catalog';
import type { DraftState, UiLang } from '../types';

export function resolveOutputLang(draft: DraftState, uiLang: UiLang): 'th' | 'en' {
  if (draft.outputLang === 'en' || draft.outputLang === 'th') {
    return draft.outputLang;
  }
  return uiLang;
}

function getDifficultyGuidance(level: DraftState['difficulty'], lang: 'th' | 'en'): string {
  const map = {
    beginner: {
      en: 'Beginner-Friendly: Explain architectural choices clearly, provide step-by-step setup commands, include inline code comments for non-obvious logic, and verify each milestone before moving on.',
      th: 'ระดับเริ่มต้น: อธิบายเหตุผลของโครงสร้างอย่างชัดเจน ให้คำสั่งติดตั้งทีละขั้น ใส่คอมเมนต์อธิบายโค้ดส่วนที่ซับซ้อน และระบุวิธีตรวจสอบผลลัพธ์ในแต่ละขั้นตอน',
    },
    balanced: {
      en: 'Balanced (Production-Ready): Provide complete, clean, idiomatic code with concise explanations for key decisions, edge-case handling, and clear folder structure.',
      th: 'ระดับสมดุล (พร้อมใช้งานจริง): เขียนโค้ดครบถ้วน สะอาด อ่านง่าย พร้อมคำอธิบายกระชับในจุดตัดสินใจสำคัญ การจัดการ Edge Cases และโครงสร้างโฟลเดอร์ที่ชัดเจน',
    },
    expert: {
      en: 'Expert / Senior Engineer: Be concise and direct. Skip basic boilerplate tutorials. Focus on clean abstractions, strict typing, security boundaries, performance budgets, and testable architecture.',
      th: 'ระดับผู้เชี่ยวชาญ: กระชับ ตรงประเด็น ไม่ต้องอธิบายพื้นฐาน เน้นสถาปัตยกรรมที่ดูแลรักษาง่าย Type-safety เข้มงวด ความปลอดภัย ประสิทธิภาพ และการทดสอบ',
    },
  };
  return map[level][lang];
}

function getFrameworkSpecificCursorRules(
  platform: string,
  language: string,
  database: string,
  auth: string,
  lang: 'th' | 'en',
): { structure: string; rules: string[] } {
  const isTs = language === 'typescript';
  const rules: string[] = [];

  if (isTs) {
    rules.push(
      lang === 'th'
        ? 'เปิดใช้ TypeScript strict mode ห้ามใช้ `any` โดยไม่จำเป็น และแยกชนิดข้อมูล (types/interfaces) ให้ชัดเจน'
        : 'Enforce TypeScript strict mode; avoid `any` and define explicit domain types/interfaces.',
    );
  } else {
    rules.push(
      lang === 'th'
        ? 'ใช้ Modern ES2022+ (const/let, async/await, optional chaining) และเขียน JSDoc ในฟังก์ชันหลัก'
        : 'Use modern ES2022+ syntax (`const`/`let`, `async`/`await`) and document core functions with JSDoc.',
    );
  }

  let structure = 'src/\n  components/\n  lib/\n  styles/';

  switch (platform) {
    case 'nextjs':
      structure = 'src/\n  app/\n  components/\n  lib/\n  types/';
      rules.push(
        lang === 'th'
          ? 'ใช้ Next.js App Router โดยเริ่มต้นเป็น Server Components และใส่ `"use client"` เฉพาะจุดที่ต้องโต้ตอบกับผู้ใช้'
          : 'Use Next.js App Router; default to Server Components and add `"use client"` only for interactive leaves.',
      );
      break;
    case 'react':
      structure = 'src/\n  components/\n  hooks/\n  pages/\n  lib/\n  types/';
      rules.push(
        lang === 'th'
          ? 'ใช้ Functional Components และ Custom Hooks แยก Business Logic ออกจาก UI Components'
          : 'Use functional components and custom hooks; keep business logic decoupled from presentational components.',
      );
      break;
    case 'vue':
      structure = 'src/\n  components/\n  composables/\n  views/\n  stores/\n  utils/';
      rules.push(
        lang === 'th'
          ? 'ใช้ Vue 3 Composition API (`<script setup>`) และแยก logic ที่ใช้ซ้ำเป็น composables'
          : 'Use Vue 3 Composition API (`<script setup>`) and extract reusable logic into composables.',
      );
      break;
    case 'nuxt':
      structure = 'pages/\ncomponents/\ncomposables/\nserver/api/\nutils/';
      rules.push(
        lang === 'th'
          ? 'ใช้ Nuxt auto-imports, `useFetch`/`useAsyncData` สำหรับการดึงข้อมูลฝั่ง SSR และวาง API ไว้ใน `server/api/`'
          : 'Leverage Nuxt conventions, `useFetch`/`useAsyncData` for SSR-safe data fetching, and Nitro routes in `server/api/`.',
      );
      break;
    case 'svelte':
      structure = 'src/\n  routes/\n  lib/components/\n  lib/server/';
      rules.push(
        lang === 'th'
          ? 'ใช้ SvelteKit load functions และ Form Actions แยกโค้ดฝั่งเซิร์ฟเวอร์ไว้ใน `$lib/server`'
          : 'Use SvelteKit load functions and form actions; keep server-only secrets and logic inside `$lib/server`.',
      );
      break;
    case 'html':
      structure = 'index.html\nsrc/\n  styles/\n  scripts/\nassets/';
      rules.push(
        lang === 'th'
          ? 'ใช้ Semantic HTML5, Vanilla ES Modules ที่เบาและไม่พึ่ง Framework หนัก พร้อมจัดการ DOM อย่างปลอดภัย (ไม่ใช้ innerHTML กับข้อมูลดิบ)'
          : 'Use semantic HTML5 and modular ES scripts without heavy runtime dependencies; never inject untrusted input via `innerHTML`.',
      );
      break;
    case 'gas':
      structure = 'appsscript.json\nCode.gs\nConfig.gs\nServices.gs\nTriggers.gs\nUI.html';
      rules.push(
        lang === 'th'
          ? 'ใช้ V8 Runtime, อ่าน/เขียน Spreadsheet แบบ Batch (`getValues`/`setValues`) แทนการวนลูปทีละเซลล์ และใช้ `LockService` เมื่อมีการเขียนพร้อมกัน'
          : 'Target V8 runtime, batch all Spreadsheet reads/writes (`getValues`/`setValues`), and guard concurrent writes with `LockService`.',
      );
      break;
  }

  if (database !== 'none') {
    const dbLabel = findOptionLabel(STACK_OPTIONS.database, database);
    const isSql = database === 'supabase' || database === 'turso' || database === 'planetscale';
    rules.push(
      lang === 'th'
        ? isSql
          ? `เชื่อมต่อ ${dbLabel} ผ่าน Parameterized Queries / ORM เสมอ ห้ามต่อ String SQL โดยตรง และออกแบบ Index ให้เหมาะกับ Query หลัก`
          : `ออกแบบโครงสร้างข้อมูลสำหรับ ${dbLabel} พร้อม Validation ฝั่งเซิร์ฟเวอร์และจัดการ Error/Retry ให้ชัดเจน`
        : isSql
          ? `Access ${dbLabel} strictly through parameterized queries or a type-safe ORM; define proper indexes and Row-Level Security / access policies.`
          : `Validate all payloads before writing to ${dbLabel} and define clear schema/collection boundaries and access rules.`,
    );
  }

  if (auth !== 'none') {
    const authLabel = findOptionLabel(STACK_OPTIONS.auth, auth);
    rules.push(
      lang === 'th'
        ? `ตรวจสอบสิทธิ์การเข้าถึงฝั่งเซิร์ฟเวอร์ทุก Endpoint ด้วย ${authLabel} ห้ามเชื่อข้อมูลจาก Client เพียงอย่างเดียว`
        : `Enforce server-side authorization on every protected route using ${authLabel}; never rely solely on client-side checks.`,
    );
  }

  rules.push(
    lang === 'th'
      ? 'รองรับ Accessibility (WCAG AA contrast, keyboard navigation, semantic labels) และ Responsive ทุกขนาดหน้าจอ'
      : 'Ensure WCAG AA accessibility (contrast, semantic `<label>`/`<button>`, keyboard navigation) and mobile-first responsiveness.',
  );

  return { structure, rules };
}

function buildStackLines(draft: DraftState, lang: 'th' | 'en'): string[] {
  const { techStack } = draft;
  const isGasStack = techStack.platform === 'gas';

  const platformLabel = findOptionLabel(STACK_OPTIONS.platform, techStack.platform);
  const languageLabel = findOptionLabel(STACK_OPTIONS.language, techStack.language);
  const dbLabel = findOptionLabel(STACK_OPTIONS.database, techStack.database);
  const cssLabel = findOptionLabel(STACK_OPTIONS.css, techStack.css);
  const authLabel = findOptionLabel(STACK_OPTIONS.auth, techStack.auth);
  const deployLabel = findOptionLabel(STACK_OPTIONS.deployment, techStack.deployment);

  if (lang === 'th') {
    const lines = [
      `- **แพลตฟอร์ม / เฟรมเวิร์ก**: ${platformLabel}`,
      `- **ภาษา**: ${languageLabel}`,
    ];
    if (techStack.database !== 'none') lines.push(`- **ฐานข้อมูล**: ${dbLabel}`);
    if (!isGasStack) lines.push(`- **CSS / UI**: ${cssLabel}`);
    if (techStack.auth !== 'none') lines.push(`- **การยืนยันตัวตน**: ${authLabel}`);
    if (!isGasStack && techStack.deployment !== 'none') lines.push(`- **การ Deploy**: ${deployLabel}`);
    return lines;
  }

  const lines = [
    `- **Platform / Framework**: ${platformLabel}`,
    `- **Language**: ${languageLabel}`,
  ];
  if (techStack.database !== 'none') lines.push(`- **Database**: ${dbLabel}`);
  if (!isGasStack) lines.push(`- **Styling / UI**: ${cssLabel}`);
  if (techStack.auth !== 'none') lines.push(`- **Authentication**: ${authLabel}`);
  if (!isGasStack && techStack.deployment !== 'none') lines.push(`- **Deployment**: ${deployLabel}`);
  return lines;
}

function buildGasPrompt(draft: DraftState, lang: 'th' | 'en'): string {
  const projectName =
    draft.projectName.trim() || (lang === 'th' ? 'ระบบอัตโนมัติ Google Apps Script' : 'Google Apps Script Automation');
  const requirements =
    draft.projectRequirements.trim() ||
    (lang === 'th'
      ? '- อ่านและประมวลผลข้อมูลอัตโนมัติตามเงื่อนไข พร้อมบันทึก Log การทำงานและแจ้งเตือนเมื่อเกิดข้อผิดพลาด'
      : '- Automate data processing with reliable logging, validation, and error notifications.');

  const serviceLabel = findOptionLabel(GAS_SERVICES, draft.gas.service);
  const triggerLabel = findOptionLabel(GAS_TRIGGERS, draft.gas.trigger);
  const spreadsheetId = draft.gas.spreadsheetId.trim();
  const difficultyText = getDifficultyGuidance(draft.difficulty, lang);

  if (lang === 'th') {
    return `# โปรเจกต์ Google Apps Script: ${projectName}

## ภาพรวมและความต้องการหลัก
${requirements}

## การเชื่อมต่อ Google Workspace
- **บริการหลัก**: ${serviceLabel}
- **ประเภท Trigger**: ${triggerLabel}${spreadsheetId ? `\n- **Spreadsheet ID**: \`${spreadsheetId}\`` : ''}
- **Runtime**: Google Apps Script V8 Runtime

## ระดับความละเอียดของคำสั่ง
${difficultyText}

## สถาปัตยกรรมไฟล์ที่แนะนำ
- \`appsscript.json\` — กำหนด OAuth Scopes แบบจำกัดสิทธิ์น้อยที่สุด (Least Privilege) และ Timezone (\`Asia/Bangkok\`)
- \`Config.gs\` — เก็บค่าคงที่ ชื่อชีต และอ่านค่าความลับผ่าน \`PropertiesService.getScriptProperties()\`
- \`Code.gs\` — ฟังก์ชันหลัก (Entry Points) และ Custom Menu (\`onOpen\`)
- \`Services.gs\` — แยกส่วนเชื่อมต่อ ${serviceLabel} และการประมวลผลข้อมูล
- \`Triggers.gs\` — ฟังก์ชันสร้าง/ลบ Installable Triggers อย่างปลอดภัยไม่ให้สร้างซ้ำ
- \`Utilities.gs\` — Helper สำหรับ Logging, Retry Backoff, และการจัดรูปแบบวันที่/ข้อมูล

## ข้อกำหนดด้านประสิทธิภาพและความปลอดภัย (Best Practices)
1. **Batch Operations เสมอ**: ใช้ \`getValues()\` / \`setValues()\` ครั้งเดียวต่อช่วงข้อมูล ห้ามเรียก \`getValue()\` / \`setValue()\` ในลูป
2. **ป้องกันการทำงานชนกัน**: ใช้ \`LockService.getScriptLock()\` ก่อนเขียนข้อมูลสำคัญ
3. **จัดการ Quota & Execution Limit**: หลีกเลี่ยงการทำงานเกิน 6 นาที (รองรับการทำ Chunk / Checkpoint หากข้อมูลเยอะ)
4. **ไม่ฝัง Secret ในโค้ด**: เก็บ API Key, Webhook URL หรือ Token ใน \`PropertiesService\` เท่านั้น
5. **Error Handling & Audit Log**: ครอบฟังก์ชันหลักด้วย \`try/catch\` บันทึก error ลงชีต \`Logs\` หรือ \`console.error\` พร้อมข้อความที่ตรวจสอบย้อนหลังได้

## สิ่งที่ต้องการให้ส่งมอบ
1. โครงสร้างไฟล์ครบทุกไฟล์พร้อมโค้ดเต็มที่คัดลอกไปวางใน Apps Script Editor ได้ทันที
2. ไฟล์ \`appsscript.json\` พร้อม OAuth Scopes ที่จำเป็นจริงเท่านั้น
3. ขั้นตอนการตั้งค่า \`Script Properties\`, การติดตั้ง Trigger (\`${triggerLabel}\`) และวิธีทดสอบการทำงาน`;
  }

  return `# Google Apps Script Project: ${projectName}

## Project Overview & Requirements
${requirements}

## Google Workspace Integration
- **Primary Service**: ${serviceLabel}
- **Trigger Type**: ${triggerLabel}${spreadsheetId ? `\n- **Spreadsheet ID**: \`${spreadsheetId}\`` : ''}
- **Runtime**: Google Apps Script V8

## Instruction Level
${difficultyText}

## Recommended File Structure
- \`appsscript.json\` — Explicit minimal OAuth scopes (least privilege) and timezone configuration
- \`Config.gs\` — Constants, sheet names, and secret retrieval via \`PropertiesService.getScriptProperties()\`
- \`Code.gs\` — Main entry points and menu/UI setup
- \`Services.gs\` — Dedicated ${serviceLabel} integration and domain logic
- \`Triggers.gs\` — Idempotent installable trigger setup/teardown helpers
- \`Utilities.gs\` — Structured logging, retry/backoff helpers, and input validation

## Performance & Reliability Standards
1. **Batch All API Calls**: Use \`getValues()\` / \`setValues()\` instead of cell-by-cell loops to avoid quota exhaustion.
2. **Concurrency Safety**: Guard critical mutations with \`LockService.getScriptLock()\`.
3. **Execution Time Limit**: Design for the 6-minute execution cap (batching/checkpointing for large datasets).
4. **Secret Management**: Store tokens, webhook URLs, and keys in \`PropertiesService\`, never hardcoded.
5. **Structured Error Handling**: Wrap entry points in \`try/catch\`, log actionable context to a \`Logs\` sheet / \`console.error\`, and fail gracefully.

## Deliverables
1. Complete, production-ready code for every file listed above.
2. Exact \`appsscript.json\` manifest with minimal required OAuth scopes.
3. Step-by-step setup instructions for Script Properties, configuring the \`${triggerLabel}\` trigger, and verifying the script.`;
}

export function buildPrompt(draft: DraftState, uiLang: UiLang): string {
  const lang = resolveOutputLang(draft, uiLang);

  // If GAS mode OR GAS platform selected in Manual Mode, produce authentic GAS prompt
  if (draft.mode === 'gas' || draft.techStack.platform === 'gas') {
    return buildGasPrompt(draft, lang);
  }

  const projectName =
    draft.projectName.trim() || (lang === 'th' ? 'เว็บแอปพลิเคชันใหม่' : 'Untitled Web Application');
  const requirements =
    draft.projectRequirements.trim() ||
    (lang === 'th'
      ? '- สร้างเว็บแอปพลิเคชันที่สะอาด รวดเร็ว ใช้งานง่าย รองรับมือถือ และพร้อมขยายต่อในอนาคต'
      : '- Build a clean, fast, responsive web application ready for production.');

  const stackLines = buildStackLines(draft, lang).join('\n');
  const difficultyText = getDifficultyGuidance(draft.difficulty, lang);
  const toneText = UI_TONE_GUIDELINES[draft.uiTone][lang];
  const hasDb = draft.techStack.database !== 'none';
  const hasAuth = draft.techStack.auth !== 'none';
  const hasDeploy = draft.techStack.deployment !== 'none';
  const dbLabel = findOptionLabel(STACK_OPTIONS.database, draft.techStack.database);
  const authLabel = findOptionLabel(STACK_OPTIONS.auth, draft.techStack.auth);
  const deployLabel = findOptionLabel(STACK_OPTIONS.deployment, draft.techStack.deployment);

  if (draft.aiPlatform === 'cursor') {
    const cursorMeta = getFrameworkSpecificCursorRules(
      draft.techStack.platform,
      draft.techStack.language,
      draft.techStack.database,
      draft.techStack.auth,
      lang,
    );

    if (lang === 'th') {
      return `# .cursorrules — ${projectName}

## บริบทโปรเจกต์
${requirements}

## Technology Stack
${stackLines}

## ระดับการทำงาน
${difficultyText}

## แนวทางการออกแบบ UI/UX
${toneText}

## โครงสร้างโปรเจกต์มาตรฐาน
\`\`\`text
${cursorMeta.structure}
\`\`\`

## กฎการเขียนโค้ดและสถาปัตยกรรม (Rules)
${cursorMeta.rules.map((r, i) => `${i + 1}. ${r}`).join('\n')}

## แนวทางการตรวจสอบก่อนจบงาน
- ตรวจสอบ Type Check และ Build ให้ผ่านโดยไม่มี Error หรือ Warning สำคัญ
- ทดสอบกรณีขอบ (Empty State, Loading State, Error State) และหน้าจอมือถือ
- ห้ามเพิ่ม Dependency ที่ไม่จำเป็นหรือเขียนโค้ดซ้ำซ้อน`;
    }

    return `# .cursorrules — ${projectName}

## Project Context
${requirements}

## Technology Stack
${stackLines}

## Instruction Level
${difficultyText}

## Design System Direction
${toneText}

## Canonical Directory Structure
\`\`\`text
${cursorMeta.structure}
\`\`\`

## Engineering Rules
${cursorMeta.rules.map((r, i) => `${i + 1}. ${r}`).join('\n')}

## Definition of Done
- Type-check and production build pass with zero errors.
- Handle empty, loading, and error states cleanly across desktop and mobile viewports.
- Avoid unnecessary dependencies, dead code, or hardcoded secrets.`;
  }

  if (draft.aiPlatform === 'chatgpt') {
    const stepsEn = [
      'Propose a clean folder structure and architecture plan before writing code.',
      ...(hasDb ? [`Design the ${dbLabel} schema/data model and validation layer.`] : []),
      ...(hasAuth ? [`Implement secure authentication and authorization using ${authLabel}.`] : []),
      'Build reusable UI components matching the design direction with responsive layouts and accessibility.',
      'Implement all core features with proper loading, empty, and error handling.',
      ...(hasDeploy ? [`Provide concise environment setup and ${deployLabel} deployment instructions.`] : ['Provide clear local run and build verification steps.']),
    ];
    const stepsTh = [
      'วางโครงสร้างโฟลเดอร์และแผนสถาปัตยกรรมก่อนเริ่มเขียนโค้ด',
      ...(hasDb ? [`ออกแบบโครงสร้างฐานข้อมูล ${dbLabel} และชั้นตรวจสอบข้อมูล (Validation)`] : []),
      ...(hasAuth ? [`สร้างระบบยืนยันตัวตนและสิทธิ์การเข้าถึงด้วย ${authLabel}`] : []),
      'สร้าง UI Components ที่นำกลับมาใช้ซ้ำได้ สวยงามตามโทนที่กำหนด รองรับมือถือและ Accessibility',
      'พัฒนาฟีเจอร์หลักครบทุกข้อ พร้อมจัดการสถานะ Loading, Empty และ Error อย่างเหมาะสม',
      ...(hasDeploy ? [`สรุปการตั้งค่า Environment และขั้นตอนการ Deploy ขึ้น ${deployLabel}`] : ['สรุปขั้นตอนการรันและตรวจสอบ Build ในเครื่อง']),
    ];

    if (lang === 'th') {
      return `ช่วยออกแบบและพัฒนาเว็บแอปพลิเคชัน **${projectName}** ให้พร้อมใช้งานจริงตามรายละเอียดด้านล่างนี้:

## เป้าหมายและฟีเจอร์หลัก
${requirements}

## Technology Stack
${stackLines}

## ระดับคำอธิบายและโค้ด
${difficultyText}

## สไตล์การออกแบบ UI
${toneText}

## ขั้นตอนที่ต้องการให้ดำเนินการ
${stepsTh.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## ข้อควรระวัง
- เขียนโค้ดให้สมบูรณ์ ใช้ได้จริง ไม่ละเว้นส่วนสำคัญด้วยคอมเมนต์ "// TODO"
- ใส่ใจประสิทธิภาพ (ลด Bundle Size, ไม่โหลด Asset ที่ไม่จำเป็น) และความปลอดภัยของข้อมูล`;
    }

    return `Act as a senior full-stack engineer and help me build **${projectName}** to production quality.

## What I Want to Build
${requirements}

## Technology Stack
${stackLines}

## Instruction Level
${difficultyText}

## Design Style
${toneText}

## Step-by-Step Plan
${stepsEn.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Quality Bar
- Provide complete, runnable code—avoid placeholder \`// TODO\` stubs for core features.
- Optimize for fast load performance, clean separation of concerns, and secure defaults.`;
  }

  if (draft.aiPlatform === 'gemini') {
    const phasesEn = [
      'Phase 1 — Foundation: Project config, dependencies, styling setup, and folder architecture.',
      ...(hasDb || hasAuth
        ? [
            `Phase 2 — Core Infrastructure: ${[
              hasDb ? `${dbLabel} data layer` : '',
              hasAuth ? `${authLabel} auth middleware` : '',
            ]
              .filter(Boolean)
              .join(' + ')}.`,
          ]
        : ['Phase 2 — Core State & Utilities: State persistence, validation helpers, and shared modules.']),
      'Phase 3 — UI System: Layout shell, responsive navigation, accessible controls, and theme tokens.',
      'Phase 4 — Core Features: End-to-end implementation of all requirements listed above.',
      `Phase 5 — Verification & Performance: Edge-case checks, accessibility audit, and ${hasDeploy ? `${deployLabel} deployment config` : 'production build verification'}.`,
    ];
    const phasesTh = [
      'ระยะที่ 1 — โครงสร้างพื้นฐาน: ตั้งค่าโปรเจกต์ Dependencies สไตล์ และโครงสร้างโฟลเดอร์',
      ...(hasDb || hasAuth
        ? [
            `ระยะที่ 2 — โครงสร้างหลัก: ${[
              hasDb ? `ชั้นข้อมูล ${dbLabel}` : '',
              hasAuth ? `ระบบสิทธิ์ ${authLabel}` : '',
            ]
              .filter(Boolean)
              .join(' และ ')}`,
          ]
        : ['ระยะที่ 2 — State & Utilities: การจัดการสถานะ Validation และโมดูลช่วยทำงาน']),
      'ระยะที่ 3 — ระบบ UI: โครงหน้าหลัก การนำทางแบบ Responsive การเข้าถึง (A11y) และธีม',
      'ระยะที่ 4 — ฟีเจอร์หลัก: พัฒนาฟีเจอร์ตามความต้องการครบทุกส่วนพร้อมเชื่อมต่อข้อมูล',
      `ระยะที่ 5 — ตรวจสอบและปรับแต่งประสิทธิภาพ: ทดสอบ Edge Cases, ตรวจ Accessibility และ${hasDeploy ? `ตั้งค่า Deploy บน ${deployLabel}` : 'ตรวจ Production Build'}`,
    ];

    if (lang === 'th') {
      return `# คำสั่งพัฒนาโปรเจกต์: ${projectName}

## เป้าหมายและความต้องการ
${requirements}

## Technology Stack
${stackLines}

## ระดับความละเอียด
${difficultyText}

## ทิศทางงานออกแบบ UI
${toneText}

## แผนการส่งมอบเป็นลำดับขั้น (Structured Phases)
${phasesTh.map((p) => `- ${p}`).join('\n')}

## เกณฑ์คุณภาพ
- โค้ดเป็นโมดูล แยกความรับผิดชอบชัดเจน และมี Type-safety
- ใส่ใจ Core Web Vitals (FCP/LCP/CLS) และ Accessibility (WCAG AA)`;
    }

    return `# Build Request: ${projectName}

## Goal & Requirements
${requirements}

## Technology Stack
${stackLines}

## Instruction Level
${difficultyText}

## UI Direction
${toneText}

## Structured Delivery Phases
${phasesEn.map((p) => `- ${p}`).join('\n')}

## Quality Criteria
- Modular architecture with strict separation of concerns.
- Fast Core Web Vitals (minimal JS/CSS overhead) and WCAG AA accessibility.`;
  }

  // Default: Claude (Anthropic) — structured, XML-friendly clarity without unnecessary noise
  const deliverablesEn = [
    'Clean project directory tree and configuration files',
    ...(hasDb ? [`${dbLabel} schema / migration scripts and typed data access layer`] : []),
    ...(hasAuth ? [`${authLabel} integration with route protection and session handling`] : []),
    'Modular UI components and feature implementations covering all requirements',
    ...(hasDb || hasAuth ? ['`.env.example` documenting all required environment variables'] : []),
    ...(hasDeploy ? [`${deployLabel} production deployment configuration and verification checklist`] : ['Local development and production build verification commands']),
  ];
  const deliverablesTh = [
    'แผนผังโครงสร้างโฟลเดอร์และไฟล์ตั้งค่าหลักของโปรเจกต์',
    ...(hasDb ? [`สคีมาฐานข้อมูล / Migration สำหรับ ${dbLabel} และชั้นเรียกข้อมูล`] : []),
    ...(hasAuth ? [`ระบบยืนยันตัวตนด้วย ${authLabel} พร้อมการป้องกันเส้นทางที่ต้องล็อกอิน`] : []),
    'UI Components และโค้ดฟีเจอร์หลักครบถ้วนทุกข้อตามความต้องการ',
    ...(hasDb || hasAuth ? ['ไฟล์ `.env.example` ระบุตัวแปรสภาพแวดล้อมที่จำเป็นทั้งหมด'] : []),
    ...(hasDeploy ? [`ไฟล์ตั้งค่าและขั้นตอนการ Deploy ขึ้น ${deployLabel}`] : ['คำสั่งรันและตรวจสอบ Production Build ในเครื่อง']),
  ];

  if (lang === 'th') {
    return `# โปรเจกต์: ${projectName}

## ภาพรวมและความต้องการหลัก
${requirements}

## Technology Stack
${stackLines}

## ระดับความละเอียดของคำสั่ง
${difficultyText}

## แนวทางการออกแบบ UI/UX
${toneText}

## ข้อกำหนดด้านวิศวกรรมและคุณภาพ
- **สถาปัตยกรรม**: แยกส่วน UI, Logic และการจัดการข้อมูลให้ชัดเจน แก้ไขต่อยอดได้ง่าย
- **ความปลอดภัย**: ตรวจสอบความถูกต้องของอินพุต ป้องกัน XSS และไม่เปิดเผยข้อมูลลับฝั่ง Client
- **ประสิทธิภาพ**: โหลดเร็ว ไม่ใช้ไลบรารีเกินความจำเป็น และจัดการสถานะ Loading/Empty/Error ให้ครบ
- **การเข้าถึง (Accessibility)**: ใช้ Semantic HTML, เชื่อม \`<label>\` กับฟอร์มครบ, รองรับคีย์บอร์ด และคอนทราสต์อ่านง่ายทั้ง Light/Dark Mode

## สิ่งที่ต้องการให้ส่งมอบ
${deliverablesTh.map((d, i) => `${i + 1}. ${d}`).join('\n')}`;
  }

  return `# Project: ${projectName}

## Project Overview & Requirements
${requirements}

## Technology Stack
${stackLines}

## Instruction Level
${difficultyText}

## UI/UX Design Guidelines
${toneText}

## Engineering & Quality Requirements
- **Architecture**: Clean modular boundaries between UI, domain logic, and state/data access.
- **Security**: Validate all inputs, prevent XSS/injection, and keep sensitive secrets off the client.
- **Performance**: Minimal bundle footprint, no render-blocking bloat, graceful loading/empty/error states.
- **Accessibility**: Semantic HTML, properly associated \`<label>\` controls, keyboard navigation, and WCAG AA contrast in both Light and Dark themes.

## Deliverables
${deliverablesEn.map((d, i) => `${i + 1}. ${d}`).join('\n')}`;
}
