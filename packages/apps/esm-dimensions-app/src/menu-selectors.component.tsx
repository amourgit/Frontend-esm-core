import React from 'react';
import { DimensionSelectors } from './dimension-selectors.component';

const MenuSelectors: React.FC<{ closeMenu?: () => void }> = ({ closeMenu }) => (
  <DimensionSelectors variant="menu" onChosen={closeMenu} />
);

export default MenuSelectors;
