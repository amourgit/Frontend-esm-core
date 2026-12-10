import type React from 'react';
import { ChartRadarMultiple } from '../../../../demos/charts/chart-radar-multiple';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-multiple — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-multiple',
  description: 'À documenter.',
  component: ChartRadarMultiple as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarMultiple />',
  propsDoc: [],
};

export default entry;
