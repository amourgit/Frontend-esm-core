import React from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { acquireChromeMask, CHROME_MASK_MARKER, releaseAllChromeMasks, useChromeMask } from './chrome-mask';

const ALL_ATTRS = [
  'data-egen-hide-rail-left',
  'data-egen-hide-rail-right',
  'data-egen-hide-zone-left',
  'data-egen-hide-zone-right',
  'data-egen-hide-zone-bottom',
  'data-egen-hide-workspaces',
  'data-egen-hide-footer',
  'data-egen-hide-top-nav',
];

function attrs(): string[] {
  return ALL_ATTRS.filter((a) => document.documentElement.hasAttribute(a));
}

afterEach(() => releaseAllChromeMasks());

describe('acquireChromeMask', () => {
  it('ne pose rien pour un masque vide', () => {
    acquireChromeMask({});
    expect(attrs()).toEqual([]);
    expect(document.documentElement).not.toHaveAttribute(CHROME_MASK_MARKER);
  });

  it('pose les attributs demandés et le marqueur', () => {
    acquireChromeMask({ railRight: true, workspaces: true });
    expect(attrs()).toEqual(['data-egen-hide-rail-right', 'data-egen-hide-workspaces']);
    expect(document.documentElement).toHaveAttribute(CHROME_MASK_MARKER);
  });

  it('couvre les huit parties', () => {
    acquireChromeMask({
      railLeft: true,
      railRight: true,
      zoneLeft: true,
      zoneRight: true,
      zoneBottom: true,
      workspaces: true,
      footer: true,
      topNav: true,
    });
    expect(attrs()).toEqual(ALL_ATTRS);
  });

  it('la libération retire les attributs et le marqueur', () => {
    const release = acquireChromeMask({ railLeft: true });
    release();
    expect(attrs()).toEqual([]);
    expect(document.documentElement).not.toHaveAttribute(CHROME_MASK_MARKER);
  });

  it('est idempotente', () => {
    const release = acquireChromeMask({ footer: true });
    release();
    release();
    expect(attrs()).toEqual([]);
  });
});

describe('fusion des masques (union + référence comptée)', () => {
  it("une partie reste masquée tant qu'un acquéreur actif la demande", () => {
    const releaseA = acquireChromeMask({ railRight: true });
    const releaseB = acquireChromeMask({ railRight: true, footer: true });
    releaseA();
    expect(attrs()).toEqual(['data-egen-hide-rail-right', 'data-egen-hide-footer']);
    releaseB();
    expect(attrs()).toEqual([]);
  });

  it('deux masques distincts se cumulent', () => {
    const releaseA = acquireChromeMask({ railLeft: true });
    const releaseB = acquireChromeMask({ topNav: true });
    expect(attrs()).toEqual(['data-egen-hide-rail-left', 'data-egen-hide-top-nav']);
    releaseA();
    expect(attrs()).toEqual(['data-egen-hide-top-nav']);
    releaseB();
  });
});

describe('useChromeMask', () => {
  function Probe({ mask }: { mask: Parameters<typeof useChromeMask>[0] }) {
    useChromeMask(mask);
    return null;
  }

  it('pose le masque au montage et le retire au démontage', () => {
    const { unmount } = render(<Probe mask={{ zoneBottom: true }} />);
    expect(attrs()).toEqual(['data-egen-hide-zone-bottom']);
    unmount();
    expect(attrs()).toEqual([]);
    expect(document.documentElement).not.toHaveAttribute(CHROME_MASK_MARKER);
  });

  it('ne fait rien avec null/undefined', () => {
    const { unmount } = render(<Probe mask={null} />);
    expect(attrs()).toEqual([]);
    unmount();
  });

  it('met à jour le masque quand la prop change', () => {
    const { rerender } = render(<Probe mask={{ railLeft: true }} />);
    expect(attrs()).toEqual(['data-egen-hide-rail-left']);
    rerender(<Probe mask={{ railRight: true, footer: true }} />);
    expect(attrs()).toEqual(['data-egen-hide-rail-right', 'data-egen-hide-footer']);
  });

  it('un masque inchangé ne recrée pas les attributs', () => {
    const { rerender } = render(<Probe mask={{ railLeft: true, footer: false }} />);
    rerender(<Probe mask={{ railLeft: true, footer: false }} />);
    expect(attrs()).toEqual(['data-egen-hide-rail-left']);
  });
});
