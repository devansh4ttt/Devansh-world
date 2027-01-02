import React, { useRef } from 'react';

interface MagneticBaseProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

type MagneticAsButton = MagneticBaseProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> & {
    href?: undefined;
  };

type MagneticAsLink = MagneticBaseProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'className'> & {
    href: string;
  };

export type MagneticButtonProps = MagneticAsButton | MagneticAsLink;

export function MagneticButton(props: MagneticButtonProps) {
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number>(0);
  const strength = props.strength ?? 0.22;

  const applyPull = (el: HTMLElement | null, clientX: number, clientY: number, pointerType: string) => {
    if (pointerType !== 'mouse' || !el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const dx = Math.max(-7, Math.min(7, (clientX - (rect.left + rect.width / 2)) * strength));
    const dy = Math.max(-6, Math.min(6, (clientY - (rect.top + rect.height / 2)) * strength));
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        el.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
        el.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
      });
    }
  };

  const resetPull = (el: HTMLElement | null) => {
    if (!el) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    el.style.setProperty('--mag-x', '0px');
    el.style.setProperty('--mag-y', '0px');
  };

  if (typeof props.href === 'string') {
    const { children, className = '', strength: _s, onPointerMove, onPointerLeave, ...rest } = props;
    void _s;
    return (
      <a
        ref={anchorRef}
        className={`magnetic-cta ${className}`.trim()}
        onPointerMove={(e) => {
          applyPull(anchorRef.current, e.clientX, e.clientY, e.pointerType);
          onPointerMove?.(e);
        }}
        onPointerLeave={(e) => {
          resetPull(anchorRef.current);
          onPointerLeave?.(e);
        }}
        {...rest}
      >
        {children}
      </a>
    );
  }

  const { children, className = '', strength: _s, type = 'button', onPointerMove, onPointerLeave, ...rest } = props;
  void _s;
  return (
    <button
      ref={buttonRef}
      type={type}
      className={`magnetic-cta ${className}`.trim()}
      onPointerMove={(e) => {
        applyPull(buttonRef.current, e.clientX, e.clientY, e.pointerType);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        resetPull(buttonRef.current);
        onPointerLeave?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
