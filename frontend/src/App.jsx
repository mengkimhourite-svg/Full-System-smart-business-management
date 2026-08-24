import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CardCustomizationProvider } from './context/CardCustomizationContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <AuthProvider>
      <CardCustomizationProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </CardCustomizationProvider>
    </AuthProvider>
  );
}
