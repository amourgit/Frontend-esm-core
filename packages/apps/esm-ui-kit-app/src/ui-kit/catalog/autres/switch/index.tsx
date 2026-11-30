import type React from 'react';
import { Switch } from '@egen/ui-kit/components/autres/switch';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  switch — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'switch',
  description: 'À documenter.',
  component: Switch as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Switch />',
  propsDoc: [],
};

export default entry;
