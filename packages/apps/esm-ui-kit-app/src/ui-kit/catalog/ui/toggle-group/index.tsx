import React from 'react';
import { ToggleGroup, ToggleGroupItem } from '@egen-civitas/ui-kit/components/ui/toggle-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-group — primitives ToggleGroup / ToggleGroupItem
//
//  Radix ToggleGroup exige la prop `type` ('single' | 'multiple') : le stub
//  généré rendait <ToggleGroup /> seul → « Missing prop `type` ».
// =============================================================================

const ToggleGroupDemo: React.FC = () => (
  <ToggleGroup type="single" defaultValue="gauche" aria-label="Alignement">
    <ToggleGroupItem value="gauche">Gauche</ToggleGroupItem>
    <ToggleGroupItem value="centre">Centre</ToggleGroupItem>
    <ToggleGroupItem value="droite">Droite</ToggleGroupItem>
  </ToggleGroup>
);

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'toggle-group',
  description: 'Groupe de boutons bascule exclusifs ou multiples — prop `type` obligatoire.',
  component: ToggleGroupDemo,
  defaultProps: {},
  usage: '<ToggleGroup type="single"><ToggleGroupItem value="…"/></ToggleGroup>',
  propsDoc: [],
};

export default entry;
