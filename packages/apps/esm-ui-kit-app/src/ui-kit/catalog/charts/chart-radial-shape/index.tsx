import type React from 'react';
import { ChartRadialShape } from '../../../../demos/charts/chart-radial-shape';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radial-shape — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radial-shape',
  description: 'À documenter.',
  component: ChartRadialShape as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadialShape />',
  propsDoc: [],
};

export default entry;
