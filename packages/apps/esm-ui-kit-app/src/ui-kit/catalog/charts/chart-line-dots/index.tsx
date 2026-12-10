import type React from 'react';
import { ChartLineDots } from '../../../../demos/charts/chart-line-dots';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-dots — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-dots',
  description: 'À documenter.',
  component: ChartLineDots as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineDots />',
  propsDoc: [],
};

export default entry;
