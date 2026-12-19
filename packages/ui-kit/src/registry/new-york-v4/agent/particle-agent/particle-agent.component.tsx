/** @category Particle Agent */
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { mergeOptions, observeTheme, resolveShaderColor, THEME_TOKENS } from '../../layout/shader-surface';
import { createFigure, HALO_STYLES, type FigureEngine, type Rgb } from './particle-agent.engine';
import { resolveExpression } from './particle-agent.expression';
import { resolveFace } from './particle-agent.face';
import { resolveMorphology } from './particle-agent.morphologies';
import styles from './particle-agent.module.css';
import { PARTICLE_AGENT_DEFAULTS, PARTICLE_AGENT_PRESETS } from './particle-agent.presets';
import { stateDefinition } from './particle-agent.states';
import type {
  ParticleAgentHandle,
  ParticleAgentProps,
  ParticleAgentSettings,
  PointerState,
} from './particle-agent.types';
import { useReducedMotion } from './use-reduced-motion';

/** Hauteur, en unités de forme, de la boîte de la figure : le buste fait environ 2,1. */
const UNITS_PER_SLOT = 2.25;
const SETTING_KEYS = Object.keys(PARTICLE_AGENT_DEFAULTS) as Array<keyof ParticleAgentSettings>;

/**
 * Une figure faite de particules, sans visage ou avec, qui montre ce que fait un agent IA : il écoute, réfléchit,
 * lit, parle, attend…
 *
 * C'est un composant AUTONOME : WebGL pur, aucune bibliothèque 3D, aucune donnée figée, des couleurs prises au thème.
 * Il se pose partout : dans un panneau, sur une page, ou dans le fond du système (`fixed inset-0` et
 * `pointerScope="window"`). Sa taille est celle de son conteneur.
 *
 * @example
 * <ParticleAgent state="thinking" preset="companion" className="h-[600px]" />
 */
