import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CHAPTERS, OUTFITS, PROFILE, PROJECTS, SKILLS } from '../../config/portfolioData';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { detectDeviceCapabilities } from '../../lib/deviceTier';
import { triggerHaptic } from '../../lib/haptics';
import { auditPassword } from '../../lib/passwordAudit';
import {
  AesGcmResult,
  decryptAesGcm,
  encryptAesGcm,
  isWebCryptoAvailable,
  sha256Hex,
} from '../../lib/webCryptoDemo';
import { useCharacter } from '../character/CharacterContext';
import { useSwipeDeck } from '../navigation/SwipeDeckProvider';
import { useTheme } from '../theme/ThemeProvider';

interface TermuxDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenShare: () => void;
  onToggleXray: () => void;
}

interface LogEntry {
  id: number;
  kind: 'cmd' | 'out' | 'accent' | 'error';
  text: string;
}

const QUICK_COMMANDS = [
  { label: 'neofetch', cmd: 'neofetch' },
  { label: 'audit', cmd: 'audit Dev@2027#Edge!' },
  { label: 'encrypt', cmd: 'encrypt Hello from Android Termux' },
  { label: 'decrypt', cmd: 'decrypt' },
  { label: 'github', cmd: 'github' },
  { label: 'ping', cmd: 'ping' },
  { label: 'xray', cmd: 'xray' },
  { label: 'help', cmd: 'help' },
];

const INITIAL_LOGS: LogEntry[] = [
  {
    id: 1,
    kind: 'accent',
    text: 'Welcome to Termux (devansh@android-edge) · Web Crypto, Entropy Audit & Edge Shell',
  },
  {
    id: 2,
    kind: 'out',
    text: 'Tap a quick chip, type "help", or swipe right on any output row to copy it.',
  },
];

function SwipeCopyRow({ entry }: { entry: LogEntry }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, dx: 0, axis: 'none' as 'none' | 'x' | 'y' });

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(entry.text);
      triggerHaptic('confirm');
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        setRevealed(false);
      }, 800);
    } catch {
      setRevealed(false);
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, dx: 0, axis: 'none' };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = rowRef.current;
    if (!d.active || !el) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.axis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
      if (d.axis === 'x') el.dataset.dragging = 'true';
    }
    if (d.axis !== 'x') return;

    const clamped = Math.max(0, Math.min(76, dx));
    d.dx = clamped;
    el.style.transform = `translate3d(${clamped.toFixed(1)}px, 0, 0)`;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = rowRef.current;
    if (!d.active || !el) return;
    const dx = d.dx;
    const wasX = d.axis === 'x';
    d.active = false;
    d.axis = 'none';
    el.dataset.dragging = 'false';
    el.style.transform = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);

    if (wasX && dx > 42) {
      triggerHaptic('scrub');
      setRevealed(true);
    } else if (wasX && dx < 12) {
      setRevealed(false);
    }
  };

  return (
    <div className="termux-row-wrap" data-revealed={revealed ? 'true' : 'false'}>
      <button
        type="button"
        className="termux-copy-reveal"
        onClick={() => {
          void copyText();
        }}
        aria-label="Copy output line"
      >
        {copied ? 'OK' : 'COPY'}
      </button>
      <div
        ref={rowRef}
        className="termux-row-fg"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <pre className={`termux-line termux-line--${entry.kind}`}>{entry.text}</pre>
      </div>
    </div>
  );
}

