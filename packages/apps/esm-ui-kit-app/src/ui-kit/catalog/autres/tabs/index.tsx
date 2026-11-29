import type React from 'react';
import { Tabs } from '@egen/ui-kit/src/components/autres/tabs';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tabs — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'tabs',
  description: 'À documenter.',
  component: Tabs as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Tabs />',
  propsDoc: [],
};

export default entry;
