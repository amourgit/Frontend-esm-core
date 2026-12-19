/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useShellUiState } from './shell-ui';

const click = (target: Element) => act(() => void target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));

describe('état d’interface des éléments', () => {
  it('ouvre et ferme un menu, un seul à la fois', () => {
    const { result } = renderHook(() => useShellUiState());
    act(() => result.current.togglePanel('a'));
    expect(result.current.isActivePanel('a')).toBe(true);
    act(() => result.current.togglePanel('b'));
    expect(result.current.isActivePanel('a')).toBe(false);
    expect(result.current.isActivePanel('b')).toBe(true);
    act(() => result.current.togglePanel('b'));
    expect(result.current.activeMenu).toBeNull();
  });

  it('un clic hors de tout élément referme menus et recherche ; dans un élément, non ; dans une page, oui', () => {
    document.body.innerHTML =
      '<div data-element-id="menu#1"><button id="in">x</button></div><div data-element-id="page:notes"><p id="page">y</p></div><p id="out">z</p>';
    const { result } = renderHook(() => useShellUiState());
    act(() => {
      result.current.togglePanel('a');
      result.current.setSearchOpen(true);
    });
    click(document.getElementById('in')!);
    expect(result.current.activeMenu).toBe('a');
    click(document.getElementById('page')!);
    expect(result.current.activeMenu).toBeNull();
    expect(result.current.searchOpen).toBe(false);
    act(() => result.current.togglePanel('a'));
    click(document.getElementById('out')!);
    expect(result.current.activeMenu).toBeNull();
    document.body.innerHTML = '';
  });

  it('un clic dans un panneau portalé (data-overlay-portal) ne referme pas le menu', () => {
    document.body.innerHTML =
      '<div data-element-id="menu#1"><button id="in">x</button></div>' +
      '<div data-overlay-portal=""><button id="panel">option</button></div><p id="out">z</p>';
    const { result } = renderHook(() => useShellUiState());
    act(() => {
      result.current.togglePanel('a');
      result.current.setSearchOpen(true);
    });
    click(document.getElementById('panel')!);
    expect(result.current.activeMenu).toBe('a');
    expect(result.current.searchOpen).toBe(true);
    act(() => result.current.togglePanel('a'));
    click(document.getElementById('out')!);
    expect(result.current.activeMenu).toBeNull();
    document.body.innerHTML = '';
  });
});
