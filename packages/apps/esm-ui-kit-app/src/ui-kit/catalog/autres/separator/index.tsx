import type React from 'react';
import { Separator } from '@egen/ui-kit/components/autres/separator';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  separator — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'separator',
  description: 'À documenter.',
  component: Separator as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Separator />',
  propsDoc: [],
};

export default entry;
