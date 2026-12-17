/** @category Shader Surface */
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import classNames from 'classnames';
import styles from './shader-surface.module.css';
import type { ShaderSurfaceProps } from './shader-surface.types';
import { useShaderCanvas } from './use-shader-canvas';

/**
 * Surface animée par un fragment shader, avec contenu superposé. Socle de `GlassTiles` et
 * `MeshGradient` ; utilisable directement pour tout autre effet.
 *
 * Le conteneur prend la taille de son parent : donner une hauteur (parent ou `className`).
 */
export const ShaderSurface = forwardRef<HTMLDivElement, ShaderSurfaceProps>(function ShaderSurface(
  {
    fragment,
    uniforms,
    colors,
    fallbackBackground,
    speed,
    paused,
    motion,
    quality,
    maxDpr,
    maxFps,
    initialTime,
    pointerScope,
    pointerSmoothing,
    onError,
    className,
    contentClassName,
    children,
    ...rest
  },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current!, []);
  const ready = useShaderCanvas(host, mount, {
    fragment,
    uniforms,
    colors,
    speed,
    paused,
    motion,
    quality,
    maxDpr,
    maxFps,
    initialTime,
    pointerScope,
    pointerSmoothing,
    onError,
  });

  return (
    <div {...rest} ref={host} className={classNames(styles.surface, className)} data-shader-ready={ready}>
      {!ready && fallbackBackground && (
        <div className={styles.layer} style={{ background: fallbackBackground }} aria-hidden="true" />
      )}
      <div ref={mount} className={styles.layer} />
      {children != null && <div className={classNames(styles.content, contentClassName)}>{children}</div>}
    </div>
  );
});
