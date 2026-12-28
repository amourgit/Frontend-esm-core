import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HistoryPage } from './history/history-page.component';

// =============================================================================
//  ROOT — Composant racine de l'app History-Action
//
//  Route 'historique' (espace authentifié, TopBar au-dessus) : timeline complète
//  des actions du compte courant, toutes applications confondues.
// =============================================================================

const Root: React.FC = () => (
  <BrowserRouter basename={window.getEgenSpaBase()}>
    <Routes>
      <Route path="historique" element={<HistoryPage />} />
      <Route path="historique/*" element={<HistoryPage />} />
    </Routes>
  </BrowserRouter>
);

export default Root;
