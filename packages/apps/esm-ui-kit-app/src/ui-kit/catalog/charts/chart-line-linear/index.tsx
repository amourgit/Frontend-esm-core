import type React from 'react';
import { ChartLineLinear } from '../../../../demos/charts/chart-line-linear';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-linear — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-linear',
  description: 'À documenter.',
  component: ChartLineLinear as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineLinear />',
  propsDoc: [],
};

export default entry;
