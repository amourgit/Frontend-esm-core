import type React from 'react';
import { ChartRadarDots } from '../../../../demos/charts/chart-radar-dots';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-dots — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-dots',
  description: 'À documenter.',
  component: ChartRadarDots as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarDots />',
  propsDoc: [],
};

export default entry;
