import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { detectDeviceCapabilities, DeviceCapabilities } from '../../lib/deviceTier';
import { getCurrentTilt, subscribeTilt } from '../../lib/tiltSensor';
import { useTheme } from '../theme/ThemeProvider';
import { useSwipeDeck } from '../navigation/SwipeDeckProvider';
import { useCharacter } from './CharacterContext';

const WATER_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uRippleCenter;
  uniform float uRippleAge;
  uniform float uIsDark;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    vec2 p = vec2((uv.x - 0.5) * uAspect, uv.y - 0.5);
    vec2 c = vec2((uRippleCenter.x - 0.5) * uAspect, uRippleCenter.y - 0.5);

    float waveA = sin(p.x * 5.0 + uTime * 0.52) * cos(p.y * 4.2 - uTime * 0.40);
    float waveB = sin((p.x + p.y) * 6.4 - uTime * 0.34);

    float dist = length(p - c);
    float ringFront = uRippleAge * 1.15;
    float env = exp(-abs(dist - ringFront) * 11.0) * exp(-uRippleAge * 1.5);
    float ripple = sin((dist - ringFront) * 32.0) * env;

    float caustic = clamp((waveA * 0.5 + waveB * 0.5) * 0.5 + 0.5, 0.0, 1.0);
    float shimmer = pow(caustic, 3.2) * 0.08 + max(0.0, ripple) * 0.20;

    vec3 darkCol = vec3(0.76, 0.80, 0.88);
    vec3 lightCol = vec3(0.14, 0.16, 0.20);
    vec3 col = mix(lightCol, darkCol, uIsDark);
    float alpha = shimmer * mix(0.42, 0.82, uIsDark);

    gl_FragColor = vec4(col, alpha);
  }
