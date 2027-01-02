import { lazy, Suspense } from 'react';
import { LiquidFilterMount } from './components/ui/LiquidFilterMount';
import { PreloaderCurtain } from './components/ui/PreloaderCurtain';
import { CharacterProvider } from './features/character/CharacterContext';
import { CharacterStage3D } from './features/character/CharacterStage3D';
import { SwipeDeckProvider, useSwipeDeck } from './features/navigation/SwipeDeckProvider';
import { ThemeProvider } from './features/theme/ThemeProvider';
import { PlatformSurfaceProvider, usePlatformSurface } from './platform/PlatformSurfaceContext';

const AndroidShell = lazy(() => import('./surfaces/android/AndroidShell'));
const DesktopShell = lazy(() => import('./surfaces/desktop/DesktopShell'));

function SurfaceRouter() {
  const { surface } = usePlatformSurface();
  const { activeChapter } = useSwipeDeck();

  return (
    <>
      <LiquidFilterMount />
      <a className="skip-link" href="#chapter-main">
        Skip to content
      </a>
      <div className="visually-hidden" role="status" aria-live="polite">
        Chapter {activeChapter.index} of 06: {activeChapter.label} ({surface} surface)
      </div>

      <PreloaderCurtain />
      <CharacterStage3D />

      <Suspense fallback={<div className="surface-boot-fallback" aria-hidden="true" />}>
        {surface === 'android' ? <AndroidShell /> : <DesktopShell />}
      </Suspense>
    </>
  );
}

export function App() {
  return (
    <PlatformSurfaceProvider>
      <ThemeProvider>
        <SwipeDeckProvider>
          <CharacterProvider>
            <SurfaceRouter />
          </CharacterProvider>
        </SwipeDeckProvider>
      </ThemeProvider>
    </PlatformSurfaceProvider>
  );
}
