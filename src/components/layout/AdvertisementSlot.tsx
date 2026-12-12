import { useEffect, useRef, useState } from 'react';
import { ADSENSE_CONFIG, type AdPlacementKey } from '../../config/adsense';

interface AdvertisementSlotProps {
  placement: AdPlacementKey;
  format?: 'horizontal' | 'rectangle';
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdvertisementSlot({
  placement,
  format = 'horizontal',
  className = '',
}: AdvertisementSlotProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const [adLoadFailed, setAdLoadFailed] = useState(false);

  const slotId = ADSENSE_CONFIG.slots[placement];
  const isLiveConfigured =
    ADSENSE_CONFIG.enabled && Boolean(ADSENSE_CONFIG.clientId) && Boolean(slotId);

  useEffect(() => {
    if (!isLiveConfigured) return;

    try {
      const existingScript = document.querySelector(
        `script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]`,
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          ADSENSE_CONFIG.clientId,
        )}`;
        script.onerror = () => setAdLoadFailed(true);
        document.head.appendChild(script);
      }

      if (insRef.current && !insRef.current.dataset.adInitialized) {
        insRef.current.dataset.adInitialized = 'true';
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      }
    } catch {
      setAdLoadFailed(true);
    }
  }, [isLiveConfigured]);

  if (adLoadFailed) {
    return null;
  }

  // When AdSense is not yet approved/enabled in production, render nothing so the layout stays spotless.
  // In development mode, render a clearly neutral, non-deceptive reserved slot indicator.
  if (!isLiveConfigured) {
    if (!ADSENSE_CONFIG.isDevelopmentMode) {
      return null;
    }

    const heightClass =
      format === 'rectangle' ? 'min-h-[200px] sm:min-h-[250px]' : 'min-h-[54px] sm:min-h-[76px]';

    return (
      <aside
        aria-label={`Reserved advertisement placement (${placement})`}
        className={`mx-auto w-full max-w-5xl px-2 sm:px-6 lg:px-8 ${className}`}
      >
        <div
          className={`flex ${heightClass} w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-100/70 px-3 py-2 text-center dark:border-slate-800 dark:bg-slate-900/50`}
        >
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Advertisement Slot ({placement})
          </span>
          <span className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            Disabled until AdSense publisher & slot IDs are configured
          </span>
        </div>
      </aside>
    );
  }

  const minHeightClass = format === 'rectangle' ? 'min-h-[250px]' : 'min-h-[90px]';

  return (
    <aside
      aria-label="Advertisement"
      className={`mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="mb-1 text-center text-[11px] text-slate-400 dark:text-slate-500">
        Advertisement
      </div>
      <div className={`w-full overflow-hidden rounded-lg ${minHeightClass}`}>
        <ins
          ref={insRef}
          className="adsbygoogle block w-full"
          data-ad-client={ADSENSE_CONFIG.clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