`;

/* Ultra-lightweight 2D Backdrop + Gyro-Responsive CSS Halo for Budget Android (Lite Tier) */
function LiteBackdropFallback({
  isDark,
  waterEnabled,
  haloEnabled,
}: {
  isDark: boolean;
  waterEnabled: boolean;
  haloEnabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!haloEnabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return subscribeTilt((sample) => {
      const el = haloRef.current;
      if (!el) return;
      if (!sample.active) {
        el.style.transform = 'translate(-50%, -50%) rotateX(18deg) rotateY(-10deg)';
        return;
      }
      el.style.transform = `translate(calc(-50% + ${(sample.x * 16).toFixed(1)}px), calc(-50% + ${(sample.y * 10).toFixed(1)}px)) rotateX(${(18 + sample.y * 14).toFixed(1)}deg) rotateY(${(-10 + sample.x * 18).toFixed(1)}deg)`;
    });
  }, [haloEnabled]);

  useEffect(() => {
    if (!waterEnabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ripples: Array<{ x: number; y: number; born: number }> = [];
    let rafId = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const draw = (now: number) => {
      rafId = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const age = (now - r.born) / 950;
        if (age >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const radius = 14 + age * Math.min(canvas.width, canvas.height) * 0.42;
        const alpha = (1 - age) * (isDark ? 0.22 : 0.14);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(213, 219, 230, ${alpha.toFixed(3)})`
          : `rgba(30, 33, 40, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5 * (1 - age * 0.5);
        ctx.stroke();
      }

      if (ripples.length > 0) rafId = requestAnimationFrame(draw);
    };

    const onTap = (e: PointerEvent) => {
      if (ripples.length > 4) ripples.shift();
      ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() });
      if (!rafId) rafId = requestAnimationFrame(draw);
    };

    window.addEventListener('pointerdown', onTap, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onTap);
    };
  }, [isDark, waterEnabled]);

  if (!waterEnabled && !haloEnabled) return null;

  return (
    <div className="webgl-backdrop" aria-hidden="true">
      {haloEnabled && (
        <div ref={haloRef} className="lite-halo-ring">
          <span className="lite-halo-ring__inner" />
        </div>
      )}
      {waterEnabled && (
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      )}
    </div>
  );
}

function LiquidWaterPlane({ isDark }: { isDark: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const rippleOrigin = useRef(new THREE.Vector2(0.5, 0.5));
  const rippleTime = useRef(6.0);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uRippleAge: { value: 6.0 },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
      uAspect: { value: 1.0 },
    }),
    []
  );

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      rippleOrigin.current.set(
        e.clientX / Math.max(1, window.innerWidth),
        1 - e.clientY / Math.max(1, window.innerHeight)
      );
      rippleTime.current = 0;
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  useFrame((state, delta) => {
    const m = matRef.current;
    if (!m) return;
    rippleTime.current = Math.min(8.0, rippleTime.current + delta);
    m.uniforms.uTime.value = state.clock.elapsedTime;
    m.uniforms.uRippleCenter.value.copy(rippleOrigin.current);
    m.uniforms.uRippleAge.value = rippleTime.current;
    m.uniforms.uIsDark.value = THREE.MathUtils.lerp(m.uniforms.uIsDark.value, isDark ? 1.0 : 0.0, 0.08);
    m.uniforms.uAspect.value = state.viewport.width / Math.max(0.1, state.viewport.height);
  });

  return (
    <mesh position={[0, 0, -3.4]}>
      <planeGeometry args={[18, 12]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={WATER_VERTEX}
        fragmentShader={WATER_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function LiquidGlassHalo({
  isDark,
  isUltra,
  keyTint,
  rimTint,
  attenuationHex,
  chapterIndex,
}: {
  isDark: boolean;
  isUltra: boolean;
  keyTint: string;
  rimTint: string;
  attenuationHex: string;
  chapterIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const glassRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  /* Ensure unmistakable sculptural visibility in BOTH Obsidian Night & Soft Ivory Day */
  const glassSurfaceHex = isDark ? attenuationHex : '#4b5362';
  const tKey = useMemo(() => new THREE.Color(keyTint), [keyTint]);
  const tRim = useMemo(() => new THREE.Color(rimTint), [rimTint]);
  const tGlass = useMemo(() => new THREE.Color(glassSurfaceHex), [glassSurfaceHex]);

  useFrame((state, delta) => {
    if (keyRef.current) keyRef.current.color.lerp(tKey, 0.08);
    if (rimRef.current) rimRef.current.color.lerp(tRim, 0.08);
    if (glassRef.current && !isUltra) glassRef.current.color.lerp(tGlass, 0.08);

    if (groupRef.current) {
      const tilt = getCurrentTilt();
      const targetX = (tilt.active ? tilt.y * 0.28 : state.pointer.y * 0.18) + chapterIndex * 0.08;
      groupRef.current.rotation.y += delta * 0.14 + (tilt.active ? tilt.x * delta * 0.45 : 0);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.06);
      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        tilt.active ? tilt.x * 0.22 : 0,
        0.06
      );
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.65) * 0.12;
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.36 : 0.72} />
      <directionalLight ref={keyRef} position={[-6, 8, 6]} intensity={isDark ? 1.35 : 1.55} color={keyTint} />
      <directionalLight ref={rimRef} position={[6, -3, -5]} intensity={isDark ? 0.72 : 0.68} color={rimTint} />

      <group ref={groupRef} position={[0, 0.1, -1.8]}>
        <mesh rotation={[0.42, 0.2, 0.12]}>
          <torusGeometry args={[2.22, 0.14, isUltra ? 24 : 16, isUltra ? 92 : 56]} />
          {isUltra ? (
            <meshPhysicalMaterial
              ref={glassRef}
              transmission={0.95}
              ior={1.52}
              thickness={0.85}
              roughness={0.04}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.03}
              iridescence={0.28}
              iridescenceIOR={1.3}
              iridescenceThicknessRange={[110, 400]}
              reflectivity={0.95}
              attenuationColor={isDark ? attenuationHex : '#697282'}
              attenuationDistance={isDark ? 2.5 : 1.45}
            />
          ) : (
            <meshPhysicalMaterial
              ref={glassRef}
              color={glassSurfaceHex}
              transparent
              opacity={isDark ? 0.38 : 0.42}
              roughness={0.08}
              metalness={0.24}
              clearcoat={1}
              clearcoatRoughness={0.05}
              iridescence={0.32}
              iridescenceIOR={1.35}
              reflectivity={0.92}
            />
          )}
        </mesh>

        <mesh rotation={[-0.68, 0.45, 0.25]}>
          <torusGeometry args={[1.66, 0.026, 12, isUltra ? 80 : 48]} />
          <meshStandardMaterial
            color={isDark ? '#c4ccd9' : '#242832'}
            roughness={0.2}
            metalness={0.88}
          />
        </mesh>
      </group>
    </>
  );
}

export function CharacterStage3D() {
  const { theme } = useTheme();
  const { activeIndex } = useSwipeDeck();
  const { outfit, scene3dEnabled, waterRippleEnabled } = useCharacter();
  const [caps, setCaps] = useState<DeviceCapabilities | null>(null);
  const [hidden, setHidden] = useState(false);
  const [lost, setLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const canvasCleanupRef = useRef<(() => void) | null>(null);
  const intentionalUnmountRef = useRef(false);

  useEffect(() => {
    setCaps(detectDeviceCapabilities());
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      intentionalUnmountRef.current = true;
      canvasCleanupRef.current?.();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  /* If WebGL context was ever lost externally, toggling 3D Halo back ON cleanly recovers it */
  useEffect(() => {
    if (scene3dEnabled && lost) {
      setLost(false);
      setCanvasKey((k) => k + 1);
    }
  }, [scene3dEnabled, lost]);

  const anyStageActive = scene3dEnabled || waterRippleEnabled;

  useEffect(() => {
    if (!anyStageActive) {
      intentionalUnmountRef.current = true;
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    } else {
      intentionalUnmountRef.current = false;
    }
  }, [anyStageActive]);

  if (!caps || !anyStageActive) return null;

  const isDark = theme === 'dark';

  if (caps.tier === 'lite' || lost) {
    return (
      <LiteBackdropFallback
        isDark={isDark}
        waterEnabled={waterRippleEnabled}
        haloEnabled={scene3dEnabled}
      />
    );
  }

  const attenuation = isDark ? outfit.glassAttenuationDark : outfit.glassAttenuationLight;
  const isUltra = caps.tier === 'ultra';

  return (
    <div className="webgl-backdrop" aria-hidden="true">
      <ErrorBoundary
        fallback={
          <LiteBackdropFallback
            isDark={isDark}
            waterEnabled={waterRippleEnabled}
            haloEnabled={scene3dEnabled}
          />
        }
      >
        <Canvas
          key={canvasKey}
          frameloop={hidden ? 'demand' : 'always'}
          camera={{ position: [0, 0, 6.6], fov: 42 }}
          dpr={[1, caps.maxDpr]}
          gl={{
            antialias: isUltra,
            alpha: true,
            powerPreference: isUltra ? 'high-performance' : 'default',
          }}
          onCreated={({ gl }) => {
            canvasCleanupRef.current?.();
            const dom = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              /* Ignore synthetic context loss triggered by intentional React unmount */
              if (!intentionalUnmountRef.current) setLost(true);
            };
            const onRestored = () => setLost(false);
            dom.addEventListener('webglcontextlost', onLost);
            dom.addEventListener('webglcontextrestored', onRestored);
            canvasCleanupRef.current = () => {
              dom.removeEventListener('webglcontextlost', onLost);
              dom.removeEventListener('webglcontextrestored', onRestored);
            };
          }}
        >
          <Suspense fallback={null}>
            <Environment resolution={isUltra ? 256 : 128}>
              <Lightformer form="rect" intensity={isDark ? 2.4 : 3.2} color="#ffffff" scale={[10, 6, 1]} position={[-5, 6, 5]} target={[0, 0, 0]} />
              <Lightformer form="ring" intensity={isDark ? 1.5 : 1.9} color={outfit.rimLightTint} scale={6} position={[6, -2, -5]} target={[0, 0, 0]} />
              <Lightformer form="rect" intensity={isDark ? 1.2 : 1.5} color="#d8e0ec" scale={[8, 4, 1]} position={[0, 8, -4]} target={[0, 0, 0]} />
            </Environment>

            {waterRippleEnabled && <LiquidWaterPlane isDark={isDark} />}

            {scene3dEnabled && (
              <LiquidGlassHalo
                isDark={isDark}
                isUltra={isUltra}
                keyTint={outfit.keyLightTint}
                rimTint={outfit.rimLightTint}
                attenuationHex={attenuation}
                chapterIndex={activeIndex}
              />
            )}
          </Suspense>
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}
