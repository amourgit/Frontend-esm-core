import type React from 'react';
import { MessageScrollerProvider } from '@egen-civitas/ui-kit/components/ui/message-scroller';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  message-scroller — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'message-scroller',
  description: 'À documenter.',
  component: MessageScrollerProvider as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<MessageScrollerProvider />',
  propsDoc: [],
};

export default entry;
