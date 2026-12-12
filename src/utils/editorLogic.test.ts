import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBytes,
  getExportFileName,
  getPresetAspectRatio,
  validateImageFile,
} from './imageValidation';
import {
  applyBoxBlurToPixels,
  applyPixelateToPixels,
  calculateFitZoom,
  calculateLockedDimensions,
  clampCropRect,
  clampZoom,
  computeArrowHeadPoints,
  createCenteredCropRect,
} from './canvasMath';
import {
  canRedo,
  canUndo,
  createHistoryState,
  pushHistory,
  redoHistory,
  undoHistory,
} from './history';

test('validateImageFile accepts PNG, JPG, JPEG, and WEBP under limit', () => {
  assert.equal(
    validateImageFile({ name: 'shot.png', type: 'image/png', size: 1024 * 500 }, 15).valid,
    true,
  );
  assert.equal(
    validateImageFile({ name: 'shot.jpeg', type: 'image/jpeg', size: 1024 * 1024 }, 15).valid,
    true,
  );
  assert.equal(
    validateImageFile({ name: 'shot.webp', type: 'image/webp', size: 1024 * 250 }, 15).valid,
    true,
  );
});

test('validateImageFile rejects unsupported formats, empty files, and oversized images', () => {
  const gifResult = validateImageFile({ name: 'anim.gif', type: 'image/gif', size: 1024 }, 15);
  assert.equal(gifResult.valid, false);
  assert.match(gifResult.error || '', /Unsupported/i);

  const emptyResult = validateImageFile({ name: 'empty.png', type: 'image/png', size: 0 }, 15);
  assert.equal(emptyResult.valid, false);
  assert.match(emptyResult.error || '', /empty/i);

  const bigResult = validateImageFile(
    { name: 'huge.png', type: 'image/png', size: 16 * 1024 * 1024 },
    15,
  );
  assert.equal(bigResult.valid, false);
  assert.match(bigResult.error || '', /15 MB/i);
});

test('formatBytes and getExportFileName produce clean outputs', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');
  assert.equal(getExportFileName('my screenshot (1).png', 'jpeg'), 'my-screenshot-1-edited.jpg');
  assert.equal(getExportFileName('capture.webp', 'png'), 'capture-edited.png');
});

test('zoom clamping and fit-to-screen math stay within bounds', () => {
  assert.equal(clampZoom(0.01), 0.15);
  assert.equal(clampZoom(10), 4);
  assert.equal(calculateFitZoom(2000, 1000, 1000, 700, 50), 0.45);
  assert.equal(calculateFitZoom(400, 300, 1000, 800, 50), 1);
});

test('locked resize dimensions maintain aspect ratio', () => {
  assert.deepEqual(calculateLockedDimensions(1600, 900, 'width', 800), {
    width: 800,
    height: 450,
  });
  assert.deepEqual(calculateLockedDimensions(1600, 900, 'height', 450), {
    width: 800,
    height: 450,
  });
});

test('crop clamping and centered presets stay inside canvas bounds', () => {
  const clamped = clampCropRect({ left: -20, top: 950, width: 400, height: 300 }, 1000, 1000);
  assert.deepEqual(clamped, { left: 0, top: 700, width: 400, height: 300 });

  const square = createCenteredCropRect(1200, 800, getPresetAspectRatio('1:1'));
  assert.equal(square.width, square.height);
  assert.ok(square.left >= 0 && square.top >= 0);
});

test('computeArrowHeadPoints generates 4 points anchored at tip', () => {
  const pts = computeArrowHeadPoints(0, 0, 100, 0, 18);
  assert.equal(pts.length, 4);
  assert.deepEqual(pts[0], { x: 100, y: 0 });
});

