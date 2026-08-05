import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './app/providers/AuthProvider';
import { ThemeProvider } from './app/providers/ThemeProvider';
import { ToastProvider } from './components/Toast';
import ErrorBoundary from './components/ErrorBoundary';
import { UIProvider } from './app/providers/UIProvider';
import { appRoutes } from './routes/appRoutes';
import './styles/index.css';

const router = createBrowserRouter(appRoutes);

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <UIProvider>
            <ToastProvider>
              <RouterProvider router={router} />
            </ToastProvider>
          </UIProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
