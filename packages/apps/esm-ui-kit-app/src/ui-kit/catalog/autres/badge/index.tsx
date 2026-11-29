import type React from 'react';
import { Badge } from '@egen/ui-kit/src/components/autres/badge';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  badge — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'badge',
  description: 'À documenter.',
  component: Badge as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Badge />',
  propsDoc: [],
};

export default entry;