test('applyBoxBlurToPixels smooths sharp edge contrast', () => {
  const w = 5;
  const h = 5;
  const src = new Uint8ClampedArray(w * h * 4);
  // Set center pixel white, others black
  for (let i = 0; i < w * h; i++) {
    src[i * 4 + 3] = 255;
  }
  const centerIdx = (2 * w + 2) * 4;
  src[centerIdx] = 255;
  src[centerIdx + 1] = 255;
  src[centerIdx + 2] = 255;

  const blurred = applyBoxBlurToPixels(src, w, h, 1, 1);
  assert.ok(blurred[centerIdx] < 255);
  assert.ok(blurred[(2 * w + 1) * 4] > 0);
});

test('applyPixelateToPixels averages blocks uniformly', () => {
  const w = 4;
  const h = 4;
  const src = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    src[i * 4] = i % 2 === 0 ? 200 : 100;
    src[i * 4 + 1] = 50;
    src[i * 4 + 2] = 50;
    src[i * 4 + 3] = 255;
  }
  const pixelated = applyPixelateToPixels(src, w, h, 2);
  // All pixels in top-left 2x2 block must match each other
  assert.equal(pixelated[0], pixelated[4]);
  assert.equal(pixelated[0], pixelated[(1 * w + 0) * 4]);
});

test('history stack supports bounded push, undo, redo, and clears future on branch', () => {
  let h = createHistoryState<string>(3);
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);

  h = pushHistory(h, 's1');
  h = pushHistory(h, 's2');
  h = pushHistory(h, 's3');
  h = pushHistory(h, 's4');
  h = pushHistory(h, 's5');

  // maxSteps = 3, so past has s2, s3, s4 and present is s5
  assert.equal(h.present, 's5');
  assert.equal(h.past.length, 3);
  assert.equal(canUndo(h), true);

  h = undoHistory(h);
  assert.equal(h.present, 's4');
  assert.equal(canRedo(h), true);

  h = redoHistory(h);
  assert.equal(h.present, 's5');
  assert.equal(canRedo(h), false);

  h = undoHistory(h);
  h = pushHistory(h, 's4-branch');
  assert.equal(h.present, 's4-branch');
  assert.equal(canRedo(h), false);
});

import {
  evaluateAllSensitiveRegions,
  evaluateSensitiveRegionCoverage,
  transformRegionsOnCrop,
  transformRegionsOnResize,
} from './safetyMode';

test('safety mode detects uncovered vs covered sensitive regions accurately', () => {
  const region = { left: 100, top: 100, width: 120, height: 40 };
  const empty = evaluateSensitiveRegionCoverage(region, []);
  assert.equal(empty.covered, false);
  assert.equal(empty.coverageRatio, 0);

  const partial = evaluateSensitiveRegionCoverage(region, [
    { left: 100, top: 100, width: 50, height: 40 },
  ]);
  assert.equal(partial.covered, false);
  assert.ok(partial.coverageRatio > 0.3 && partial.coverageRatio < 0.6);

  // Two adjacent patches combining to cover the full sensitive region
  const combined = evaluateSensitiveRegionCoverage(region, [
    { left: 95, top: 95, width: 65, height: 50 },
    { left: 155, top: 95, width: 70, height: 50 },
  ]);
  assert.equal(combined.covered, true);
  assert.ok(combined.coverageRatio >= 0.9);
});

test('safety mode transforms marked sensitive regions on crop and resize', () => {
  const regions = [
    { id: 'r1', label: 'Email', rect: { left: 120, top: 140, width: 160, height: 32 } },
    { id: 'r2', label: 'Outside', rect: { left: 10, top: 10, width: 40, height: 20 } },
  ];

  const cropped = transformRegionsOnCrop(
    regions,
    { left: 100, top: 100, width: 500, height: 300 },
    500,
    300,
  );
  assert.equal(cropped.length, 1);
  assert.deepEqual(cropped[0].rect, { left: 20, top: 40, width: 160, height: 32 });

  const resized = transformRegionsOnResize(cropped, 2, 2, 1000, 600);
  assert.deepEqual(resized[0].rect, { left: 40, top: 80, width: 320, height: 64 });

  const evaluated = evaluateAllSensitiveRegions(resized, [
    { left: 36, top: 76, width: 328, height: 72 },
  ]);
  assert.equal(evaluated[0].covered, true);
});

