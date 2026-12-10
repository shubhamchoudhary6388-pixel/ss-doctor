export interface StickerDefinition {
  id: string;
  label: string;
  svg: string;
}

export const BUILT_IN_STICKERS: StickerDefinition[] = [
  {
    id: 'step-1',
    label: 'Step 1',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#2563eb"/><text x="40" y="51" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">1</text></svg>`,
  },
  {
    id: 'step-2',
    label: 'Step 2',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#2563eb"/><text x="40" y="51" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">2</text></svg>`,
  },
  {
    id: 'step-3',
    label: 'Step 3',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#2563eb"/><text x="40" y="51" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">3</text></svg>`,
  },
  {
    id: 'check-badge',
    label: 'Approved Check',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="#16a34a"/><path d="M26 43l11 11 22-24" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'alert-badge',
    label: 'Warning Triangle',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="80" viewBox="0 0 88 80"><path d="M44 6L82 74H6L44 6z" fill="#f59e0b" stroke="#92400e" stroke-width="4" stroke-linejoin="round"/><rect x="40" y="28" width="8" height="22" rx="4" fill="#0f172a"/><circle cx="44" cy="60" r="4.5" fill="#0f172a"/></svg>`,
  },
  {
    id: 'cross-badge',
    label: 'Issue Cross',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="#dc2626"/><path d="M28 28l28 28M56 28L28 56" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'cursor',
    label: 'Mouse Pointer',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><path d="M18 12l44 28-19 5 11 21-9 5-11-21-16 14V12z" fill="#ffffff" stroke="#0f172a" stroke-width="5" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'star',
    label: 'Highlight Star',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84"><path d="M42 8l10.2 21.4L76 32.8 58.8 49.4 63 73 42 61.8 21 73l4.2-23.6L8 32.8l23.8-3.4L42 8z" fill="#eab308" stroke="#854d0e" stroke-width="4" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'shield',
    label: 'Privacy Shield',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="88" viewBox="0 0 80 88"><path d="M40 6L10 18v24c0 20 13 35 30 40 17-5 30-20 30-40V18L40 6z" fill="#0f172a" stroke="#38bdf8" stroke-width="4"/><path d="M28 44l9 9 16-18" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
];
