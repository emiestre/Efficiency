import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import Dashboard from './pages/Dashboard';
import ProductionData from './pages/ProductionData';
import CostingModule from './pages/CostingModule';
import PowerConsumptionModule from './pages/PowerConsumptionModule';
import OEEModule from './pages/OEEModule';
import ForecastModule from './pages/ForecastModule';
import Layout from './components/Layout';
import Login from './pages/Login';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
});

// Unauthorized access page
const Unauthorized = () => (
  <div style={{ padding: '2rem', textAlign: 'center' }}>
    <h2 style={{ color: '#d32f2f' }}>Access Denied</h2>
    <p>You don't have permission to access this page.</p>
    <p style={{ fontSize: '0.9rem' }}>Please contact your administrator for access.</p>
  </div>
);

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            
            {/* Protected routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route index element={<Dashboard />} />
              <Route path="production" element={<ProductionData />} />
              <Route path="costing" element={
                <ProtectedRoute requiredRole="manager">
                  <CostingModule />
                </ProtectedRoute>
              } />
              <Route path="power" element={<PowerConsumptionModule />} />
              <Route path="oee" element={<OEEModule />} />
              <Route path="forecast" element={
                <ProtectedRoute requiredRole="manager">
                  <ForecastModule />
                </ProtectedRoute>
              } />
            </Route>
            
            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
