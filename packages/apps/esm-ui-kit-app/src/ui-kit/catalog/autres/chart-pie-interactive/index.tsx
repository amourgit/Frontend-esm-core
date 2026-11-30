import type React from 'react';
import { ChartPieInteractive } from '@egen/ui-kit/components/autres/chart-pie-interactive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-pie-interactive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-pie-interactive',
  description: 'À documenter.',
  component: ChartPieInteractive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartPieInteractive />',
  propsDoc: [],
};

export default entry;
