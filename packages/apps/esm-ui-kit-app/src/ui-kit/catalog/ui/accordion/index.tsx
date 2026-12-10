import type React from 'react';
import { Accordion } from '@egen-civitas/ui-kit/components/ui/accordion';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  accordion — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'accordion',
  description: 'À documenter.',
  component: Accordion as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Accordion />',
  propsDoc: [],
};

export default entry;
