import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GlassFolder, fanSlot, hashString, hexToRgb, rng, ART_PRESETS, createArtJob } from './index';
import type { FolderFile } from './index';

const FILES: FolderFile[] = [
  { name: 'Contrat.pdf', meta: 'PDF · 1.2 MB' },
  { name: 'Attestation', meta: 'PNG', art: 'glacier' },
];

describe('GlassFolder', () => {
  it('rend le libellé, le compteur et les fichiers', () => {
    render(<GlassFolder label="Dossier RH" files={FILES} appear={false} />);
    expect(screen.getByText('Dossier RH')).toBeInTheDocument();
    expect(screen.getByText('2 items')).toBeInTheDocument();
    // les fichiers sont hors tab order tant que le dossier est fermé (inert)
    expect(screen.getByRole('list', { name: 'Dossier RH contents', hidden: true })).toHaveAttribute('inert');
    expect(screen.getAllByRole('listitem', { hidden: true })).toHaveLength(2);
  });

  it('ouvre au clic et sélectionne un fichier', () => {
    const onFileSelect = vi.fn();
    render(<GlassFolder label="Test" files={FILES} appear={false} onFileSelect={onFileSelect} />);
    fireEvent.click(screen.getByRole('button', { name: /Open Test/ }));
    const sheet = screen.getAllByRole('button', { name: /Contrat\.pdf/ })[0]!;
    fireEvent.click(sheet);
    expect(onFileSelect).toHaveBeenCalledWith(FILES[0], 0);
  });

  it('ajoute un fichier via onAdd et notifie onFilesChange', () => {
    const onFilesChange = vi.fn();
    const onAdd = vi.fn((): FolderFile => ({ name: 'Nouveau', meta: 'À l’instant' }));
    render(<GlassFolder label="Test" files={FILES} appear={false} onAdd={onAdd} onFilesChange={onFilesChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add a file to Test' }));
    expect(onAdd).toHaveBeenCalled();
    expect(onFilesChange).toHaveBeenCalledWith([...FILES, { name: 'Nouveau', meta: 'À l’instant' }]);
  });

  it('accepte des labels localisés', () => {
    render(
      <GlassFolder
        label="Dossier"
        files={FILES}
        appear={false}
        action="none"
        labels={{ item: 'élément', items: 'éléments', openVerb: 'Ouvrir', closeVerb: 'Fermer' }}
      />,
    );
    expect(screen.getByText('2 éléments')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ouvrir Dossier/ })).toBeInTheDocument();
  });

  it('mode contrôlé : open/onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <GlassFolder label="Test" files={FILES} appear={false} open={false} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Open Test/ }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    rerender(<GlassFolder label="Test" files={FILES} appear={false} open onOpenChange={onOpenChange} />);
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  });
});

describe('moteur d’art', () => {
  it('hexToRgb gère #rgb, #rrggbb et l’invalide', () => {
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0]);
    expect(hexToRgb('nope')).toEqual([128, 128, 128]);
  });

  it('rng est déterministe et borné', () => {
    const a = rng(42);
    const b = rng(42);
    for (let i = 0; i < 10; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('hashString est stable', () => {
    expect(hashString('Contrat.pdf')).toBe(hashString('Contrat.pdf'));
    expect(hashString('a')).not.toBe(hashString('b'));
  });

  it('fanSlot répartit -1…1', () => {
    expect(fanSlot(0, 1)).toBe(0);
    expect(fanSlot(0, 2)).toBe(-1);
    expect(fanSlot(1, 2)).toBe(1);
  });

  it('createArtJob produit des pixels et termine', () => {
    const job = createArtJob(8, 8, ART_PRESETS.ember, 7);
    expect(job.width).toBe(8);
    expect(job.height).toBe(8);
    let guard = 0;
    while (!job.step(2) && guard++ < 1000) {
      /* peint par tranches */
    }
    expect(job.step(2)).toBe(true);
    expect(job.pixels.length).toBe(8 * 8 * 4);
    expect(job.pixels[3]).toBe(255); // alpha opaque
  });
});
