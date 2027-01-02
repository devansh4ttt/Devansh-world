export function triggerMilestoneBurst(originEl: HTMLElement | null) {
  if (!originEl) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const rect = originEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--metallic').trim() || '#d5dbe6';
  const secondary = styles.getPropertyValue('--ink-primary').trim() || '#f5f3ee';

  const count = 10;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'milestone-particle';
    dot.style.left = `${cx}px`;
    dot.style.top = `${cy}px`;
    dot.style.backgroundColor = i % 2 === 0 ? primary : secondary;
    document.body.appendChild(dot);

    const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.25 - 0.125);
    const dist = 26 + Math.random() * 24;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;

    const anim = dot.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.92 },
        {
          transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.15)`,
          opacity: 0,
        },
      ],
      { duration: 400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    anim.onfinish = () => dot.remove();
  }
}
