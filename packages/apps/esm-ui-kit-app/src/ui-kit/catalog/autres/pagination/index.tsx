import type React from 'react';
import { Pagination } from '@egen/ui-kit/components/autres/pagination';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  pagination — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'pagination',
  description: 'À documenter.',
  component: Pagination as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Pagination />',
  propsDoc: [],
};

export default entry;
