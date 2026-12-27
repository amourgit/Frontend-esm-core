/* eslint-disable testing-library/no-node-access, jest-dom/prefer-to-have-style */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { attach, registerExtension } from '@egen-civitas/esm-extensions';
import { ComponentContext } from '@egen-civitas/esm-react-utils';
import { describe, expect, it, vi } from 'vitest';
import { mergeSettings, regionLayoutSlot, ThreeColumnsLayout } from './index';

// Le setup global simule esm-react-utils : ici il faut le vrai contexte et le vrai slot d'extensions.
vi.mock('@egen-civitas/esm-react-utils', async () => vi.importActual('@egen-civitas/esm-react-utils'));

const region = (id: string) => document.querySelector<HTMLElement>(`[data-region-id="${id}"]`)!;

describe('ThreeColumnsLayout', () => {
  it('range chaque contenu dans sa région, et applique les surcharges sans perdre l’héritage', () => {
    configureRegionSystem({ name: 'layout-test', persistence: memoryRegionPersistence() });
    render(
      <ComponentContext.Provider value={{ moduleName: '@egen/test', featureName: 'test', extension: undefined }}>
        <ThreeColumnsLayout id="t.page" left={<p>gauche</p>} settings={{ left: { size: { width: '22rem' } } }}>
          <p>principal</p>
        </ThreeColumnsLayout>
      </ComponentContext.Provider>,
    );
    expect(region('t.page.gauche').contains(screen.getByText('gauche'))).toBe(true);
    expect(region('t.page.principale').contains(screen.getByText('principal'))).toBe(true);
    expect(region('t.page.gauche').style.width).toBe('22rem');
    expect(region('t.page.gauche').style.flexShrink).toBe('0');
    expect(region('t.page.droite').childElementCount).toBe(0);
  });

  it('fusionne en profondeur et nomme le slot', () => {
    expect(mergeSettings({ a: { b: 1, c: 2 } } as object, { a: { c: 3 } })).toEqual({ a: { b: 1, c: 3 } });
    expect(regionLayoutSlot('rh.presence')).toBe('rh-presence-layout-slot');
  });

  it('place dans sa zone l’extension qu’une autre app déclare sur le slot de la page', async () => {
    configureRegionSystem({ name: 'layout-ext-test', persistence: memoryRegionPersistence() });
    registerExtension({
      name: 'widget-externe',
      moduleName: '@egen/autre-app',
      load: () => new Promise(() => undefined),
      meta: { region: { parent: 't.ext.droite', order: 20 } },
    });
    attach(regionLayoutSlot('t.ext'), 'widget-externe');
    render(
      <ComponentContext.Provider value={{ moduleName: '@egen/test', featureName: 'test', extension: undefined }}>
        <ThreeColumnsLayout id="t.ext">
          <p>principal</p>
        </ThreeColumnsLayout>
      </ComponentContext.Provider>,
    );
    await waitFor(() =>
      expect(region('t.ext.droite').querySelector('[data-element-id="widget-externe"]')).not.toBeNull(),
    );
  });
});
