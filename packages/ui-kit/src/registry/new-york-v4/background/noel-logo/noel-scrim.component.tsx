import * as React from 'react';

export type SnowScrimProps = {
  /**
   * Opacité du voile de la couleur de fond du thème (`--background`), `0`–`1`.
   * @default 0.5
   */
  veil?: number;
  /**
   * Flou léger (pixels, `backdrop-filter`) posé par-dessus la scène.
   * `0` le désactive. @default 6
   */
  blur?: number;
  className?: string;
};

/**
 * Voile de lisibilité posé DEVANT une scène de fond (neige animée, image) :
 * flou léger + voile de `var(--background)`. La variable suit le thème
 * light/dark : le voile s'adapte automatiquement pour que le contenu des apps
 * reste lisible dans les deux modes. `pointer-events: none` — ne gêne jamais
 * les interactions. À passer en prop `overlay` de `<SnowCappedLogo>`.
 */
export function SnowScrim({ veil = 0.5, blur = 6, className }: SnowScrimProps) {
  return (
    <div
      aria-hidden
      className={className}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'var(--background)',
          opacity: Math.min(Math.max(veil, 0), 1),
        }}
      />
      {blur > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
          }}
        />
      )}
    </div>
  );
}
