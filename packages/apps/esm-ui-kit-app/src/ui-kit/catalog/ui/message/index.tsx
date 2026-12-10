import type React from 'react';
import { MessageGroup } from '@egen-civitas/ui-kit/components/ui/message';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  message — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'message',
  description: 'À documenter.',
  component: MessageGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<MessageGroup />',
  propsDoc: [],
};

export default entry;
