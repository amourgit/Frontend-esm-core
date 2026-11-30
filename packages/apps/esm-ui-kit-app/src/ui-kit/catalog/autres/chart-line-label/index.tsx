import type React from 'react';
import { ChartLineLabel } from '@egen/ui-kit/components/autres/chart-line-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-label',
  description: 'À documenter.',
  component: ChartLineLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineLabel />',
  propsDoc: [],
};

export default entry;
