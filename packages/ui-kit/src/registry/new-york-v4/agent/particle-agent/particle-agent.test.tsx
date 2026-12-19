import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { section } from './particle-agent.bust';
import { resolveExpression } from './particle-agent.expression';
import {
  buildFaceSeeds,
  faceCounts,
  faceTotal,
  FACE_PRESETS,
  MOODS,
  moodExpression,
  NEUTRAL,
  placeFace,
  resolveFace,
} from './particle-agent.face';
import { MORPHOLOGIES, resolveMorphology } from './particle-agent.morphologies';
import { STATE_PATTERNS } from './particle-agent.patterns';
import { PARTICLE_AGENT_DEFAULTS, PARTICLE_AGENT_PRESETS } from './particle-agent.presets';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './particle-agent.shader';
import { PARTICLE_AGENT_STATES, STATE_DEFINITIONS } from './particle-agent.states';
import { ParticleAgent, type ParticleAgentPreset } from './index';

afterEach(() => vi.unstubAllGlobals());

describe('états', () => {
  it('ont des identifiants et des uniformes uniques', () => {
    const ids = STATE_DEFINITIONS.map((state) => state.id);
    expect(new Set(ids).size).toBe(ids.length);
    const uniforms = STATE_DEFINITIONS.flatMap((state) => (state.uniform ? [state.uniform] : []));
    expect(new Set(uniforms).size).toBe(uniforms.length);
    expect(PARTICLE_AGENT_STATES).toHaveLength(ids.length);
  });

  it('au moins vingt états, dont les douze d’origine', () => {
    const ids = STATE_DEFINITIONS.map((state) => state.id);
    expect(ids.length).toBeGreaterThanOrEqual(20);
    for (const original of [
      'idle',
      'listening',
      'thinking',
      'voice',
      'research',
      'review',
      'analyse',
      'reading',
      'speaking',
      'streaming',
      'error',
      'asleep',
    ]) {
      expect(ids).toContain(original);
    }
  });

  it('chaque motif appartient à un état et chaque état à poids a son uniforme dans le shader', () => {
    const ids = new Set(STATE_DEFINITIONS.map((state) => state.id));
    for (const id of Object.keys(STATE_PATTERNS)) expect(ids.has(id as never)).toBe(true);
    for (const state of STATE_DEFINITIONS) {
      if (state.uniform) expect(VERTEX_SHADER).toContain(`uniform float ${state.uniform};`);
      // Un motif sans uniforme de poids n'aurait aucun effet.
      if (STATE_PATTERNS[state.id]) expect(state.uniform).toBeDefined();
    }
  });

  it('le shader assemblé est équilibré et sans interpolation oubliée', () => {
    for (const source of [VERTEX_SHADER, FRAGMENT_SHADER]) {
      expect(source).not.toContain('${');
      expect(source.split('{').length).toBe(source.split('}').length);
      expect(source.split('(').length).toBe(source.split(')').length);
    }
    for (const pattern of Object.values(STATE_PATTERNS)) expect(VERTEX_SHADER).toContain(pattern!.trim().slice(0, 40));
  });
});

describe('morphologies', () => {
  it('standard est la figure d’origine : œuf de 0.37 × 0.42 à mi-hauteur', () => {
    const { rx, rz } = section(0.5, MORPHOLOGIES.standard);
    expect(rx).toBeCloseTo(0.37, 2);
    expect(rz).toBeCloseTo(0.42, 2);
  });

  it.each(Object.entries(MORPHOLOGIES))(
    '%s : coupes finies, cou plus étroit que les épaules, tête de hauteur fixe',
    (_, morph) => {
      for (let y = -1.1; y <= 1; y += 0.05) {
        const { rx, rz } = section(y, morph);
        expect(Number.isFinite(rx) && Number.isFinite(rz)).toBe(true);
        expect(rx).toBeGreaterThanOrEqual(0);
      }
      expect(section(0.5, morph).rx).toBeGreaterThan(section(0.1, morph).rx * 0.6);
      expect(section(-1, morph).rx).toBeGreaterThan(section(0.05, morph).rx);
      // Le sommet du crâne est à y = 1 pour toutes.
      expect(section(1, morph).rx).toBeLessThan(0.02);
    },
  );

  it('accepte des valeurs partielles posées sur standard', () => {
    expect(resolveMorphology({ shoulderWidth: 2 })).toEqual({ ...MORPHOLOGIES.standard, shoulderWidth: 2 });
    expect(resolveMorphology('broad')).toBe(MORPHOLOGIES.broad);
  });
});

