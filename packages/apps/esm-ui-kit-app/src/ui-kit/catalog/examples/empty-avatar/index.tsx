import type React from 'react';
import { EmptyAvatar } from '@egen/ui-kit/components/examples/empty-avatar';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-avatar — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-avatar',
  description: 'À documenter.',
  component: EmptyAvatar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyAvatar />',
  propsDoc: [],
};

export default entry;
