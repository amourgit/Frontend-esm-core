import type React from 'react';
import { ChartLineDotsCustom } from '../../../../demos/charts/chart-line-dots-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-dots-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-dots-custom',
  description: 'À documenter.',
  component: ChartLineDotsCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineDotsCustom />',
  propsDoc: [],
};

export default entry;
