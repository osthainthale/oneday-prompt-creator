export type ToastType = 'success' | 'warning' | 'error' | 'info';

const VARIANT_CLASSES: Record<ToastType, string> = {
  success: 'bg-emerald-600 text-white border-emerald-500/40',
  warning: 'bg-amber-400 text-slate-950 border-amber-500/50',
  error: 'bg-rose-600 text-white border-rose-500/40',
  info: 'bg-indigo-600 text-white border-indigo-500/40',
};

const ICONS: Record<ToastType, string> = {
  success: '✓',
  warning: '⚠',
  error: '✕',
  info: 'ℹ',
};

let hideTimer: number | null = null;

export function showToast(message: string, type: ToastType = 'info', durationMs = 3200): void {
  const container = document.getElementById('toast-region');
  if (!container) return;

  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }

  container.innerHTML = '';

  const toast = document.createElement('div');
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.className = [
    'pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl',
    'text-sm font-medium max-w-[calc(100vw-2rem)] sm:max-w-md break-words',
    'transition-all duration-200 translate-y-2 opacity-0',
    VARIANT_CLASSES[type],
  ].join(' ');

  const iconSpan = document.createElement('span');
  iconSpan.setAttribute('aria-hidden', 'true');
  iconSpan.className = 'font-bold shrink-0';
  iconSpan.textContent = ICONS[type];

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  toast.append(iconSpan, textSpan);
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
  });

  hideTimer = window.setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('translate-y-2', 'opacity-0');
    window.setTimeout(() => {
      if (toast.parentNode === container) {
        container.removeChild(toast);
      }
    }, 220);
  }, durationMs);
}