describe('visage et humeurs', () => {
  const counts = faceCounts(0.5);
  const total = faceTotal(counts);

  it.each(Object.keys(MORPHOLOGIES) as Array<keyof typeof MORPHOLOGIES>)(
    'place des points finis sur le devant de la tête (%s)',
    (name) => {
      const morph = MORPHOLOGIES[name];
      const style = resolveFace('classic');
      const seeds = buildFaceSeeds(style, counts);
      const pos = new Float32Array(total * 3);
      const nor = new Float32Array(total * 3);
      // Une seule assertion par morphologie : des centaines de milliers d'expect() faisaient échouer le test
      // par timeout en CI. Tous les points sont vérifiés, le premier fautif est décrit.
      let firstBad: string | null = null;
      for (const mood of Object.keys(MOODS) as Array<keyof typeof MOODS>) {
        placeFace(seeds, morph, style, moodExpression(mood), pos, nor, 0);
        for (let i = 0; i < total; i++) {
          const x = pos[i * 3];
          const y = pos[i * 3 + 1];
          const z = pos[i * 3 + 2];
          // Le visage est sur le devant : z positif, et dans la hauteur de la tête.
          if (!Number.isFinite(x + y + z) || z <= 0 || y <= 0.1 || y >= 1.05) {
            firstBad ??= `${mood} point ${i} → (${x}, ${y}, ${z})`;
            break;
          }
        }
        if (firstBad) break;
      }
      expect(firstBad).toBeNull();
    },
  );

  it('un sourire relève les coins de la bouche, une moue les abaisse', () => {
    const morph = MORPHOLOGIES.standard;
    const style = resolveFace('classic');
    const seeds = buildFaceSeeds(style, counts);
    const mouthStart = counts.eyes + counts.brows;
    const cornerY = (mood: keyof typeof MOODS) => {
      const pos = new Float32Array(total * 3);
      placeFace(seeds, morph, style, moodExpression(mood), pos, new Float32Array(total * 3), 0);
      let corner = 0;
      let centre = 0;
      let nc = 0;
      let nm = 0;
      for (let i = 0; i < counts.mouth; i++) {
        const u = seeds.a[mouthStart + i];
        const y = pos[(mouthStart + i) * 3 + 1];
        if (Math.abs(u) > 0.8) {
          corner += y;
          nc++;
        } else if (Math.abs(u) < 0.2) {
          centre += y;
          nm++;
        }
      }
      return corner / nc - centre / nm;
    };
    expect(cornerY('happy')).toBeGreaterThan(0.01);
    expect(cornerY('sad')).toBeLessThan(-0.01);
  });

  it('les humeurs ne règlent que des clés d’expression connues', () => {
    for (const mood of Object.values(MOODS)) for (const key of Object.keys(mood)) expect(key in NEUTRAL).toBe(true);
    expect(Object.keys(MOODS).length).toBeGreaterThanOrEqual(15);
    expect(Object.keys(FACE_PRESETS).length).toBeGreaterThanOrEqual(5);
  });

  it('resolveExpression : none sans visage, auto suit l’état, une humeur fixe se retouche', () => {
    expect(resolveExpression('none', 'idle')).toBeNull();
    expect(resolveExpression('auto', 'success')).toEqual(moodExpression('joy'));
    expect(resolveExpression('auto', 'error')).toEqual(moodExpression('worried'));
    expect(resolveExpression('sad', 'success', { blush: 1 })).toEqual({ ...moodExpression('sad'), blush: 1 });
  });
});

describe('thème', () => {
  it('aucun réglage par défaut ni preset ne porte de couleur propre', () => {
    const all = JSON.stringify([PARTICLE_AGENT_DEFAULTS, PARTICLE_AGENT_PRESETS]);
    expect(all).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|oklab)\(/i);
  });
});

describe('composant sans WebGL', () => {
  it('est décoratif sans étiquette et signale l’absence de WebGL', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const onError = vi.fn();
    render(<ParticleAgent state="thinking" onError={onError} data-testid="x" />);
    expect(onError).toHaveBeenCalledWith('WebGL indisponible');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('expose une étiquette, l’état et l’humeur, sans transmettre les réglages au DOM', () => {
    render(<ParticleAgent state="alert" mood="auto" label="Assistant" morphology="broad" density={0.5} />);
    const root = screen.getByRole('img', { name: 'Assistant' });
    expect(root).toHaveAttribute('data-state', 'alert');
    expect(root).toHaveAttribute('data-mood', 'auto');
    expect(root).not.toHaveAttribute('morphology');
    expect(root).not.toHaveAttribute('density');
  });

  it('accepte chaque preset', () => {
    for (const preset of Object.keys(PARTICLE_AGENT_PRESETS) as ParticleAgentPreset[]) {
      expect(() => render(<ParticleAgent preset={preset} />).unmount()).not.toThrow();
    }
  });
});
