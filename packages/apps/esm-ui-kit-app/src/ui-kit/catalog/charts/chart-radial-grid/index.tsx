import type React from 'react';
import { ChartRadialGrid } from '../../../../demos/charts/chart-radial-grid';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radial-grid — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radial-grid',
  description: 'À documenter.',
  component: ChartRadialGrid as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadialGrid />',
  propsDoc: [],
};

export default entry;
