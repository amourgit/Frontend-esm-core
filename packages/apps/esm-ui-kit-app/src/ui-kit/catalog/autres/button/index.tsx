import type React from 'react';
import { Button } from '@egen/ui-kit/components/autres/button';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'button',
  description: 'À documenter.',
  component: Button as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Button />',
  propsDoc: [],
};

export default entry;
