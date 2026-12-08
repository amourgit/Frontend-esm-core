import type React from 'react';
import { AvatarDemo } from '@egen/ui-kit/components/examples/avatar-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  avatar-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'avatar-demo',
  description: 'À documenter.',
  component: AvatarDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AvatarDemo />',
  propsDoc: [],
};

export default entry;
