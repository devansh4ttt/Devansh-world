import { AnimatePresence, motion } from 'framer-motion';
import { DeviceCapabilities } from '../../lib/deviceTier';
import { triggerHaptic } from '../../lib/haptics';
import { SurfaceOverride, usePlatformSurface } from '../../platform/PlatformSurfaceContext';
import { HoldConfirmButton } from './HoldConfirmButton';
import { LiquidSegmented } from './LiquidSegmented';
import { LiquidSwitch } from './LiquidSwitch';

const SURFACE_OPTIONS: Array<{ id: SurfaceOverride; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'android', label: 'Android' },
  { id: 'desktop', label: 'Web' },
];

interface OpticsStudioPopoverProps {
  open: boolean;
  onClose: () => void;
  waterRippleEnabled: boolean;
  onWaterChange: (v: boolean) => void;
  scene3dEnabled: boolean;
  onScene3dChange: (v: boolean) => void;
  gyroEnabled: boolean;
  onGyroChange: (v: boolean) => void;
  hapticsOn: boolean;
  onHapticsChange: (v: boolean) => void;
  audioOn: boolean;
  onAudioChange: (v: boolean) => void;
  autoSyncOutfit: boolean;
  onAutoSyncChange: (v: boolean) => void;
  deviceCaps: DeviceCapabilities | null;
  canInstall: boolean;
  isInstalled: boolean;
  onInstall: () => void;
  onOpenShare: () => void;
  onResetOptics: () => void;
}

export function OpticsStudioPopover({
  open,
  onClose,
  waterRippleEnabled,
  onWaterChange,
  scene3dEnabled,
  onScene3dChange,
  gyroEnabled,
  onGyroChange,
  hapticsOn,
  onHapticsChange,
  audioOn,
  onAudioChange,
  autoSyncOutfit,
  onAutoSyncChange,
  deviceCaps,
  canInstall,
  isInstalled,
  onInstall,
  onOpenShare,
  onResetOptics,
}: OpticsStudioPopoverProps) {
  const { surface, override, ratioClass, setOverride } = usePlatformSurface();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="optics-popover liquid-glass liquid-glass--bezel"
          initial={{ opacity: 0, scale: 0.95, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -4 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          data-no-swipe="true"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="optics-popover__title">STUDIO OPTICS</span>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 0,
                fontSize: '0.72rem',
                fontFamily: 'var(--font-mono)',
                cursor: 'pointer',
                color: 'var(--ink-secondary)',
              }}
            >
              DONE
            </button>
          </div>

          <div className="optics-surface-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="optics-popover__title">SURFACE ENGINE</span>
              <span className="optics-popover__title tabular">{surface.toUpperCase()}</span>
            </div>
            <LiquidSegmented
              options={SURFACE_OPTIONS}
              activeId={override}
              onSelect={(id) => {
                triggerHaptic('confirm');
                setOverride(id as SurfaceOverride);
              }}
              ariaLabel="Switch interface between Auto, Android App, and Desktop Web"
            />
          </div>

          <LiquidSwitch id="sw-water" label="Water Ripples" checked={waterRippleEnabled} onChange={onWaterChange} />
          <LiquidSwitch id="sw-glass" label="3D Glass Halo" checked={scene3dEnabled} onChange={onScene3dChange} />
          <LiquidSwitch id="sw-gyro" label="Gyro Tilt" checked={gyroEnabled} onChange={onGyroChange} />
          <LiquidSwitch id="sw-haptics" label="Haptics" checked={hapticsOn} onChange={onHapticsChange} />
          <LiquidSwitch id="sw-audio" label="Glass Audio" checked={audioOn} onChange={onAudioChange} />
          <LiquidSwitch id="sw-sync" label="Auto Outfit" checked={autoSyncOutfit} onChange={onAutoSyncChange} />

          {deviceCaps && (
            <div className="optics-diagnostics tabular" aria-label="Hardware and ratio tier">
              <span>{ratioClass.toUpperCase()}</span>
              <span>{deviceCaps.tier.toUpperCase()}</span>
            </div>
          )}

          <div className="optics-pwa-footer" style={{ display: 'grid', gap: '8px' }}>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              style={{ width: '100%' }}
              onClick={() => {
                triggerHaptic('tap');
                onClose();
                onOpenShare();
              }}
            >
              Open QR Share Card
            </button>
            <HoldConfirmButton
              label="Hold: Reset Optics"
              holdingLabel="Resetting..."
              doneLabel="Optics Reset"
              className="btn btn--ghost btn--sm hold-full"
              onConfirm={onResetOptics}
            />
          </div>

          {(canInstall || isInstalled) && (
            <div className="optics-pwa-footer">
              {canInstall ? (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  style={{ width: '100%' }}
                  onClick={onInstall}
                >
                  Install Offline App
                </button>
              ) : (
                <span className="optics-pwa-badge">OFFLINE APP INSTALLED</span>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
