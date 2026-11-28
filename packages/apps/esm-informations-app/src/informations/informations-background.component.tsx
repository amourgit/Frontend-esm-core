import React from 'react';
import { AnimatedHomeBackground, PageBackground } from '@egen-civitas/esm-framework';

// Fond de page de l'app Informations (rendu par l'unique arrière-plan global du shell).
//
// Les cartes et le texte de cette app (`text-foreground`, `bg-card/60`…) sont conçus
// pour un fond sombre. On déclare donc explicitement le fond système du framework
// (aplat `--background` du thème — même rendu que le fallback du shell).
//
// Référence de module : évite de ré-enregistrer le fond à chaque rendu (voir <PageBackground>).
const INFORMATIONS_BACKGROUND = <AnimatedHomeBackground />;

export const InformationsBackground: React.FC = () => <PageBackground customComponent={INFORMATIONS_BACKGROUND} />;
