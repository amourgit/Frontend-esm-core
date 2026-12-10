import type React from 'react';
import { Label } from '@egen-civitas/ui-kit/components/ui/label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'label',
  description: 'À documenter.',
  component: Label as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Label />',
  propsDoc: [],
};

export default entry;
