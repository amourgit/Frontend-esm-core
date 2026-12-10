import type React from 'react';
import { ChartRadialSimple } from '../../../../demos/charts/chart-radial-simple';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radial-simple — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radial-simple',
  description: 'À documenter.',
  component: ChartRadialSimple as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadialSimple />',
  propsDoc: [],
};

export default entry;
