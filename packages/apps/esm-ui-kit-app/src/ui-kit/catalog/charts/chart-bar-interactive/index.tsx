import type React from 'react';
import { ChartBarInteractive } from '../../../../demos/charts/chart-bar-interactive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-interactive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-interactive',
  description: 'À documenter.',
  component: ChartBarInteractive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarInteractive />',
  propsDoc: [],
};

export default entry;
