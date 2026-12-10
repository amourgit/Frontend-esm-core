import type React from 'react';
import { Attachment } from '@egen-civitas/ui-kit/components/ui/attachment';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  attachment — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'attachment',
  description: 'À documenter.',
  component: Attachment as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Attachment />',
  propsDoc: [],
};

export default entry;
