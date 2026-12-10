import type React from 'react';
import { Alert } from '@egen-civitas/ui-kit/components/ui/alert';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  alert — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'alert',
  description: 'À documenter.',
  component: Alert as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Alert />',
  propsDoc: [],
};

export default entry;