import {
  decidePointerDownGesture,
  normalizePointerEvent,
  resolveShapeCreationOnRelease,
  shouldIgnorePointerStart,
} from './canvasInteraction';

test('canvasInteraction prevents arrow, line, rect, and circle duplication when touching existing objects', () => {
  for (const tool of ['arrow', 'line', 'rect', 'circle'] as const) {
    for (const targetKind of ['arrow', 'line', 'rect', 'circle', 'text'] as const) {
      const decision = decidePointerDownGesture({
        tool,
        isPanningRequested: false,
        hasActiveTransform: false,
        hasTarget: true,
        isTargetCropOverlay: false,
        targetKind,
        isTargetAlreadyActive: false,
        hadActiveSelection: false,
      });
      assert.equal(decision.shouldCreateShape, false, `${tool} over ${targetKind} must not create duplicate`);
      assert.equal(decision.shouldSelectTarget, true);
      assert.equal(decision.nextState, 'selecting');

      const alreadyActiveDecision = decidePointerDownGesture({
        tool,
        isPanningRequested: false,
        hasActiveTransform: false,
        hasTarget: true,
        isTargetCropOverlay: false,
        targetKind,
        isTargetAlreadyActive: true,
        hadActiveSelection: true,
      });
      assert.equal(alreadyActiveDecision.shouldCreateShape, false);
      assert.equal(alreadyActiveDecision.nextState, 'moving');
    }
  }
});

test('canvasInteraction prioritizes resize and rotation handles over shape creation', () => {
  const resizeDecision = decidePointerDownGesture({
    tool: 'arrow',
    isPanningRequested: false,
    hasActiveTransform: true,
    transformCorner: 'br',
    hasTarget: true,
    isTargetCropOverlay: false,
    targetKind: 'arrow',
    isTargetAlreadyActive: true,
    hadActiveSelection: true,
  });
  assert.equal(resizeDecision.shouldCreateShape, false);
  assert.equal(resizeDecision.nextState, 'resizing');

  const rotateDecision = decidePointerDownGesture({
    tool: 'rect',
    isPanningRequested: false,
    hasActiveTransform: true,
    transformCorner: 'mtr',
    hasTarget: true,
    isTargetCropOverlay: false,
    targetKind: 'rect',
    isTargetAlreadyActive: true,
    hadActiveSelection: true,
  });
  assert.equal(rotateDecision.shouldCreateShape, false);
  assert.equal(rotateDecision.nextState, 'rotating');
});

test('canvasInteraction preserves manual text replacement over cover shapes while editing existing text', () => {
  const overRect = decidePointerDownGesture({
    tool: 'text',
    isPanningRequested: false,
    hasActiveTransform: false,
    hasTarget: true,
    isTargetCropOverlay: false,
    targetKind: 'rect',
    isTargetAlreadyActive: false,
    hadActiveSelection: false,
  });
  assert.equal(overRect.shouldCreateShape, true);
  assert.equal(overRect.nextState, 'creating');

  const overText = decidePointerDownGesture({
    tool: 'text',
    isPanningRequested: false,
    hasActiveTransform: false,
    hasTarget: true,
    isTargetCropOverlay: false,
    targetKind: 'text',
    isTargetAlreadyActive: false,
    hadActiveSelection: false,
  });
  assert.equal(overText.shouldCreateShape, false);
  assert.equal(overText.editExistingText, false);
  assert.equal(overText.shouldSelectTarget, true);
  assert.equal(overText.nextState, 'selecting');
});

