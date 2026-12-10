import type React from 'react';
import Page from '../../../../demos/blocks/sidebar-02/page';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sidebar-02 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'blocks',
  name: 'sidebar-02',
  description: 'À documenter.',
  component: Page as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Page />',
  propsDoc: [],
};

export default entry;
