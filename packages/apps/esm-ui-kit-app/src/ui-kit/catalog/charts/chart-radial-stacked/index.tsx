import type React from 'react';
import { ChartRadialStacked } from '../../../../demos/charts/chart-radial-stacked';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radial-stacked — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radial-stacked',
  description: 'À documenter.',
  component: ChartRadialStacked as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadialStacked />',
  propsDoc: [],
};

export default entry;
