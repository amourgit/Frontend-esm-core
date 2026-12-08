import type React from 'react';
import { ButtonLink } from '@egen/ui-kit/components/examples/button-link';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-link — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-link',
  description: 'À documenter.',
  component: ButtonLink as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonLink />',
  propsDoc: [],
};

export default entry;
