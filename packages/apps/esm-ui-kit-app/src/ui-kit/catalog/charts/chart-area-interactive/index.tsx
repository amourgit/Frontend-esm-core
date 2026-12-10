import type React from 'react';
import { ChartAreaInteractive } from '../../../../demos/charts/chart-area-interactive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-interactive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-interactive',
  description: 'À documenter.',
  component: ChartAreaInteractive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaInteractive />',
  propsDoc: [],
};

export default entry;
