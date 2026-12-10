export type AdPlacementKey =
  | 'home-hero-below'
  | 'home-mid'
  | 'home-bottom'
  | 'editor-top'
  | 'editor-bottom';

export interface AdSenseConfig {
  enabled: boolean;
  clientId: string;
  isDevelopmentMode: boolean;
  slots: Record<AdPlacementKey, string>;
}

export const ADSENSE_CONFIG: AdSenseConfig = {
  enabled: import.meta.env.VITE_ADSENSE_ENABLED === 'true',
  clientId: import.meta.env.VITE_ADSENSE_CLIENT_ID || '',
  isDevelopmentMode: import.meta.env.DEV,
  slots: {
    'home-hero-below': import.meta.env.VITE_ADSENSE_SLOT_HOME_HERO || '',
    'home-mid': import.meta.env.VITE_ADSENSE_SLOT_HOME_MID || '',
    'home-bottom': import.meta.env.VITE_ADSENSE_SLOT_HOME_BOTTOM || '',
    'editor-top': import.meta.env.VITE_ADSENSE_SLOT_EDITOR_TOP || '',
    'editor-bottom': import.meta.env.VITE_ADSENSE_SLOT_EDITOR_BOTTOM || '',
  },
};
