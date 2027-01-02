import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './android.css';
import { BrandMark, OpticsIcon, TerminalIcon } from '../../components/icons/BrandIcons';
import { BlueprintXrayHud } from '../../components/ui/BlueprintXrayHud';
import { OpticsStudioPopover } from '../../components/ui/OpticsStudioPopover';
import { CHAPTERS } from '../../config/portfolioData';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { detectDeviceCapabilities, DeviceCapabilities } from '../../lib/deviceTier';
import { getGlassAudioEnabled, playGlassSound, setGlassAudioEnabled } from '../../lib/glassAudio';
import { getHapticsEnabled, setHapticsEnabled, triggerHaptic } from '../../lib/haptics';
import { getTiltEnabled, setTiltEnabled } from '../../lib/tiltSensor';
import { useCharacter } from '../../features/character/CharacterContext';
import { FloatingLiquidDock } from '../../features/navigation/FloatingLiquidDock';
import { useSwipeDeck } from '../../features/navigation/SwipeDeckProvider';
import { SunMoonToggle } from '../../features/theme/SunMoonToggle';
import { PrivacyModal } from '../../features/legal/PrivacyModal';
import { ShareCardModal } from '../../features/share/ShareCardModal';
import { TermuxDrawer } from '../../features/terminal/TermuxDrawer';
import { AndroidHomeScene } from './scenes/AndroidHomeScene';
import { AndroidStoryScene } from './scenes/AndroidStoryScene';
import { AndroidSkillsScene } from './scenes/AndroidSkillsScene';
import { AndroidWorkScene } from './scenes/AndroidWorkScene';
import { AndroidLifeScene } from './scenes/AndroidLifeScene';
import { AndroidContactScene } from './scenes/AndroidContactScene';