export const ParticleAgent = forwardRef<ParticleAgentHandle, ParticleAgentProps>(function ParticleAgent(props, ref) {
  const {
    state = 'idle',
    preset,
    level,
    mouth,
    rig,
    paused = false,
    motion,
    label,
    onError,
    className,
    style,
    ...rest
  } = props;

  const overrides: Partial<ParticleAgentSettings> = {};
  for (const key of SETTING_KEYS) if (key in rest) (overrides as Record<string, unknown>)[key] = rest[key];
  const settings = mergeOptions<ParticleAgentSettings>(
    PARTICLE_AGENT_DEFAULTS,
    preset ? PARTICLE_AGENT_PRESETS[preset] : undefined,
    overrides,
  );

  const morphology = useMemo(() => resolveMorphology(settings.morphology), [JSON.stringify(settings.morphology)]); // eslint-disable-line react-hooks/exhaustive-deps
  const faceStyle = useMemo(() => resolveFace(settings.face), [JSON.stringify(settings.face)]); // eslint-disable-line react-hooks/exhaustive-deps
  const expression = resolveExpression(settings.mood, state, settings.expression);
  const expressionKey = JSON.stringify(expression);
  const follows = settings.followCursor === 'always' || (!!settings.followCursor && !!stateDefinition(state).follows);

  const host = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const engine = useRef<FigureEngine | null>(null);
  const pointer = useRef<PointerState>({ x: 0, y: 0, on: false });
  const loudness = useRef(0);
  const reducedBySystem = useReducedMotion();
  const reduced = motion === 'reduced' || reducedBySystem;
  // Le contexte WebGL n'existe que tant que la figure est à l'écran : les navigateurs en limitent le nombre (~16).
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  const [epoch, setEpoch] = useState(0);

  // Dernières valeurs, lues par les observateurs sans les recréer.
  const latest = useRef({ settings, morphology, faceStyle, mouth, rig, onError, follows });
  latest.current = { settings, morphology, faceStyle, mouth, rig, onError, follows };

  useImperativeHandle(
    ref,
    () => ({
      ripple: (strength = 1) => engine.current?.ripple(strength),
      pulse: () => engine.current?.pulse(),
    }),
    [],
  );

  useEffect(() => {
    const el = host.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting), {
      rootMargin: '100px',
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const measure = useRef<() => void>();

  useEffect(() => {
    const el = host.current;
    const slot = mount.current;
    if (!el || !slot || !inView) return;

    const colors = (): [Rgb, Rgb] => [
      resolveShaderColor(latest.current.settings.ink ?? THEME_TOKENS.foreground, el),
      resolveShaderColor(latest.current.settings.accent ?? THEME_TOKENS.primary, el),
    ];

    // Un canvas neuf à chaque montage : un contexte libéré ne se réutilise pas (StrictMode compris).
    const canvas = document.createElement('canvas');
    canvas.className = styles.canvas;
    canvas.setAttribute('aria-hidden', 'true');
    const [ink, accent] = colors();
    const figure = createFigure(canvas, {
      reduced,
      pointer,
      level: loudness,
      mouth: latest.current.mouth,
      rig: latest.current.rig,
      density: latest.current.settings.density,
      morphology: latest.current.morphology,
      face: latest.current.faceStyle,
      ink,
      accent,
    });
    if (!figure) {
      latest.current.onError?.('WebGL indisponible');
      return;
    }
    slot.appendChild(canvas);
    engine.current = figure;

    measure.current = () => {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const { scale, anchor } = latest.current.settings;
      const byHeight = (box.height * scale) / UNITS_PER_SLOT;
      // Aussi limitée par la largeur : dans une boîte étroite, la figure ne doit pas sortir par les épaules.
      const byWidth = (box.width * 0.96) / (2 * latest.current.morphology.shoulderWidth * 1.1);
      figure.setFrame(box.width, box.height, box.width * anchor.x, box.height * anchor.y, Math.min(byHeight, byWidth));
    };
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure.current?.());
    resize?.observe(el);
    measure.current();

    const stopTheme = observeTheme(el, () => {
      const [nextInk, nextAccent] = colors();
      figure.setColors(nextInk, nextAccent);
    });
    setEpoch((value) => value + 1);

    return () => {
      stopTheme();
      resize?.disconnect();
      figure.destroy();
      canvas.remove();
      engine.current = null;
      measure.current = undefined;
    };
    // `ink` et `accent` sont relus par l'observateur de thème ; ils ont leur propre effet plus bas.
  }, [inView, reduced, settings.density]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    engine.current?.setLook(morphology, faceStyle);
    measure.current?.();
  }, [epoch, morphology, faceStyle]);

  useEffect(() => {
    engine.current?.setState(state);
  }, [epoch, state]);

  useEffect(() => {
    engine.current?.setExpression(expression);
  }, [epoch, expressionKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const figure = engine.current;
    const el = host.current;
    if (!figure || !el) return;
    figure.setHaloStyle(Math.max(0, HALO_STYLES.indexOf(settings.haloStyle)));
    figure.setSpeed(settings.speed);
    figure.setGrain(settings.grain, settings.intensity);
    figure.setPaused(paused);
    figure.setColors(
      resolveShaderColor(settings.ink ?? THEME_TOKENS.foreground, el),
      resolveShaderColor(settings.accent ?? THEME_TOKENS.primary, el),
    );
  }, [
    epoch,
    settings.haloStyle,
    settings.speed,
    settings.grain,
    settings.intensity,
    settings.ink,
    settings.accent,
    paused,
  ]);

  useEffect(() => {
    measure.current?.();
  }, [settings.scale, settings.anchor.x, settings.anchor.y, morphology]);

  // Le pointeur : sur le composant, ou sur toute la fenêtre pour une figure posée dans un fond de page.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const scope: HTMLElement | Window = settings.pointerScope === 'window' ? window : el;
    const onMove = (event: Event) => {
      const e = event as PointerEvent;
      if (e.pointerType === 'touch') return;
      pointer.current = { x: e.clientX, y: e.clientY, on: latest.current.follows };
    };
    const onLeave = () => {
      pointer.current = { ...pointer.current, on: false };
    };
    scope.addEventListener('pointermove', onMove);
    (scope === window ? document.documentElement : el).addEventListener('pointerleave', onLeave);
    return () => {
      scope.removeEventListener('pointermove', onMove);
      (scope === window ? document.documentElement : el).removeEventListener('pointerleave', onLeave);
    };
  }, [settings.pointerScope]);

  useEffect(() => {
    if (!follows) pointer.current = { ...pointer.current, on: false };
  }, [follows]);

  // Le volume : celui de l'appelant, ou une voix inventée de syllabes dans des phrases.
  useEffect(() => {
    if (state !== 'voice') {
      loudness.current = 0;
      return;
    }
    if (level !== undefined) {
      loudness.current = level;
      return;
    }
    let raf = 0;
    const origin = performance.now();
    const tick = (now: number) => {
      const t = (now - origin) / 1000;
      const phrase = Math.max(0, Math.sin(t * 1.3)) ** 0.4;
      const syllable = 0.5 + 0.5 * Math.sin(t * 17 + Math.sin(t * 5.3) * 2);
      loudness.current = 0.12 + 0.55 * phrase * syllable;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, level]);

  return (
    <div
      ref={host}
      className={classNames(styles.root, !className && styles.defaultSize, className)}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-state={state}
      data-mood={settings.mood}
    >
      <div ref={mount} className={styles.canvas} />
    </div>
  );
});

export default ParticleAgent;
