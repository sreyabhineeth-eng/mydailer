import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'desktop' | 'mobile';
}

export function PWAInstallButton({ variant = 'desktop' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'mobile'
      ? 'inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25 whitespace-nowrap shrink-0'
      : 'mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.15] whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClass}>
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClass}
        >
          <Share className="h-3.5 w-3.5 shrink-0" />
          <span>{variant === 'mobile' ? 'Install' : 'Install on iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-5 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-xs rounded-2xl border border-white/15 bg-[#121646] p-5 text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Install on iPhone or iPad"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Install on iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2 text-[13px] leading-relaxed text-white/80">
                <li>1. Tap the Share icon in Safari.</li>
                <li>2. Scroll down and tap Add to Home Screen.</li>
                <li>3. Tap Add to launch My Dialer full-screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 h-10 w-full rounded-xl bg-white text-[13px] font-semibold text-[#171c6b] transition-colors hover:bg-white/90"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
