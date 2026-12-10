import type React from 'react';
import { ChartPieLabel } from '../../../../demos/charts/chart-pie-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-label',
  description: 'À documenter.',
  component: ChartPieLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieLabel />',
  propsDoc: [],
};

export default entry;
