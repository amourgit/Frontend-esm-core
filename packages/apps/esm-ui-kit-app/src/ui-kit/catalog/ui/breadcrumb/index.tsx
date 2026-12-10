import type React from 'react';
import { Breadcrumb } from '@egen-civitas/ui-kit/components/ui/breadcrumb';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  breadcrumb — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'breadcrumb',
  description: 'À documenter.',
  component: Breadcrumb as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Breadcrumb />',
  propsDoc: [],
};

export default entry;
