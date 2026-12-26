import type { AiPlatform, AiProviderId, AiProviderPreset, SelectOption, TemplatePreset, UiTone } from '../types';

export const CUSTOM_MODEL_SENTINEL = '__custom__';

export const AI_PLATFORMS: Array<{ value: AiPlatform; label: string; fileExt: string; filePrefix: string }> = [
  { value: 'claude', label: 'Claude (Anthropic)', fileExt: 'md', filePrefix: 'claude-prompt' },
  { value: 'chatgpt', label: 'ChatGPT (OpenAI)', fileExt: 'md', filePrefix: 'chatgpt-prompt' },
  { value: 'gemini', label: 'Gemini (Google)', fileExt: 'md', filePrefix: 'gemini-prompt' },
  { value: 'cursor', label: 'Cursor IDE (.cursorrules)', fileExt: 'mdc', filePrefix: 'cursorrules' },
];

export const AI_PROVIDERS: AiProviderPreset[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    protocol: 'gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresApiKey: true,
    keyPlaceholder: 'AIzaSy...',
    models: [
      { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended)' },
      { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Deep Reasoning)' },
      { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Ultra Fast)' },
      { value: 'gemini-flash-latest', label: 'Gemini Flash Latest' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI (ChatGPT)',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresApiKey: true,
    keyPlaceholder: 'sk-...',
    models: [
      { value: 'gpt-4o-mini', label: 'GPT-4o mini (Fast & Cost-Effective)' },
      { value: 'gpt-4o', label: 'GPT-4o' },
      { value: 'gpt-4.1', label: 'GPT-4.1' },
      { value: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
      { value: 'o3-mini', label: 'o3-mini (Reasoning)' },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    protocol: 'anthropic',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    requiresApiKey: true,
    keyPlaceholder: 'sk-ant-...',
    models: [
      { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4 (Recommended)' },
      { value: 'claude-3-7-sonnet-latest', label: 'Claude 3.7 Sonnet' },
      { value: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku (Fast)' },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (All Models)',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresApiKey: true,
    keyPlaceholder: 'sk-or-v1-...',
    models: [
      { value: 'google/gemini-2.5-flash', label: 'Google: Gemini 2.5 Flash' },
      { value: 'anthropic/claude-sonnet-4', label: 'Anthropic: Claude Sonnet 4' },
      { value: 'openai/gpt-4.1-mini', label: 'OpenAI: GPT-4.1 mini' },
      { value: 'deepseek/deepseek-chat-v3-0324', label: 'DeepSeek V3' },
      { value: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B (Free Tier)' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    requiresApiKey: true,
    keyPlaceholder: 'sk-...',
    models: [
      { value: 'deepseek-chat', label: 'DeepSeek Chat (V3)' },
      { value: 'deepseek-reasoner', label: 'DeepSeek Reasoner (R1)' },
    ],
  },
  {
    id: 'groq',
    name: 'Groq (Ultra Fast)',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    requiresApiKey: true,
    keyPlaceholder: 'gsk_...',
    models: [
      { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile' },
      { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
      { value: 'qwen-qwq-32b', label: 'Qwen QwQ 32B' },
    ],
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.x.ai/v1',
    requiresApiKey: true,
    keyPlaceholder: 'xai-...',
    models: [
      { value: 'grok-3-mini', label: 'Grok 3 Mini' },
      { value: 'grok-3', label: 'Grok 3' },
      { value: 'grok-2-latest', label: 'Grok 2 Latest' },
    ],
  },
  {
    id: 'custom',
    name: 'Custom / OpenAI-Compatible (Ollama, Typhoon, LM Studio, vLLM...)',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'http://localhost:11434/v1',
    requiresApiKey: false,
    keyPlaceholder: 'API Key (optional for local servers)...',
    models: [
      { value: 'llama3.2', label: 'Ollama: llama3.2' },
      { value: 'qwen2.5-coder:7b', label: 'Ollama: qwen2.5-coder:7b' },
      { value: 'typhoon-v2.1-12b-instruct', label: 'Typhoon v2.1 12B Instruct' },
    ],
  },
];

export function getProviderPreset(id: AiProviderId): AiProviderPreset {
  return AI_PROVIDERS.find((p) => p.id === id) ?? AI_PROVIDERS[0];
}

export const STACK_OPTIONS: Record<
  'platform' | 'language' | 'database' | 'css' | 'auth' | 'deployment',
  SelectOption[]
> = {
  platform: [
    { value: 'nextjs', label: 'Next.js' },
    { value: 'react', label: 'React' },
    { value: 'vue', label: 'Vue.js' },
    { value: 'nuxt', label: 'Nuxt.js' },
    { value: 'svelte', label: 'SvelteKit' },
    { value: 'html', label: 'Static HTML/CSS/JS' },
    { value: 'gas', label: 'Google Apps Script', gasCompatible: true },
  ],
  language: [
    { value: 'typescript', label: 'TypeScript' },
    { value: 'javascript', label: 'JavaScript', gasCompatible: true },
  ],
  database: [
    { value: 'supabase', label: 'Supabase (PostgreSQL)' },
    { value: 'mongodb', label: 'MongoDB' },
    { value: 'firebase', label: 'Firebase Firestore' },
    { value: 'googlesheets', label: 'Google Sheets', gasCompatible: true },
    { value: 'turso', label: 'Turso (SQLite)' },
    { value: 'planetscale', label: 'PlanetScale (MySQL)' },
    { value: 'none', label: 'None', gasCompatible: true },
  ],
  css: [
    { value: 'tailwind', label: 'Tailwind CSS' },
    { value: 'shadcn', label: 'shadcn/ui' },
    { value: 'daisyui', label: 'DaisyUI (Tailwind)' },
    { value: 'bootstrap', label: 'Bootstrap 5' },
    { value: 'chakra', label: 'Chakra UI' },
    { value: 'mui', label: 'Material UI' },
    { value: 'vanilla', label: 'Vanilla CSS', gasCompatible: true },
  ],
  auth: [
    { value: 'email', label: 'Email / Password' },
    { value: 'supabase_auth', label: 'Supabase Auth' },
    { value: 'nextauth', label: 'NextAuth.js' },
    { value: 'clerk', label: 'Clerk' },
    { value: 'firebase_auth', label: 'Firebase Auth' },
    { value: 'google', label: 'Google OAuth', gasCompatible: true },
    { value: 'github', label: 'GitHub OAuth' },
    { value: 'magic_link', label: 'Magic Link' },
    { value: 'none', label: 'None', gasCompatible: true },
  ],
  deployment: [
    { value: 'vercel', label: 'Vercel' },
    { value: 'netlify', label: 'Netlify' },
    { value: 'cloudflare', label: 'Cloudflare Pages' },
    { value: 'railway', label: 'Railway' },
    { value: 'firebase_hosting', label: 'Firebase Hosting' },
    { value: 'github_pages', label: 'GitHub Pages' },
    { value: 'none', label: 'None / Self-hosted', gasCompatible: true },
  ],
};

export const GAS_SERVICES: SelectOption[] = [
  { value: 'sheets', label: 'Google Sheets' },
  { value: 'docs', label: 'Google Docs' },
  { value: 'forms', label: 'Google Forms' },
  { value: 'slides', label: 'Google Slides' },
  { value: 'drive', label: 'Google Drive' },
  { value: 'gmail', label: 'Gmail' },
  { value: 'calendar', label: 'Google Calendar' },
];

export const GAS_TRIGGERS: SelectOption[] = [
  { value: 'manual', label: 'Manual (Custom Menu)' },
  { value: 'time', label: 'Time-driven (Scheduled)' },
  { value: 'edit', label: 'onEdit (Simple / Installable)' },
  { value: 'form', label: 'onFormSubmit' },
  { value: 'open', label: 'onOpen' },
];

export const UI_TONE_GUIDELINES: Record<UiTone, { en: string; th: string }> = {
  modern: {
    en: 'Modern & Clean: Generous whitespace, crisp typography, subtle elevation, balanced neutral palette with a focused primary accent, smooth micro-interactions (Linear / Vercel aesthetic).',
    th: 'โมเดิร์น & สะอาดตา: พื้นที่ว่างโปร่งตา ฟอนต์คมชัด เงาบางเบา โทนสีกลางสมดุลตัดกับสีหลักชัดเจน และแอนิเมชันลื่นไหล (แนว Linear / Vercel)',
  },
  playful: {
    en: 'Playful & Colorful: Vibrant harmonious accents, friendly rounded corners, expressive illustrations/icons, upbeat feedback states, and engaging micro-animations (Duolingo / Notion aesthetic).',
    th: 'สนุกสนาน & สีสัน: สีสันสดใสลงตัว มุมโค้งมนเป็นมิตร ไอคอนสื่ออารมณ์ชัดเจน สถานะตอบสนองสนุกตา และแอนิเมชันมีชีวิตชีวา (แนว Duolingo / Notion)',
  },
  corporate: {
    en: 'Corporate & Professional: High information density with clear hierarchy, trustworthy muted navy/slate palette, consistent borders, WCAG AA contrast, and predictable enterprise patterns.',
    th: 'องค์กร & มืออาชีพ: จัดลำดับข้อมูลชัดเจน น่าเชื่อถือ โทนสีกรมท่า/เทาเข้ม ขอบการ์ดเป็นระเบียบ คอนทราสต์ผ่านเกณฑ์ WCAG AA และโครงสร้างมาตรฐานระดับองค์กร',
  },
  minimal: {
    en: 'Minimal & Elegant: Ultra-restrained color usage, refined editorial typography, hairline dividers, quiet transitions, and zero visual clutter (Apple / Dieter Rams inspired).',
    th: 'มินิมอล & หรูหรา: ใช้สีน้อยแต่นิ่งหรู ตัวอักษรประณีต เส้นคั่นบางเฉียบ การเปลี่ยนสถานะนุ่มนวล และตัดสิ่งรบกวนสายตาทั้งหมดออก',
  },
  bold: {
    en: 'Bold & Creative: High-contrast typography, expressive color blocking, confident CTAs, dynamic grid compositions, and memorable interactive polish (Stripe / Webflow aesthetic).',
    th: 'โดดเด่น & สร้างสรรค์: ตัวอักษรขนาดใหญ่คอนทราสต์ชัด การจัดวางแบบไดนามิก ปุ่ม CTA เด่นสะดุดตา และลูกเล่นอินเทอร์แอคทีฟน่าจดจำ (แนว Stripe / Webflow)',
  },
};

export const TEMPLATES: TemplatePreset[] = [
  {
    id: 'ecommerce',
    icon: '🛒',
    title: { th: 'อีคอมเมิร์ซ', en: 'E-Commerce' },
    description: {
      th: 'ร้านค้าออนไลน์พร้อมตะกร้าสินค้า ระบบชำระเงิน และจัดการสต็อก',
      en: 'Full-featured online store with cart, payments, and inventory management',
    },
    projectName: { th: 'ร้านค้าออนไลน์ ONEDAY Store', en: 'ONEDAY Online Store' },
    requirements: {
      th: `- หน้าแสดงสินค้าพร้อมค้นหา กรองหมวดหมู่/ราคา และเรียงลำดับ
- หน้ารายละเอียดสินค้า รองรับตัวเลือก (สี/ขนาด) และแกลเลอรีรูปภาพ
- ตะกร้าสินค้าแบบเรียลไทม์ คำนวณส่วนลด/คูปอง และค่าจัดส่ง
- ขั้นตอนชำระเงิน (Checkout) รองรับ PromptPay / บัตรเครดิต พร้อมใบสรุปคำสั่งซื้อ
- หน้าประวัติคำสั่งซื้อของลูกค้าและสถานะการจัดส่ง
- ระบบหลังบ้าน (Admin) สำหรับจัดการสินค้า สต็อก และอัปเดตสถานะออเดอร์`,
      en: `- Product catalog with search, category/price filters, and sorting
- Product detail page with variants (size/color), gallery, and stock status
- Persistent shopping cart with coupon codes and shipping calculation
- Streamlined checkout flow with payment gateway integration and order summary
- Customer account area with order history and shipment tracking
- Admin panel for product CRUD, inventory adjustments, and order fulfillment`,
    },
    recommendedStack: {
      platform: 'nextjs',
      language: 'typescript',
      database: 'supabase',
      css: 'tailwind',
      auth: 'supabase_auth',
      deployment: 'vercel',
    },
    recommendedTone: 'modern',
  },
  {
    id: 'portfolio',
    icon: '💼',
    title: { th: 'พอร์ตโฟลิโอ', en: 'Portfolio' },
    description: {
      th: 'เว็บไซต์แสดงผลงานส่วนตัวพร้อมโชว์โปรเจกต์และฟอร์มติดต่อ',
      en: 'Personal portfolio website with projects showcase and contact form',
    },
    projectName: { th: 'Developer Portfolio', en: 'Developer Portfolio' },
    requirements: {
      th: `- Hero Section แนะนำตัวพร้อมจุดขาย ปุ่มดาวน์โหลด Resume และลิงก์โซเชียล
- ส่วนแสดงผลงาน (Projects Showcase) กรองตามหมวดหมู่ พร้อมรายละเอียดกรณีศึกษา (Case Study)
- ส่วนทักษะและประสบการณ์ทำงานแบบ Timeline
- บทความหรือโน้ตสั้นๆ (Optional Blog)
- ฟอร์มติดต่อพร้อมการตรวจสอบข้อมูล (Validation) และป้องกันสแปม
- รองรับ Dark/Light Mode และปรับแต่ง SEO / Open Graph ให้ครบ`,
      en: `- Compelling Hero section with value proposition, resume download, and social links
- Filterable Projects Showcase with live demo links, source links, and case study pages
- Skills matrix and interactive career experience timeline
- Contact form with client/server validation and spam protection
- Dark/Light theme toggle, strong Core Web Vitals, and complete SEO/Open Graph tags`,
    },
    recommendedStack: {
      platform: 'nextjs',
      language: 'typescript',
      database: 'none',
      css: 'tailwind',
      auth: 'none',
      deployment: 'cloudflare',
    },
    recommendedTone: 'minimal',
  },
  {
    id: 'dashboard',
    icon: '📊',
    title: { th: 'แดชบอร์ด', en: 'Dashboard' },
    description: {
      th: 'แดชบอร์ดผู้ดูแลระบบพร้อมกราฟ ตารางข้อมูล และจัดการผู้ใช้',
      en: 'Admin dashboard with charts, data tables, and user management',
    },
    projectName: { th: 'Analytics Admin Dashboard', en: 'Analytics Admin Dashboard' },
    requirements: {
      th: `- หน้าภาพรวม KPI Cards (รายได้, ผู้ใช้งาน, อัตราการเติบโต) เปรียบเทียบช่วงเวลาได้
- กราฟแนวโน้ม (Line/Bar/Donut) แบบ Interactive พร้อม Export CSV
- ตารางจัดการข้อมูลและผู้ใช้งาน รองรับค้นหา กรอง เรียงลำดับ และ Pagination
- ระบบสิทธิ์ผู้ใช้แบบ Role-Based Access Control (Admin / Editor / Viewer)
- Sidebar ย่อ-ขยายได้ รองรับมือถือและแป้นพิมพ์ลัด`,
      en: `- KPI summary cards with period-over-period comparisons and date range picker
- Interactive charts (line, bar, donut) with CSV export
- Server-backed data tables with search, multi-column filtering, sorting, and pagination
- Role-Based Access Control (Admin, Editor, Viewer) with audit log entries
- Collapsible responsive sidebar navigation and dark/light theme support`,
    },
    recommendedStack: {
      platform: 'nextjs',
      language: 'typescript',
      database: 'supabase',
      css: 'shadcn',
      auth: 'supabase_auth',
      deployment: 'vercel',
    },
    recommendedTone: 'corporate',
  },
  {
    id: 'booking',
    icon: '📅',
    title: { th: 'ระบบจองคิว', en: 'Booking System' },
    description: {
      th: 'ระบบนัดหมายพร้อมปฏิทินและการแจ้งเตือน',
      en: 'Appointment scheduling system with calendar and notifications',
    },
    projectName: { th: 'Smart Booking System', en: 'Smart Booking System' },
    requirements: {
      th: `- เลือกบริการ ผู้ให้บริการ วัน และช่วงเวลาที่ว่างแบบเรียลไทม์ (ป้องกันการจองซ้ำซ้อน)
- ฟอร์มยืนยันข้อมูลผู้จองและส่งการแจ้งเตือนยืนยันทางอีเมล/LINE
- หน้าจัดการการจองสำหรับลูกค้า (ดูนัดหมาย เลื่อนนัด หรือยกเลิกตามเงื่อนไข)
- ระบบหลังบ้านสำหรับตั้งเวลาทำการ วันหยุด และดูตารางนัดหมายแบบปฏิทิน`,
      en: `- Service selection, provider availability calendar, and real-time time-slot locking (prevent double bookings)
- Booking confirmation flow with automated email/webhook reminders
- Customer portal to view, reschedule, or cancel bookings within policy rules
- Staff admin calendar to manage working hours, holidays, and daily schedules`,
    },
    recommendedStack: {
      platform: 'nextjs',
      language: 'typescript',
      database: 'supabase',
      css: 'tailwind',
      auth: 'email',
      deployment: 'vercel',
    },
    recommendedTone: 'modern',
  },
  {
    id: 'docmgmt',
    icon: '📁',
    title: { th: 'จัดการเอกสาร', en: 'Document Management' },
    description: {
      th: 'ระบบอัปโหลด จัดเก็บ ค้นหา และทำงานร่วมกันบนเอกสาร',
      en: 'Document upload, storage, search, and collaboration system',
    },
    projectName: { th: 'DocHub Document Manager', en: 'DocHub Document Manager' },
    requirements: {
      th: `- อัปโหลดไฟล์แบบ Drag & Drop พร้อมตรวจสอบชนิดและขนาดไฟล์ (PDF, DOCX, รูปภาพ)
- จัดระเบียบด้วยโฟลเดอร์และแท็ก พร้อมระบบค้นหาเต็มรูปแบบ (Full-text & Metadata search)
- ระบบจัดการเวอร์ชันไฟล์ (Version History) และพรีวิวเอกสารในหน้าเว็บ
- แชร์เอกสารแบบกำหนดสิทธิ์ (ดูอย่างเดียว / แก้ไขได้ / ลิงก์หมดอายุ) พร้อมบันทึกประวัติการเข้าถึง`,
      en: `- Drag-and-drop file uploads with MIME/size validation and progress indicators
- Nested folders, tags, and fast metadata/full-text search
- File versioning history and inline preview for PDFs and images
- Granular sharing permissions (view/edit/expiring links) and activity audit logs`,
    },
    recommendedStack: {
      platform: 'nextjs',
      language: 'typescript',
      database: 'supabase',
      css: 'shadcn',
      auth: 'clerk',
      deployment: 'vercel',
    },
    recommendedTone: 'corporate',
  },
  {
    id: 'blog',
    icon: '✍️',
    title: { th: 'บล็อก / CMS', en: 'Blog / CMS' },
    description: {
      th: 'ระบบจัดการเนื้อหาพร้อมตัวแก้ไข Markdown และหมวดหมู่',
      en: 'Content management system with markdown editor and categories',
    },
    projectName: { th: 'Modern Markdown Blog & CMS', en: 'Modern Markdown Blog & CMS' },
    requirements: {
      th: `- ตัวแก้ไขบทความ Markdown แบบ Split-screen พรีวิวสด พร้อม Syntax Highlighting
- จัดการหมวดหมู่ แท็ก สถานะบทความ (Draft / Scheduled / Published) และภาพปก
- หน้าอ่านบทความพร้อมสารบัญอัตโนมัติ (TOC) เวลาอ่านโดยประมาณ และบทความที่เกี่ยวข้อง
- รองรับ SEO เต็มรูปแบบ (Dynamic OG Tags, Sitemap, RSS Feed) และระบบค้นหาบทความ`,
      en: `- Split-screen Markdown/MDX editor with live preview and code syntax highlighting
- Categories, tags, cover images, and Draft / Scheduled / Published workflow
- Reader experience with auto-generated Table of Contents, reading time, and related posts
- Full SEO suite (dynamic Open Graph, sitemap.xml, RSS feed) and instant article search`,
    },
    recommendedStack: {
      platform: 'nextjs',
      language: 'typescript',
      database: 'supabase',
      css: 'tailwind',
      auth: 'supabase_auth',
      deployment: 'cloudflare',
    },
    recommendedTone: 'minimal',
  },
];

export function findOptionLabel(options: SelectOption[], value: string): string {
  return options.find((opt) => opt.value === value)?.label ?? value;
}
