import type React from 'react';
import InputFile from '../../../../demos/examples/input-file';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-file — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-file',
  description: 'À documenter.',
  component: InputFile as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputFile />',
  propsDoc: [],
};

export default entry;
