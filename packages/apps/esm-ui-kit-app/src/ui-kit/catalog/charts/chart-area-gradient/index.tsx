import type React from 'react';
import { ChartAreaGradient } from '../../../../demos/charts/chart-area-gradient';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-gradient — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-gradient',
  description: 'À documenter.',
  component: ChartAreaGradient as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaGradient />',
  propsDoc: [],
};

export default entry;
