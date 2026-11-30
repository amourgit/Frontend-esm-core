import type React from 'react';
import { Marker } from '@egen/ui-kit/components/autres/marker';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  marker — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'marker',
  description: 'À documenter.',
  component: Marker as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Marker />',
  propsDoc: [],
};

export default entry;
