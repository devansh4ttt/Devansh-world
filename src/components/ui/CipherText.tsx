import { useEffect, useState } from 'react';

const HEX_GLYPHS = '0123456789ABCDEF';

interface CipherTextProps {
  text: string;
  className?: string;
}

export function CipherText({ text, className = '' }: CipherTextProps) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplay(text);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 240;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const locked = Math.floor(progress * text.length);

      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < locked || ch === ' ' || ch === '/' || ch === '·') {
          out += ch;
        } else {
          out += HEX_GLYPHS[(i * 7 + Math.floor(now / 28)) % HEX_GLYPHS.length];
        }
      }

      setDisplay(out);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [text]);

  return <span className={className}>{display}</span>;
}
