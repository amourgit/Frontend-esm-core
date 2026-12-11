import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AdminPage from './admin/admin-page.component';

const Root: React.FC = () => (
  <BrowserRouter basename={window.getEgenSpaBase()}>
    <Routes>
      <Route path="dimensions/*" element={<AdminPage />} />
    </Routes>
  </BrowserRouter>
);

export default Root;
