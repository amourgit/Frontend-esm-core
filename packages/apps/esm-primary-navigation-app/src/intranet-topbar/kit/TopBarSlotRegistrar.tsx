import React from 'react';
import { ExtensionSlot, type AssignedExtension } from '@egen-civitas/esm-framework';
import { TOPBAR_SLOT } from './regions';

const NO_EXTENSION = () => [] as AssignedExtension[];

/**
 * Enregistre le slot unique auprès du framework sans rien afficher. Un slot n'est « enregistré » (et sa configuration
 * `extensionSlots` chargée) que s'il est monté : sans cette instance cachée, une extension ajoutée par la
 * CONFIGURATION d'un déploiement ne serait jamais découverte.
 */
export const TopBarSlotRegistrar: React.FC<{ state: Record<string, unknown> }> = ({ state }) => (
  <ExtensionSlot name={TOPBAR_SLOT} state={state} select={NO_EXTENSION} className="hidden" />
);
