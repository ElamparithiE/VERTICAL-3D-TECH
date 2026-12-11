const NAMED_COLORS: Record<string, string> = {
  red: '#DC2626',
  crimson: '#991B1B',
  burgundy: '#7F1D1D',
  maroon: '#6B1D2F',
  orange: '#EA580C',
  amber: '#F59E0B',
  gold: '#F1B241',
  yellow: '#EAB308',
  lime: '#65A30D',
  green: '#16A34A',
  forest: '#14532D',
  emerald: '#059669',
  teal: '#0D9488',
  cyan: '#0891B2',
  sky: '#0284C7',
  blue: '#2563EB',
  royal: '#1D4ED8',
  navy: '#1E3A8A',
  indigo: '#4F46E5',
  purple: '#7C3AED',
  violet: '#6D28D9',
  pink: '#DB2777',
  magenta: '#C026D3',
  white: '#FFFFFF',
  cream: '#FEF9E7',
  ivory: '#FAF8F5',
  silver: '#CBD5E1',
  gray: '#64748B',
  grey: '#64748B',
  charcoal: '#334155',
  black: '#111827',
};

export function normalizeColorInput(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;
  if (NAMED_COLORS[trimmed]) {
    return NAMED_COLORS[trimmed];
  }
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-f]{6}$/i.test(withHash)) {
    return withHash.toUpperCase();
  }
  if (/^#[0-9a-f]{3}$/i.test(withHash)) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function getContrastTextColor(hex: string): string {
  const normalized = normalizeColorInput(hex) ?? '#FFFFFF';
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#111827' : '#FFFFFF';
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
