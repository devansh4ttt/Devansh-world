import { RefObject, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';

interface SelectionQuotePillProps {
  containerRef: RefObject<HTMLElement | null>;
}

interface PillState {
  text: string;
  x: number;
  y: number;
}

export function SelectionQuotePill({ containerRef }: SelectionQuotePillProps) {
  const [pill, setPill] = useState<PillState | null>(null);
  const [copied, setCopied] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);

  useLiquidSheen(pillRef);

  useEffect(() => {
    const updateSelection = () => {
      const container = containerRef.current;
      const sel = window.getSelection();
      if (!container || !sel || sel.isCollapsed || sel.rangeCount === 0) {
        setPill(null);
        setCopied(false);
        return;
      }

      const raw = sel.toString().trim();
      if (raw.length < 8) {
        setPill(null);
        return;
      }

      const anchor = sel.anchorNode;
      if (!anchor || !container.contains(anchor)) {
        setPill(null);
        return;
      }

      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect.width && !rect.height) {
        setPill(null);
        return;
      }

      const x = Math.max(96, Math.min(window.innerWidth - 96, rect.left + rect.width / 2));
      const y = Math.max(76, rect.top - 12);
      setCopied(false);
      setPill({ text: raw, x, y });
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.getSelection()?.removeAllRanges();
        setPill(null);
      }
    };

    document.addEventListener('selectionchange', updateSelection);
    window.addEventListener('scroll', updateSelection, { passive: true, capture: true });
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('selectionchange', updateSelection);
      window.removeEventListener('scroll', updateSelection, { capture: true });
      window.removeEventListener('keydown', onKey);
    };
  }, [containerRef]);

  const handleCopy = async () => {
    if (!pill) return;
    try {
      await navigator.clipboard.writeText(`"${pill.text}" - Devansh Mishra`);
      triggerHaptic('confirm');
      setCopied(true);
      window.setTimeout(() => {
        window.getSelection()?.removeAllRanges();
        setPill(null);
      }, 650);
    } catch {
      setPill(null);
    }
  };

  const handleShare = async () => {
    if (!pill) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Devansh Mishra',
          text: `"${pill.text}" - Devansh Mishra`,
        });
        triggerHaptic('confirm');
        window.getSelection()?.removeAllRanges();
        setPill(null);
        return;
      } catch {
        /* cancelled */
      }
    }
    void handleCopy();
  };

  return (
    <AnimatePresence>
      {pill && (
        <motion.div
          ref={pillRef}
          className="selection-quote-pill liquid-glass liquid-glass--bezel"
          style={{ left: `${pill.x.toFixed(1)}px`, top: `${pill.y.toFixed(1)}px` }}
          initial={{ opacity: 0, scale: 0.94, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 4 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          role="toolbar"
          aria-label="Selected quote actions"
          data-no-swipe="true"
        >
          <button
            type="button"
            className="selection-quote-pill__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              void handleCopy();
            }}
          >
            {copied ? 'Copied' : 'Copy Quote'}
          </button>
          <span className="selection-quote-pill__sep" aria-hidden="true" />
          <button
            type="button"
            className="selection-quote-pill__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              void handleShare();
            }}
          >
            Share
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