test('canvasInteraction suppresses multi-touch, non-primary pointers, and synthetic mouse events after touch', () => {
  const now = 10_000;
  const syntheticMouse = normalizePointerEvent({ type: 'mousedown' } as unknown as Event, now - 150, now);
  assert.equal(syntheticMouse.isSyntheticMouseAfterTouch, true);
  assert.equal(shouldIgnorePointerStart(syntheticMouse, null), true);

  const realMouseLater = normalizePointerEvent({ type: 'mousedown' } as unknown as Event, now - 1200, now);
  assert.equal(realMouseLater.isSyntheticMouseAfterTouch, false);
  assert.equal(shouldIgnorePointerStart(realMouseLater, null), false);

  const multiTouch = normalizePointerEvent(
    {
      touches: [{ identifier: 1 }, { identifier: 2 }],
      changedTouches: [{ identifier: 2 }],
    } as unknown as Event,
    now,
    now,
  );
  assert.equal(shouldIgnorePointerStart(multiTouch, null), true);

  assert.equal(
    shouldIgnorePointerStart(
      { pointerId: 2, pointerType: 'touch', isPrimary: true, touchCount: 1, isSyntheticMouseAfterTouch: false },
      1,
    ),
    true,
  );
});

test('resolveShapeCreationOnRelease prevents accidental duplicates on stray taps while selected', () => {
  assert.equal(
    resolveShapeCreationOnRelease({
      dragWidth: 2,
      dragHeight: 3,
      hadActiveSelectionBeforeGesture: true,
      wasCancelled: false,
    }),
    'deselect-instead-of-duplicate',
  );
  assert.equal(
    resolveShapeCreationOnRelease({
      dragWidth: 2,
      dragHeight: 3,
      hadActiveSelectionBeforeGesture: false,
      wasCancelled: false,
    }),
    'commit-default-shape',
  );
  assert.equal(
    resolveShapeCreationOnRelease({
      dragWidth: 80,
      dragHeight: 40,
      hadActiveSelectionBeforeGesture: true,
      wasCancelled: true,
    }),
    'cancel-and-discard',
  );
  assert.equal(
    resolveShapeCreationOnRelease({
      dragWidth: 80,
      dragHeight: 40,
      hadActiveSelectionBeforeGesture: false,
      wasCancelled: false,
    }),
    'commit-dragged-shape',
  );
});

import {
  clampByte,
  colorStringToHex,
  hexToRgb,
  isValidHexColor,
  normalizeHexColor,
  rgbToHex,
} from './colorUtils';

test('canvasInteraction exits active text editing cleanly and supports brush select mode', () => {
  const exitTextEdit = decidePointerDownGesture({
    tool: 'text',
    isPanningRequested: false,
    hasActiveTransform: false,
    hasTarget: false,
    isTargetCropOverlay: false,
    isTargetAlreadyActive: false,
    hadActiveSelection: true,
    wasTextEditingBeforeDown: true,
  });
  assert.equal(exitTextEdit.cancelActiveTextEdit, true);
  assert.equal(exitTextEdit.shouldCreateShape, false);

  const brushDraw = decidePointerDownGesture({
    tool: 'brush',
    brushMode: 'draw',
    isPanningRequested: false,
    hasActiveTransform: false,
    hasTarget: true,
    isTargetCropOverlay: false,
    targetKind: 'brush',
    isTargetAlreadyActive: false,
    hadActiveSelection: false,
  });
  assert.equal(brushDraw.nextState, 'brushing');
  assert.equal(brushDraw.shouldSelectTarget, false);

  const brushSelect = decidePointerDownGesture({
    tool: 'brush',
    brushMode: 'select',
    isPanningRequested: false,
    hasActiveTransform: false,
    hasTarget: true,
    isTargetCropOverlay: false,
    targetKind: 'brush',
    isTargetAlreadyActive: false,
    hadActiveSelection: false,
  });
  assert.equal(brushSelect.nextState, 'selecting');
  assert.equal(brushSelect.shouldSelectTarget, true);
});

