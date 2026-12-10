import type React from 'react';
import { Spinner } from '@egen-civitas/ui-kit/components/ui/spinner';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'spinner',
  description: 'À documenter.',
  component: Spinner as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Spinner />',
  propsDoc: [],
};

export default entry;
