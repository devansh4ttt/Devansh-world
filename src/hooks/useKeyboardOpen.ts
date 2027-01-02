import { useEffect, useState } from 'react';

/* Detects Android / iOS soft keyboard opening via visualViewport height delta
   so floating bottom docks hide cleanly instead of covering form inputs. */
export function useKeyboardOpen(): boolean {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;
    if (!vv) return;

    const check = () => {
      const active = document.activeElement;
      const isTextInput =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement;
      const heightRatio = vv.height / Math.max(1, window.innerHeight);
      setIsOpen(isTextInput && heightRatio < 0.78);
    };

    vv.addEventListener('resize', check);
    window.addEventListener('focusin', check);
    window.addEventListener('focusout', check);
    return () => {
      vv.removeEventListener('resize', check);
      window.removeEventListener('focusin', check);
      window.removeEventListener('focusout', check);
    };
  }, []);

  return isOpen;
}
