import type React from 'react';
import { ChartAreaStackedExpand } from '../../../../demos/charts/chart-area-stacked-expand';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-stacked-expand — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-stacked-expand',
  description: 'À documenter.',
  component: ChartAreaStackedExpand as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaStackedExpand />',
  propsDoc: [],
};

export default entry;
