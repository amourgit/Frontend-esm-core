import { useEffect, useRef, useState, type RefObject } from 'react';
import { resolveShaderColor } from './shader-color';
import { createShaderProgram, setShaderUniform } from './shader-program';
import type { ShaderSize, ShaderSurfaceProps, ShaderUniformValue } from './shader-surface.types';

type Options = Omit<ShaderSurfaceProps, 'children' | 'className' | 'contentClassName' | 'style'>;

const media = (query: string) =>
  typeof matchMedia === 'function' ? matchMedia(query) : (null as MediaQueryList | null);

/**
 * Cycle de vie WebGL d'une surface : contexte, taille, boucle, pointeur, thème.
 *
 * - Les uniforms et couleurs sont lus à chaque image : changer une prop ne reconstruit rien.
 * - Seul un changement de `fragment` recompile.
 * - Hors écran, le contexte WebGL est LIBÉRÉ (les navigateurs en limitent le nombre, ~16).
 */
export function useShaderCanvas(
  hostRef: RefObject<HTMLDivElement>,
  mountRef: RefObject<HTMLDivElement>,
  options: Options,
) {
  const latest = useRef(options);
  latest.current = options;
  const redraw = useRef<() => void>();
  const time = useRef(options.initialTime ?? 12);
  const born = useRef<number>();
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting), {
      rootMargin: '100px',
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [hostRef]);

  const { fragment } = options;

  useEffect(() => {
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount || !inView) return;

    // Canvas neuf à chaque montage : un contexte libéré ne se réutilise pas (StrictMode compris).
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true });
    if (!gl) {
      latest.current.onError?.('WebGL indisponible');
      return;
    }
    let program: WebGLProgram;
    try {
      program = createShaderProgram(gl, fragment);
    } catch (error) {
      latest.current.onError?.(error instanceof Error ? error.message : String(error));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    mount.appendChild(canvas);

    const coarse = !!media('(pointer: coarse)')?.matches;
    const reducedQuery = media('(prefers-reduced-motion: reduce)');
    const locations = new Map<string, WebGLUniformLocation | null>();
    const colorCache = new Map<string, Float32Array>();
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, level: 0, target: 0 };
    const click = { x: 0.5, y: 0.5, at: -1e6 };
    let size: ShaderSize = { width: 0, height: 0 };
    let raf = 0;
    let last = 0;
    born.current ??= performance.now();

    const set = (name: string, value: ShaderUniformValue) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      const location = locations.get(name);
      if (location) setShaderUniform(gl, location, value);
    };

    const color = (value: string | readonly string[]) => {
      const list = typeof value === 'string' ? [value] : value;
      const key = list.join('|');
      let resolved = colorCache.get(key);
      if (!resolved) {
        resolved = new Float32Array(list.flatMap((c) => resolveShaderColor(c, host)));
        colorCache.set(key, resolved);
      }
      return resolved;
    };

    const isStatic = () => !!latest.current.paused || latest.current.motion === 'reduced' || !!reducedQuery?.matches;

    const draw = () => {
      const { uniforms, colors, quality, maxDpr = 2 } = latest.current;
      const ratio = Math.min(window.devicePixelRatio || 1, maxDpr) * (quality ?? (coarse ? 0.6 : 0.85));
      size = { width: host.clientWidth, height: host.clientHeight };
      const width = Math.max(1, Math.round(size.width * ratio));
      const height = Math.max(1, Math.round(size.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      set('uRes', [width, height]);
      set('uPixelRatio', ratio);
      set('uTime', time.current);
      // Image fixe : les effets d'entrée sont considérés comme terminés.
      set('uElapsed', isStatic() ? 1000 : (performance.now() - born.current!) / 1000);
      set('uMouse', [pointer.x, pointer.y]);
      set('uPointer', pointer.level);
      set('uClick', [click.x, click.y, (performance.now() - click.at) / 1000]);
      const values = typeof uniforms === 'function' ? uniforms(size) : uniforms;
      for (const name in values) set(name, values[name]);
      for (const name in colors) set(name, color(colors[name]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now: number) => {
      raf = 0;
      if (document.hidden || isStatic()) return;
      raf = requestAnimationFrame(tick);
      const { maxFps = coarse ? 30 : 60, speed = 1, pointerSmoothing = 0.12 } = latest.current;
      // Marge de 2 ms : sans elle, 60 images/s tomberaient à 30 sur un écran 60 Hz.
      if (last && now - last < 1000 / maxFps - 2) return;
      time.current += (last ? Math.min(0.1, (now - last) / 1000) : 0.016) * speed;
      last = now;
      pointer.x += (pointer.tx - pointer.x) * pointerSmoothing;
      pointer.y += (pointer.ty - pointer.y) * pointerSmoothing;
      pointer.level += (pointer.target - pointer.level) * pointerSmoothing * 0.5;
      draw();
    };

    const start = () => {
      draw();
      if (!raf && !isStatic()) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const locate = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / (rect.width || 1),
        y: 1 - (event.clientY - rect.top) / (rect.height || 1),
      };
    };
    const onMove = (event: PointerEvent) => {
      const { x, y } = locate(event);
      pointer.tx = x;
      pointer.ty = y;
      if (pointer.level < 0.01) {
        pointer.x = x;
        pointer.y = y;
      }
      pointer.target = 1;
    };
    const onDown = (event: PointerEvent) => {
      Object.assign(click, locate(event), { at: performance.now() });
      onMove(event);
    };
    const onLeave = () => {
      pointer.target = 0;
    };

    const scope: HTMLElement | Window = latest.current.pointerScope === 'window' ? window : host;
    // Au doigt, la « présence » cesse quand on le relève.
    const onUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') onLeave();
    };
    const listen = (on: boolean) => {
      const method = on ? 'addEventListener' : 'removeEventListener';
      scope[method]('pointermove', onMove as EventListener);
      scope[method]('pointerdown', onDown as EventListener);
      scope[method]('pointerup', onUp as EventListener);
      scope[method]('pointercancel', onLeave);
      host[method]('pointerleave', onLeave);
    };
    listen(true);

    const onTheme = () => {
      colorCache.clear();
      start();
    };
    const themeObserver = new MutationObserver(onTheme);
    // La racine et chaque ancêtre : un sous-arbre peut porter son propre thème (`.dark` local).
    for (let node: Element | null = host; node; node = node.parentElement) {
      themeObserver.observe(node, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-theme', 'data-mode'],
      });
    }
    themeObserver.observe(document.head, { childList: true, characterData: true, subtree: true });
    const schemeQuery = media('(prefers-color-scheme: dark)');
    schemeQuery?.addEventListener?.('change', onTheme);

    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => draw());
    resizeObserver?.observe(host);

    const onLost = (event: Event) => {
      event.preventDefault();
      setReady(false);
    };
    const onRestored = () => setEpoch((value) => value + 1);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    document.addEventListener('visibilitychange', start);
    reducedQuery?.addEventListener?.('change', start);

    redraw.current = start;
    start();
    setReady(true);

    return () => {
      redraw.current = undefined;
      cancelAnimationFrame(raf);
      listen(false);
      themeObserver.disconnect();
      schemeQuery?.removeEventListener?.('change', onTheme);
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', start);
      reducedQuery?.removeEventListener?.('change', start);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
      setReady(false);
    };
  }, [fragment, inView, epoch, hostRef, mountRef, options.pointerScope]);

  // Une surface figée (pause, mouvement réduit) doit aussi refléter les nouvelles props.
  useEffect(() => {
    redraw.current?.();
  });

  return ready;
}
