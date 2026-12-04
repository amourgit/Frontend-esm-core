import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useEntityLabel } from './entity-label.component';

const label = () => renderHook(() => useEntityLabel()).result.current;

describe('useEntityLabel — libellé d’un Espace ou d’un site', () => {
  it('prend le nom quand il n’y a pas de clé de traduction', () => {
    expect(label()({ id: 'a', name: 'Mon espace' })).toBe('Mon espace');
  });

  it('retombe sur l’identifiant sans nom ni clé', () => {
    expect(label()({ id: 'a' })).toBe('a');
    expect(label()({ id: 'a', name: '' })).toBe('a');
  });

  it('les entités par défaut du système sont nommées par le déploiement : un nom ordinaire, aucun libellé dans le code', () => {
    expect(label()({ id: 'default', name: 'Nom du déploiement' })).toBe('Nom du déploiement');
  });

  it('une clé inconnue retombe sur le nom, puis sur l’identifiant', () => {
    expect(label()({ id: 'a', name: 'Nom', nameKey: 'cle.inconnue' })).toBe('Nom');
    expect(label()({ id: 'a', nameKey: 'cle.inconnue' })).toBe('a');
  });

  it('RENOMMER une entité (clé vidée) : le nom saisi prend le relais', () => {
    expect(label()({ id: 'default', name: 'Espace commun', nameKey: '' })).toBe('Espace commun');
  });
});
