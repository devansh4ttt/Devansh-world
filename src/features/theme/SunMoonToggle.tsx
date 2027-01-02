import { useRef } from 'react';
import { SunMoonMorphIcon } from '../../components/icons/BrandIcons';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';
import { useTheme } from './ThemeProvider';

export function SunMoonToggle() {
  const { theme, toggleTheme } = useTheme();
  const btnRef = useRef<HTMLButtonElement>(null);
  useLiquidSheen(btnRef);

  return (
    <button
      ref={btnRef}
      type="button"
      className="celestial-toggle liquid-glass liquid-glass--bezel"
      onClick={(e) => { triggerHaptic('tap'); toggleTheme(e); }}
      aria-pressed={theme === 'dark'}
      aria-label={theme === 'dark' ? 'Switch to soft ivory daylight mode' : 'Switch to obsidian night mode'}
    >
      <span className="celestial-toggle__backdrop" aria-hidden="true">
        <span className="celestial-toggle__stars">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="celestial-toggle__rays-hint" />
      </span>
      <span className="celestial-toggle__orb" aria-hidden="true">
        <SunMoonMorphIcon />
      </span>
    </button>
  );
}