export function TermuxDrawer({ open, onClose, onOpenShare, onToggleXray }: TermuxDrawerProps) {
  const { theme, setThemeMode } = useTheme();
  const { activeChapter, goTo } = useSwipeDeck();
  const { outfit, setOutfitById } = useCharacter();

  const [logs, setLogs] = useState<LogEntry[]>(INITIAL_LOGS);
  const [input, setInput] = useState('');
  const [lastCipher, setLastCipher] = useState<AesGcmResult | null>(null);
  const [busy, setBusy] = useState(false);

  const nextIdRef = useRef(10);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef({ active: false, startY: 0, dy: 0 });

  useLiquidSheen(sheetRef);

  const appendLogs = (items: Array<Omit<LogEntry, 'id'>>) => {
    setLogs((prev) => {
      const stamped = items.map((item) => ({ ...item, id: ++nextIdRef.current }));
      const combined = [...prev, ...stamped];
      return combined.length > 60 ? combined.slice(combined.length - 60) : combined;
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [logs, open]);

  const runCommand = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || busy) return;

    triggerHaptic('tap');
    appendLogs([{ kind: 'cmd', text: `~ $ ${trimmed}` }]);
    setInput('');

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const argStr = trimmed.slice(parts[0].length).trim();

    if (cmd === 'clear' || cmd === 'cls') {
      setLogs([]);
      return;
    }

    if (cmd === 'exit' || cmd === 'quit') {
      onClose();
      return;
    }

    if (cmd === 'share' || cmd === 'qr') {
      onClose();
      onOpenShare();
      return;
    }

    if (cmd === 'xray' || cmd === 'blueprint') {
      onToggleXray();
      triggerHaptic('confirm');
      appendLogs([{ kind: 'accent', text: 'Toggled Architectural Blueprint X-Ray HUD.' }]);
      return;
    }

    if (cmd === 'audit') {
      const target = argStr || 'Dev@2027#Edge!';
      const rep = auditPassword(target);
      triggerHaptic('confirm');
      const flagLines = rep.flags.length > 0 ? rep.flags.map((f) => `  ! ${f}`).join('\n') : '  + Zero weak patterns detected';
      appendLogs([
        {
          kind: 'accent',
          text: `[Offline Password Audit · ${rep.rating} · 0 network calls]`,
        },
        {
          kind: 'out',
          text: [
            `Length        : ${rep.length} chars (Pool: ${rep.poolSize})`,
            `Shannon Bits  : ${rep.shannonBits} bits`,
            `Keyspace Bits : ${rep.keyspaceBits} bits`,
            `GPU Crack Est : ${rep.crackEstimate} @ 10B guesses/s`,
            flagLines,
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'help') {
      appendLogs([
        {
          kind: 'out',
          text: [
            'Available commands:',
            '  whoami                  Show verified profile dossier',
            '  neofetch                Inspect live device tier & studio state',
            '  audit <password>        Offline Shannon entropy & crack-time audit',
            '  encrypt <text>          Run live Web Crypto AES-256-GCM encryption',
            '  decrypt                 Decrypt & verify last encrypted payload',
            '  hash <text>             Compute native SHA-256 digest',
            '  github                  Fetch live public repos via Cloudflare Edge API',
            '  ping                    Check live Cloudflare Worker edge datacenter',
            '  xray                    Toggle Blueprint X-Ray & live FPS HUD',
            '  ls projects | skills    List featured builds or core stack',
            '  outfit <name>           Switch look (formal|ivory|street|dev|tech)',
            '  go <chapter>            Jump to (home|story|skills|work|life|contact)',
            '  theme [dark|light]      Switch Obsidian Night / Soft Ivory mode',
            '  share | qr              Open scannable client QR Share Card',
            '  clear | exit            Clear terminal or close drawer',
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'whoami') {
      appendLogs([
        {
          kind: 'accent',
          text: `${PROFILE.name} (${PROFILE.age}) · ${PROFILE.grade}`,
        },
        {
          kind: 'out',
          text: [
            `School   : ${PROFILE.school}`,
            `Base     : ${PROFILE.location}`,
            'Track    : Ethical Hacking & Edge Web Engineering',
            `GitHub   : ${PROFILE.githubUrl}`,
            `Contact  : ${PROFILE.email}`,
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'neofetch') {
      const caps = detectDeviceCapabilities();
      const standalone = window.matchMedia('(display-mode: standalone)').matches;
      appendLogs([
        {
          kind: 'accent',
          text: [
            '  ____  ___   devansh@web0studio',
            ' |  _ \\|_ _|  ------------------------',
            ` | | | || |   Tier    : ${caps.tier.toUpperCase()} (DPR <= ${caps.maxDpr})`,
            ` | |_| || |   OS/Env  : ${caps.isAndroid ? 'Android Mobile' : caps.isTouch ? 'Touch Device' : 'Desktop'} · ${standalone ? 'PWA App' : 'Browser'}`,
            ` |____/|___|  Scene   : ${activeChapter.index} ${activeChapter.label} (${theme.toUpperCase()})`,
            `              Outfit  : ${outfit.name} [${outfit.paletteCode}]`,
            `              Crypto  : ${isWebCryptoAvailable() ? 'Web Crypto AES-256-GCM Ready' : 'Unavailable'}`,
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'ping') {
      setBusy(true);
      const t0 = performance.now();
      try {
        const res = await fetch('./api/health', { headers: { Accept: 'application/json' } });
        const ms = Math.round(performance.now() - t0);
        if (!res.ok) throw new Error('Edge endpoint unavailable locally');
        const data = (await res.json()) as { edge?: string; version?: string };
        triggerHaptic('confirm');
        appendLogs([
          {
            kind: 'accent',
            text: `PONG from Cloudflare Edge [${data.edge || 'GLOBAL'}] in ${ms}ms (v${data.version || '5.1'})`,
          },
        ]);
      } catch {
        appendLogs([
          {
            kind: 'out',
            text: 'Offline / static mode detected. Live edge ping activates once deployed on Cloudflare Workers.',
          },
        ]);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (cmd === 'github') {
      setBusy(true);
      try {
        const res = await fetch('./api/github', { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('GitHub edge API unavailable');
        const data = (await res.json()) as {
          ok?: boolean;
          publicRepos?: number;
          edgeColo?: string;
          latestRepos?: Array<{ name: string; language: string; stars: number }>;
        };
        if (!data.ok) {
          appendLogs([
            {
              kind: 'out',
              text: `GitHub cache warming up. Browse repos directly: ${PROFILE.githubUrl}`,
            },
          ]);
          return;
        }
        triggerHaptic('confirm');
        const repoLines = (data.latestRepos || []).map(
          (r) => `  • ${r.name.padEnd(20, ' ')} [${r.language}] ★${r.stars}`
        );
        appendLogs([
          {
            kind: 'accent',
            text: `GitHub @${PROFILE.githubHandle} · ${data.publicRepos ?? 0} Public Repos (Edge: ${data.edgeColo || 'GLOBAL'})`,
          },
          { kind: 'out', text: repoLines.join('\n') || PROFILE.githubUrl },
        ]);
      } catch {
        appendLogs([
          {
            kind: 'out',
            text: `Offline mode. Public GitHub profile: ${PROFILE.githubUrl}`,
          },
        ]);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (cmd === 'ls' || cmd === 'projects') {
      const lines = PROJECTS.map(
        (p, i) => `  0${i + 1}  ${p.name.padEnd(23, ' ')} [${p.year}]  ${p.category}`
      );
      appendLogs([{ kind: 'out', text: lines.join('\n') }]);
      return;
    }

    if (cmd === 'skills') {
      const lines = SKILLS.map((s) => `  • ${s.name.padEnd(12, ' ')} (${s.domain}) -> ${s.usedIn.join(', ')}`);
      appendLogs([{ kind: 'out', text: lines.join('\n') }]);
      return;
    }

    if (cmd === 'go' || cmd === 'cd') {
      const target = argStr.toLowerCase();
      const idx = CHAPTERS.findIndex(
        (c) => c.id === target || c.shortLabel.toLowerCase() === target || c.label.toLowerCase() === target
      );
      if (idx === -1) {
        appendLogs([
          {
            kind: 'error',
            text: `Unknown chapter "${argStr}". Try: home, story, skills, work, life, contact`,
          },
        ]);
        return;
      }
      goTo(idx);
      triggerHaptic('confirm');
      appendLogs([{ kind: 'accent', text: `Switched chapter -> ${CHAPTERS[idx].index} / ${CHAPTERS[idx].label}` }]);
      return;
    }

    if (cmd === 'outfit') {
      const q = argStr.toLowerCase();
      const match = OUTFITS.find(
        (o) =>
          o.shortLabel.toLowerCase() === q ||
          o.id.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q)
      );
      if (!q || !match) {
        appendLogs([
          {
            kind: 'error',
            text: 'Usage: outfit <formal | ivory | street | dev | tech>',
          },
        ]);
        return;
      }
      setOutfitById(match.id, true);
      triggerHaptic('confirm');
      appendLogs([{ kind: 'accent', text: `Lookbook locked -> ${match.name} [${match.paletteCode}]` }]);
      return;
    }

    if (cmd === 'theme') {
      const next =
        argStr.toLowerCase() === 'light'
          ? 'light'
          : argStr.toLowerCase() === 'dark'
            ? 'dark'
            : theme === 'dark'
              ? 'light'
              : 'dark';
      setThemeMode(next);
      triggerHaptic('confirm');
      appendLogs([{ kind: 'accent', text: `Theme switched -> ${next === 'dark' ? 'Obsidian Night' : 'Soft Ivory Day'}` }]);
      return;
    }

    if (cmd === 'encrypt') {
      const msg = argStr || 'Devansh Mishra :: Zero-Trust Browser Crypto';
      setBusy(true);
      try {
        const res = await encryptAesGcm(msg);
        setLastCipher(res);
        triggerHaptic('confirm');
        appendLogs([
          {
            kind: 'accent',
            text: `[Web Crypto ${res.algorithm} · ${res.byteLength} bytes authenticated]`,
          },
          {
            kind: 'out',
            text: [
              `KEY (256b): ${res.keyHex.slice(0, 32)}...`,
              `IV  (96b) : ${res.ivHex}`,
              `CIPHER    : ${res.ciphertextB64}`,
              'Swipe right on this row to COPY, or run "decrypt" to verify tag.',
            ].join('\n'),
          },
        ]);
      } catch (err) {
        appendLogs([{ kind: 'error', text: err instanceof Error ? err.message : 'Encryption failed.' }]);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (cmd === 'decrypt') {
      setBusy(true);
      try {
        let keyHex = lastCipher?.keyHex || '';
        let ivHex = lastCipher?.ivHex || '';
        let cipherB64 = lastCipher?.ciphertextB64 || '';

        if (parts.length >= 4) {
          keyHex = parts[1];
          ivHex = parts[2];
          cipherB64 = parts[3];
        }

        if (!keyHex || !ivHex || !cipherB64) {
          appendLogs([{ kind: 'error', text: 'Nothing encrypted yet. Run "encrypt <message>" first.' }]);
          return;
        }

        const recovered = await decryptAesGcm(keyHex, ivHex, cipherB64);
        triggerHaptic('confirm');
        appendLogs([
          { kind: 'accent', text: '[GCM Auth Tag Verified · Decryption OK]' },
          { kind: 'out', text: `PLAINTEXT : ${recovered}` },
        ]);
      } catch {
        appendLogs([{ kind: 'error', text: 'Decryption failed: invalid key, IV, or tampered ciphertext.' }]);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (cmd === 'hash' || cmd === 'sha256') {
      const msg = argStr || PROFILE.name;
      setBusy(true);
      try {
        const digest = await sha256Hex(msg);
        triggerHaptic('confirm');
        appendLogs([
          { kind: 'accent', text: '[SHA-256 Digest]' },
          { kind: 'out', text: digest },
        ]);
      } catch (err) {
        appendLogs([{ kind: 'error', text: err instanceof Error ? err.message : 'Hash failed.' }]);
      } finally {
        setBusy(false);
      }
      return;
    }

    appendLogs([
      {
        kind: 'error',
        text: `bash: ${cmd}: command not found. Type "help" for available commands.`,
      },
    ]);
  };

  /* Drag grabber down to dismiss on Android */
  const onSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, .termux-output, .termux-chips')) return;
    dragRef.current = { active: true, startY: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !sheetRef.current) return;
    const dy = Math.max(0, e.clientY - dragRef.current.startY);
    dragRef.current.dy = dy;
    sheetRef.current.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
  };

  const onSheetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !sheetRef.current) return;
    const dy = dragRef.current.dy;
    dragRef.current.active = false;
    sheetRef.current.style.transform = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (dy > 76) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="outfit-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          data-no-swipe="true"
        >
          <motion.section
            ref={sheetRef}
            className="termux-sheet liquid-glass liquid-glass--bezel"
            role="dialog"
            aria-modal="true"
            aria-label="Interactive Termux and Web Crypto terminal"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onPointerDown={onSheetPointerDown}
            onPointerMove={onSheetPointerMove}
            onPointerUp={onSheetPointerUp}
            onPointerCancel={onSheetPointerUp}
          >
            <div className="outfit-sheet__grabber" aria-hidden="true" />

            <div className="termux-head">
              <div>
                <p className="scene-kicker tabular">TERMUX SHELL · CRYPTO, AUDIT &amp; EDGE</p>
                <strong className="termux-title">devansh@android-edge:~</strong>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
                Close
              </button>
            </div>

            <div className="termux-chips" role="group" aria-label="Quick terminal commands">
              {QUICK_COMMANDS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className="termux-chip"
                  disabled={busy}
                  onClick={() => {
                    void runCommand(q.cmd);
                  }}
                >
                  {q.label}
                </button>
              ))}
            </div>

            <div ref={scrollRef} className="termux-output" aria-live="polite">
              {logs.map((entry) => (
                <SwipeCopyRow key={entry.id} entry={entry} />
              ))}
            </div>

            <form
              className="termux-form"
              onSubmit={(e) => {
                e.preventDefault();
                void runCommand(input);
              }}
            >
              <span className="termux-prompt" aria-hidden="true">
                ~ $
              </span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type command (e.g. audit mypass, encrypt, xray)"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-label="Terminal command input"
              />
              <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
                Run
              </button>
            </form>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
