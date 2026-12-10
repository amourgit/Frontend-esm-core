import type React from 'react';
import { Command } from '@egen-civitas/ui-kit/components/ui/command';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  command — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'command',
  description: 'À documenter.',
  component: Command as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Command />',
  propsDoc: [],
};

export default entry;