export default function AndroidShell() {
  const { activeIndex, activeChapter, direction, dragOffsetX, dragHint, goTo, bindPointerHandlers } = useSwipeDeck();
  const {
    scene3dEnabled,
    setScene3dEnabled,
    waterRippleEnabled,
    setWaterRippleEnabled,
    autoSyncOutfit,
    setAutoSyncOutfit,
  } = useCharacter();
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();

  const [opticsOpen, setOpticsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [xrayActive, setXrayActive] = useState(false);
  const [gyroEnabled, setGyroEnabled] = useState<boolean>(() => getTiltEnabled());
  const [hapticsOn, setHapticsOn] = useState<boolean>(() => getHapticsEnabled());
  const [audioOn, setAudioOn] = useState<boolean>(() => getGlassAudioEnabled());
  const [deviceCaps, setDeviceCaps] = useState<DeviceCapabilities | null>(null);

  const headerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const brandTapRef = useRef(0);

  useEffect(() => {
    setDeviceCaps(detectDeviceCapabilities());
  }, []);

  useEffect(() => {
    const h = headerRef.current;
    if (!h || typeof ResizeObserver === 'undefined') return;
    const sync = () => {
      document.documentElement.style.setProperty('--header-h', `${Math.round(h.getBoundingClientRect().height)}px`);
    };
    const ro = new ResizeObserver(sync);
    ro.observe(h);
    sync();
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    stageRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeChapter.id]);

  const handleGyroChange = async (next: boolean) => {
    const granted = await setTiltEnabled(next);
    setGyroEnabled(granted);
  };

  const handleHapticsChange = (next: boolean) => {
    setHapticsEnabled(next);
    setHapticsOn(next);
    if (next) triggerHaptic('confirm');
  };

  const handleAudioChange = (next: boolean) => {
    setGlassAudioEnabled(next);
    setAudioOn(next);
    if (next) playGlassSound('confirm');
  };

  const handleResetOptics = () => {
    setWaterRippleEnabled(true);
    setScene3dEnabled(true);
    setAutoSyncOutfit(true);
    void handleGyroChange(true);
    setHapticsEnabled(true);
    setHapticsOn(true);
    setGlassAudioEnabled(false);
    setAudioOn(false);
  };

  const handleBrandTap = () => {
    const now = performance.now();
    if (now - brandTapRef.current < 340) {
      brandTapRef.current = 0;
      triggerHaptic('confirm');
      setXrayActive((v) => !v);
      return;
    }
    brandTapRef.current = now;
    goTo(0);
  };

  const renderScene = () => {
    switch (activeChapter.id) {
      case 'home': return <AndroidHomeScene />;
      case 'story': return <AndroidStoryScene />;
      case 'skills': return <AndroidSkillsScene />;
      case 'work': return <AndroidWorkScene />;
      case 'life': return <AndroidLifeScene />;
      case 'contact': return <AndroidContactScene onOpenPrivacy={() => setPrivacyOpen(true)} onOpenShare={() => setShareOpen(true)} />;
    }
  };

  const hintTarget =
    dragHint === 'next' ? CHAPTERS[activeIndex + 1] : dragHint === 'prev' ? CHAPTERS[activeIndex - 1] : null;

  return (
    <div className="android-shell" style={{ '--scene-light': activeChapter.lightAngle } as React.CSSProperties}>
      <header ref={headerRef} className="android-topbar">
        <button type="button" className="android-brand" onClick={handleBrandTap} aria-label="Return home. Double tap for X-Ray HUD.">
          <BrandMark size={26} />
          <span className="android-brand__text">
            <strong>DEVANSH</strong>
            <small className="tabular">{activeChapter.index} / {activeChapter.shortLabel.toUpperCase()}</small>
          </span>
        </button>

        <div className="android-top-actions">
          <button
            type="button"
            className="android-icon-pill liquid-glass"
            aria-expanded={terminalOpen}
            aria-label="Open Termux Shell"
            onClick={() => { triggerHaptic('tap'); setOpticsOpen(false); setTerminalOpen((v) => !v); }}
          >
            <TerminalIcon />
            <span>TERM</span>
          </button>

          <button
            type="button"
            className="android-icon-pill liquid-glass"
            aria-expanded={opticsOpen}
            aria-label="Open Studio Optics"
            onClick={() => { triggerHaptic('tap'); setOpticsOpen((v) => !v); }}
          >
            <OpticsIcon />
            <span>OPTICS</span>
          </button>

          <SunMoonToggle />
        </div>
      </header>

      <OpticsStudioPopover
        open={opticsOpen}
        onClose={() => setOpticsOpen(false)}
        waterRippleEnabled={waterRippleEnabled}
        onWaterChange={setWaterRippleEnabled}
        scene3dEnabled={scene3dEnabled}
        onScene3dChange={setScene3dEnabled}
        gyroEnabled={gyroEnabled}
        onGyroChange={(v) => { void handleGyroChange(v); }}
        hapticsOn={hapticsOn}
        onHapticsChange={handleHapticsChange}
        audioOn={audioOn}
        onAudioChange={handleAudioChange}
        autoSyncOutfit={autoSyncOutfit}
        onAutoSyncChange={setAutoSyncOutfit}
        deviceCaps={deviceCaps}
        canInstall={canInstall}
        isInstalled={isInstalled}
        onInstall={() => { void promptInstall(); }}
        onOpenShare={() => setShareOpen(true)}
        onResetOptics={handleResetOptics}
      />

      <main ref={stageRef} id="chapter-main" className="android-stage" tabIndex={-1} {...bindPointerHandlers}>
        <div
          className="android-stage-inner"
          style={{
            transform: dragOffsetX !== 0 ? `translate3d(${dragOffsetX.toFixed(1)}px, 0, 0)` : undefined,
            transition: dragOffsetX === 0 ? 'transform 260ms var(--ease-spring)' : 'none',
          }}
        >
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={activeChapter.id}
              className="android-motion-wrap"
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.985 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderScene()}
            </motion.div>
          </AnimatePresence>
        </div>

        {hintTarget && (
          <div className="swipe-hint-pill liquid-glass tabular" aria-hidden="true">
            {dragHint === 'next' ? `NEXT ${hintTarget.index} / ${hintTarget.shortLabel}` : `PREV ${hintTarget.index} / ${hintTarget.shortLabel}`}
          </div>
        )}
      </main>

      <FloatingLiquidDock />
      <BlueprintXrayHud active={xrayActive} onClose={() => setXrayActive(false)} />
      <TermuxDrawer open={terminalOpen} onClose={() => setTerminalOpen(false)} onOpenShare={() => setShareOpen(true)} onToggleXray={() => setXrayActive((v) => !v)} />
      <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} />
      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
