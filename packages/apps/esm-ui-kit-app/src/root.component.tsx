import './tailwind.tw.css';
import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@egen-civitas/ui-kit/components/ui/tooltip';
import KitBrowserPage from './ui-kit/kit-browser.page';

// =============================================================================
//  ROOT — Composant racine de l'app UI Kit
//
//  Le BrowserRouter est interne à l'app : la route shell `ui-kit` (protégée,
//  login obligatoire comme toute route authentifiée) monte cette SPA, qui gère
//  ensuite `ui-kit`, `ui-kit/:group` et `ui-kit/:group/:slug` dans la zone
//  principale scrollable. Le panneau de la zone gauche (railPanel, extension
//  globale) navigue via `navigate()` du framework, hors Router.
// =============================================================================

const spaBase = window.getEgenSpaBase();

const Root: React.FC = () => (
  <BrowserRouter basename={spaBase}>
    {/* Provider global : les exemples registry shadcn utilisent <Tooltip>
        en supposant un TooltipProvider monté par l'app hôte (comme dans la
        démo officielle shadcn). */}
    <TooltipProvider>
      <Routes>
        <Route path="ui-kit" element={<KitBrowserPage />} />
        <Route path="ui-kit/:group" element={<KitBrowserPage />} />
        <Route path="ui-kit/:group/:name" element={<KitBrowserPage />} />
        <Route path="ui-kit/*" element={<KitBrowserPage />} />
      </Routes>
    </TooltipProvider>
  </BrowserRouter>
);

export default Root;
