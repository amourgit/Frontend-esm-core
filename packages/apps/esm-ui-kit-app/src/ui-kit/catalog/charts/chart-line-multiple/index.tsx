import type React from 'react';
import { ChartLineMultiple } from '../../../../demos/charts/chart-line-multiple';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-multiple — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-multiple',
  description: 'À documenter.',
  component: ChartLineMultiple as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineMultiple />',
  propsDoc: [],
};

export default entry;
