import type React from 'react';
import EmptyAvatarGroup from '../../../../demos/examples/empty-avatar-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty-avatar-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'empty-avatar-group',
  description: 'À documenter.',
  component: EmptyAvatarGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<EmptyAvatarGroup />',
  propsDoc: [],
};

export default entry;
