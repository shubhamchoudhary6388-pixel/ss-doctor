export type PanelLayoutMode = 'mobile-sheet' | 'tablet-drawer' | 'desktop-sidebar';

export interface DrawerMetricsInput {
  viewportWidth: number;
  viewportHeight: number;
  visualViewportHeight?: number | null;
  visualOffsetTop?: number | null;
}

export interface DrawerMetrics {
  mode: PanelLayoutMode;
  isKeyboardOpen: boolean;
  isLandscapeMobile: boolean;
  availableHeight: number;
  drawerMaxHeightPx: number;
  containerTopPx: number;
}

/**
 * Computes responsive panel geometry for mobile bottom sheets, tablet side drawers,
 * and virtual-keyboard / orientation adjustments without fixed brittle heights.
 */
export function computeDrawerMetrics(input: DrawerMetricsInput): DrawerMetrics {
  const vw = Math.max(240, Math.round(input.viewportWidth || 375));
  const vh = Math.max(200, Math.round(input.viewportHeight || 667));
  const vvH =
    typeof input.visualViewportHeight === 'number' && input.visualViewportHeight > 0
      ? Math.round(input.visualViewportHeight)
      : vh;

  const mode: PanelLayoutMode =
    vw >= 1024 ? 'desktop-sidebar' : vw >= 640 ? 'tablet-drawer' : 'mobile-sheet';

  const isKeyboardOpen = vh - vvH > 120;
  const availableHeight = Math.max(200, Math.min(vh, vvH));
  const isLandscapeMobile = vw > availableHeight && availableHeight <= 500;

  let drawerMaxHeightPx: number;
  if (mode === 'mobile-sheet') {
    if (isKeyboardOpen || isLandscapeMobile) {
      drawerMaxHeightPx = Math.max(200, availableHeight - 12);
    } else {
      drawerMaxHeightPx = Math.max(260, Math.min(Math.round(availableHeight * 0.88), availableHeight - 20));
    }
  } else {
    drawerMaxHeightPx = Math.max(240, availableHeight);
  }

  const containerTopPx = Math.max(0, Math.round(input.visualOffsetTop || 0));

  return {
    mode,
    isKeyboardOpen,
    isLandscapeMobile,
    availableHeight,
    drawerMaxHeightPx,
    containerTopPx,
  };
}
