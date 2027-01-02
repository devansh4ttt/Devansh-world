import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './desktop.css';
import { BrandMark, OpticsIcon, TerminalIcon } from '../../components/icons/BrandIcons';
import { BlueprintXrayHud } from '../../components/ui/BlueprintXrayHud';
import { OpticsStudioPopover } from '../../components/ui/OpticsStudioPopover';
import { PrecisionCursor } from '../../components/ui/PrecisionCursor';
import { CHAPTERS } from '../../config/portfolioData';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { detectDeviceCapabilities, DeviceCapabilities } from '../../lib/deviceTier';
import { getGlassAudioEnabled, playGlassSound, setGlassAudioEnabled } from '../../lib/glassAudio';
import { getHapticsEnabled, setHapticsEnabled } from '../../lib/haptics';
import { getTiltEnabled, setTiltEnabled } from '../../lib/tiltSensor';
import { useCharacter } from '../../features/character/CharacterContext';
import { useSwipeDeck } from '../../features/navigation/SwipeDeckProvider';
import { SunMoonToggle } from '../../features/theme/SunMoonToggle';
import { PrivacyModal } from '../../features/legal/PrivacyModal';
import { ShareCardModal } from '../../features/share/ShareCardModal';
import { TermuxDrawer } from '../../features/terminal/TermuxDrawer';
import { DesktopHomeScene } from './scenes/DesktopHomeScene';
import { DesktopStoryScene } from './scenes/DesktopStoryScene';
import { DesktopSkillsScene } from './scenes/DesktopSkillsScene';
import { DesktopWorkScene } from './scenes/DesktopWorkScene';
import { DesktopLifeScene } from './scenes/DesktopLifeScene';
import { DesktopContactScene } from './scenes/DesktopContactScene';

export default function DesktopShell() {
  const { activeIndex, activeChapter, direction, goTo } = useSwipeDeck();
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

  const stageRef = useRef<HTMLElement>(null);
  const brandTapRef = useRef(0);

  useEffect(() => {
    setDeviceCaps(detectDeviceCapabilities());
    document.documentElement.style.setProperty('--header-h', '62px');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpticsOpen(false);
        setTerminalOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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

  const handleBrandClick = () => {
    const now = performance.now();
    if (now - brandTapRef.current < 340) {
      brandTapRef.current = 0;
      setXrayActive((v) => !v);
      return;
    }
    brandTapRef.current = now;
    goTo(0);
  };

  const renderScene = () => {
    switch (activeChapter.id) {
      case 'home': return <DesktopHomeScene />;
      case 'story': return <DesktopStoryScene />;
      case 'skills': return <DesktopSkillsScene />;
      case 'work': return <DesktopWorkScene />;
      case 'life': return <DesktopLifeScene />;
      case 'contact': return <DesktopContactScene onOpenPrivacy={() => setPrivacyOpen(true)} onOpenShare={() => setShareOpen(true)} />;
    }
  };

  return (
    <div className="desktop-shell" style={{ '--scene-light': activeChapter.lightAngle } as React.CSSProperties}>
      <PrecisionCursor />

      {/* Glass-Plate Chapter Divider Wipe on Chapter Switch */}
      <motion.div
        key={`plate-${activeChapter.id}`}
        className="d-glass-divider"
        aria-hidden="true"
        initial={{ x: direction >= 0 ? '96vw' : '-6vw', opacity: 0.78 }}
        animate={{ x: direction >= 0 ? '-8vw' : '102vw', opacity: 0 }}
        transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Persistent Left Vertical Architectural Index Rail */}
      <aside className="d-rail" aria-label="Studio navigation rail">
        <button
          type="button"
          className="d-rail__brand"
          onClick={handleBrandClick}
          aria-label="Return to Home. Double click for Blueprint X-Ray HUD."
        >
          <BrandMark size={28} />
        </button>

        <nav className="d-rail__nav" aria-label="Portfolio chapters">
          <div className="d-rail__progress-track" aria-hidden="true">
            <div
              className="d-rail__progress-fill"
              style={{ transform: `scaleY(${((activeIndex + 1) / CHAPTERS.length).toFixed(3)})` }}
            />
          </div>
          {CHAPTERS.map((chap, idx) => (
            <button
              key={chap.id}
              type="button"
              className="d-rail__btn tabular"
              aria-current={idx === activeIndex ? 'step' : undefined}
              onClick={() => goTo(idx)}
            >
              <span>{chap.index}</span>
              <span className="d-rail__tip">{chap.label.toUpperCase()}</span>
            </button>
          ))}
        </nav>

        <span className="d-rail__stamp">EDITION 2027</span>
      </aside>

      {/* Main Widescreen Studio Canvas */}
      <div className="d-main-col">
        <header className="d-topbar">
          <div className="d-breadcrumb">
            <strong>DEVANSH MISHRA</strong>
            <span aria-hidden="true">/</span>
            <span className="tabular">{activeChapter.index} · {activeChapter.label.toUpperCase()}</span>
          </div>

          <div className="d-top-controls">
            <button
              type="button"
              className="d-util-btn liquid-glass"
              aria-expanded={terminalOpen}
              onClick={() => { setOpticsOpen(false); setTerminalOpen((v) => !v); }}
            >
              <TerminalIcon />
              <span>TERM</span>
              <span className="d-kbd">Ctrl+K</span>
            </button>

            <button
              type="button"
              className="d-util-btn liquid-glass"
              aria-expanded={opticsOpen}
              onClick={() => setOpticsOpen((v) => !v)}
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

        <main ref={stageRef} id="chapter-main" className="d-stage" tabIndex={-1}>
          <div className="d-stage-inner">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeChapter.id}
                className="d-motion-shell"
                initial={{ opacity: 0, x: direction * 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -28 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                {renderScene()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <BlueprintXrayHud active={xrayActive} onClose={() => setXrayActive(false)} />
      <TermuxDrawer open={terminalOpen} onClose={() => setTerminalOpen(false)} onOpenShare={() => setShareOpen(true)} onToggleXray={() => setXrayActive((v) => !v)} />
      <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} />
      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
