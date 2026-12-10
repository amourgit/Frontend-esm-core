import type React from 'react';
import { ChartRadialText } from '../../../../demos/charts/chart-radial-text';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radial-text — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radial-text',
  description: 'À documenter.',
  component: ChartRadialText as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadialText />',
  propsDoc: [],
};

export default entry;
