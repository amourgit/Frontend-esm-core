import type React from 'react';
import { SpinnerBadge } from '@egen/ui-kit/components/examples/spinner-badge';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  spinner-badge — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'spinner-badge',
  description: 'À documenter.',
  component: SpinnerBadge as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SpinnerBadge />',
  propsDoc: [],
};

export default entry;
