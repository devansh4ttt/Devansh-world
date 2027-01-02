import { useEffect, RefObject } from 'react';
import gsap from 'gsap';

export function useSceneChoreography(
  scopeRef: RefObject<HTMLElement | null>,
  triggerKey: string | number
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const lines = scope.querySelectorAll('.gsap-line-inner');
      if (lines.length) {
        gsap.fromTo(
          lines,
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.56, stagger: 0.07, ease: 'power3.out', clearProps: 'transform' }
        );
      }

      const fades = scope.querySelectorAll('.gsap-fade');
      if (fades.length) {
        gsap.fromTo(
          fades,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.44, stagger: 0.05, delay: 0.08, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    }, scope);

    return () => ctx.revert();
  }, [scopeRef, triggerKey]);
}
