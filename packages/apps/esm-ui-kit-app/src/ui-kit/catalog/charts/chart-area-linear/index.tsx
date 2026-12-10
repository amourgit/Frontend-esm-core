import type React from 'react';
import { ChartAreaLinear } from '../../../../demos/charts/chart-area-linear';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-linear — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-linear',
  description: 'À documenter.',
  component: ChartAreaLinear as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaLinear />',
  propsDoc: [],
};

export default entry;