test('colorUtils validates and converts HEX and RGB formats accurately', () => {
  assert.equal(normalizeHexColor('2563eb'), '#2563EB');
  assert.equal(normalizeHexColor('#0af'), '#00AAFF');
  assert.equal(normalizeHexColor('#GGGGGG'), null);
  assert.equal(isValidHexColor('#10B981'), true);
  assert.equal(isValidHexColor('invalid'), false);

  assert.deepEqual(hexToRgb('#2563EB'), { r: 37, g: 99, b: 235 });
  assert.equal(rgbToHex(37, 99, 235), '#2563EB');
  assert.equal(clampByte(300), 255);
  assert.equal(clampByte(-12), 0);

  assert.equal(colorStringToHex('rgb(16, 185, 129)'), '#10B981');
  assert.equal(colorStringToHex('rgba(147, 51, 234, 0.5)'), '#9333EA');
  assert.equal(colorStringToHex('not-a-color', '#111827'), '#111827');
});

test('resolveShapeCreationOnRelease treats slight touch roll while selected as deselect under text threshold', () => {
  assert.equal(
    resolveShapeCreationOnRelease({
      dragWidth: 6,
      dragHeight: 18,
      hadActiveSelectionBeforeGesture: true,
      wasCancelled: false,
      minDragThreshold: 24,
    }),
    'deselect-instead-of-duplicate',
  );
});

import { computeDrawerMetrics } from './panelLayout';

test('computeDrawerMetrics switches cleanly across mobile-sheet, tablet-drawer, desktop-sidebar, landscape, and keyboard states', () => {
  const portraitMobile = computeDrawerMetrics({
    viewportWidth: 390,
    viewportHeight: 844,
    visualViewportHeight: 844,
    visualOffsetTop: 0,
  });
  assert.equal(portraitMobile.mode, 'mobile-sheet');
  assert.equal(portraitMobile.isKeyboardOpen, false);
  assert.equal(portraitMobile.isLandscapeMobile, false);
  assert.ok(portraitMobile.drawerMaxHeightPx <= 844 - 20);
  assert.ok(portraitMobile.drawerMaxHeightPx >= 600);

  const keyboardMobile = computeDrawerMetrics({
    viewportWidth: 375,
    viewportHeight: 812,
    visualViewportHeight: 460,
    visualOffsetTop: 24,
  });
  assert.equal(keyboardMobile.mode, 'mobile-sheet');
  assert.equal(keyboardMobile.isKeyboardOpen, true);
  assert.equal(keyboardMobile.availableHeight, 460);
  assert.equal(keyboardMobile.drawerMaxHeightPx, 448);
  assert.equal(keyboardMobile.containerTopPx, 24);

  const narrowLandscapeMobile = computeDrawerMetrics({
    viewportWidth: 568,
    viewportHeight: 320,
    visualViewportHeight: 320,
    visualOffsetTop: 0,
  });
  assert.equal(narrowLandscapeMobile.mode, 'mobile-sheet');
  assert.equal(narrowLandscapeMobile.isLandscapeMobile, true);
  assert.equal(narrowLandscapeMobile.drawerMaxHeightPx, 308);

  const wideLandscapePhone = computeDrawerMetrics({
    viewportWidth: 844,
    viewportHeight: 390,
    visualViewportHeight: 390,
    visualOffsetTop: 0,
  });
  assert.equal(wideLandscapePhone.mode, 'tablet-drawer');
  assert.equal(wideLandscapePhone.isLandscapeMobile, true);
  assert.equal(wideLandscapePhone.drawerMaxHeightPx, 390);

  const tablet = computeDrawerMetrics({
    viewportWidth: 768,
    viewportHeight: 1024,
    visualViewportHeight: 1024,
    visualOffsetTop: 0,
  });
  assert.equal(tablet.mode, 'tablet-drawer');
  assert.equal(tablet.isKeyboardOpen, false);
  assert.equal(tablet.drawerMaxHeightPx, 1024);

  const desktop = computeDrawerMetrics({
    viewportWidth: 1440,
    viewportHeight: 900,
    visualViewportHeight: 900,
    visualOffsetTop: 0,
  });
  assert.equal(desktop.mode, 'desktop-sidebar');
});


