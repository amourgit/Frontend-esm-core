import { describe, expect, it } from 'vitest';
import { resolveShaderColor } from './shader-color';

describe('resolveShaderColor', () => {
  it('résout hex et noms CSS', () => {
    expect(resolveShaderColor('#ff0000')).toEqual([1, 0, 0]);
    expect(resolveShaderColor('white')).toEqual([1, 1, 1]);
  });

  it('lit une variable du thème sur l’élément, puis son repli', () => {
    const el = document.createElement('div');
    el.style.setProperty('--brand', '#00ff00');
    document.body.appendChild(el);
    expect(resolveShaderColor('var(--brand)', el)).toEqual([0, 1, 0]);
    expect(resolveShaderColor('var(--absent, #0000ff)', el)).toEqual([0, 0, 1]);
    el.remove();
  });

  it('rend un gris neutre pour une couleur illisible', () => {
    expect(resolveShaderColor('pas-une-couleur')).toEqual([0.5, 0.5, 0.5]);
  });
});
