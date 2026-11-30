import type React from 'react';
import { Card } from '@egen/ui-kit/components/autres/card';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  card — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'card',
  description: 'À documenter.',
  component: Card as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Card />',
  propsDoc: [],
};

export default entry;
