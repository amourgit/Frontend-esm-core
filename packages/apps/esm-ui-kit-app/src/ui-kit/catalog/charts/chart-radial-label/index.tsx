import type React from 'react';
import { ChartRadialLabel } from '../../../../demos/charts/chart-radial-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radial-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radial-label',
  description: 'À documenter.',
  component: ChartRadialLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadialLabel />',
  propsDoc: [],
};

export default entry;
