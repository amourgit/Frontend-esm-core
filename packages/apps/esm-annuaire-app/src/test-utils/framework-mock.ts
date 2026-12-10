import React from 'react';
import { vi } from 'vitest';

// Le vrai `CardModal` (portail + animation) importe tout le barrel d'icônes du styleguide, non chargeable
// sous Node/happy-dom : on le remplace par un stub qui rend simplement ses enfants quand `open` est vrai.
interface CardModalStubProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

function CardModalStub({ open, onOpenChange, children }: CardModalStubProps) {
  if (!open) return null;
  return React.createElement(
    'div',
    { role: 'dialog', 'aria-modal': 'true' },
    React.createElement('button', { type: 'button', 'aria-label': 'Fermer', onClick: () => onOpenChange?.(false) }),
    children,
  );
}

// Stores globaux du framework : mémoire simple, un store par nom (le vrai est un store zustand partagé entre apps).
const stores = new Map<string, { state: unknown; setState: (patch: unknown) => void; getState: () => unknown }>();
function getGlobalStoreStub(name: string, initial: unknown) {
  if (!stores.has(name)) {
    const store = {
      state: initial,
      getState: () => store.state,
      setState: (patch: unknown) => {
        store.state = { ...(store.state as object), ...(patch as object) };
      },
    };
    stores.set(name, store);
  }
  return stores.get(name);
}

// Mock du framework pour les tests de rendu : on garde les VRAIS composants de
// @egen-civitas/ui-kit utilisés par l'app (FilterBar, système de fond de page) et on ne
// remplace que ce qui touche à l'audio / aux toasts. L'alias `@egen-test/ui-kit-dist`
// est défini dans vitest.config.ts (résolu depuis node_modules).
export async function frameworkMock() {
  const dist = '@egen-test/ui-kit-dist';
  const filters = await import(/* @vite-ignore */ `${dist}/registry/new-york-v4/forms/filters/index.js`);
  const bg = await import(/* @vite-ignore */ `${dist}/registry/new-york-v4/layout/page-background/index.js`);
  return {
    ...filters,
    ...bg,
    CardModal: CardModalStub,
    playXboxSound: vi.fn(),
    showToast: vi.fn(),
    getGlobalStore: getGlobalStoreStub,
  };
}

// Les composants styleguide sont désormais importés depuis `@egen-civitas/ui-kit/internal` :
// on conserve le vrai barrel et on ne remplace que audio / toasts / CardModal.
export async function uiKitMock() {
  const actual = await vi.importActual<Record<string, unknown>>('@egen-civitas/ui-kit/internal');
  return { ...actual, CardModal: CardModalStub, playXboxSound: vi.fn(), showToast: vi.fn() };
}
