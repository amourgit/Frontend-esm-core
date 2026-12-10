import type React from 'react';
import { ChartPieSimple } from '../../../../demos/charts/chart-pie-simple';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-simple — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-simple',
  description: 'À documenter.',
  component: ChartPieSimple as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieSimple />',
  propsDoc: [],
};

export default entry;
