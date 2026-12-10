import React from 'react';
import { SectionNavPanel } from '@egen-civitas/ui-kit/internal';

// Contenu de l'option globale « News » du rail gauche (zone gauche) : les sous-options de la section
// `informations`, lues sur le slot `topbar-nav-slot` (routes.json), sans seconde déclaration à maintenir.
const RailPanel: React.FC = () => <SectionNavPanel section="informations" />;

export default RailPanel;
