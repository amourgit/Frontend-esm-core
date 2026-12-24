import React, { useContext } from 'react';
import { ComponentContext, getExtensionRegistration } from '@egen-civitas/esm-framework';
import { SectionNavPanel, type SectionNavNode } from '@egen/ui-kit/internal';

// Sous-options de la section `rh` : l'app fournit un arbre de navigation complet
// (`meta.navTree` de l'extension `rh-rail`, routes.json) que SectionNavPanel rend
// tel quel — groupes/sous-groupes/feuilles à profondeur illimitée. Sans arbre,
// le panneau retombe sur les entrées `topbar-nav-slot` de la section.
const RailPanel: React.FC = () => {
  const ctx = useContext(ComponentContext);
  const meta = ctx.extension
    ? (getExtensionRegistration(ctx.extension.extensionId)?.meta as Record<string, unknown> | undefined)
    : undefined;
  const section = typeof meta?.section === 'string' ? meta.section : 'rh';
  const tree = Array.isArray(meta?.navTree) ? (meta.navTree as SectionNavNode[]) : undefined;
  return <SectionNavPanel section={section} tree={tree} moduleName={ctx.moduleName} />;
};

export default RailPanel;
