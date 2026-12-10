import type React from 'react';
import { Toaster } from '@egen-civitas/ui-kit/components/ui/sonner';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sonner — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'sonner',
  description: 'À documenter.',
  component: Toaster as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Toaster />',
  propsDoc: [],
};

export default entry;
