import { AI_PLATFORMS } from '../data/catalog';
import type { AiPlatform, AppMode } from '../types';

function slugify(value: string): string {
  const ascii = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii.slice(0, 48) || 'untitled';
}

export function buildDownloadFilename(projectName: string, mode: AppMode, platform: AiPlatform): string {
  const slug = slugify(projectName);
  if (mode === 'gas') {
    return `gas-prompt-${slug}.md`;
  }
  const meta = AI_PLATFORMS.find((p) => p.value === platform);
  const prefix = meta?.filePrefix ?? 'prompt';
  const ext = meta?.fileExt ?? 'md';
  return `${prefix}-${slug}.${ext}`;
}

export function downloadTextFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  // Revoke on next macrotask so browsers finish initiating the download cleanly
  window.setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 150);
}
