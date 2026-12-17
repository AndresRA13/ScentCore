import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import AppLayout from './components/layout/AppLayout';

import DashboardView from './components/dashboard/DashboardView';
import RawMaterialsView from './components/inventory/RawMaterialsView';
import CatalogView from './components/catalog/CatalogView';
import MacerationView from './components/maceration/MacerationView';
import PosView from './components/pos/PosView';
import ClientsView from './components/clients/ClientsView';
import HistoryView from './components/history/HistoryView';
import CashRegisterView from './components/cash/CashRegisterView';
import AdminView from './components/admin/AdminView';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardView />} />
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/raw-materials" element={<RawMaterialsView />} />
            <Route path="/admin" element={<AdminView />} />
          </Route>
          <Route path="/catalog" element={<CatalogView />} />
          <Route path="/maceration" element={<MacerationView />} />
          <Route path="/sales" element={<PosView />} />
          <Route path="/clients" element={<ClientsView />} />
          <Route path="/history" element={<HistoryView />} />
          <Route path="/cash" element={<CashRegisterView />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
