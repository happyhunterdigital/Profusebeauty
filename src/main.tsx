// File: src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import CookieConsent from './components/CookieConsent';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { initConsentGatedAnalytics } from './lib/analytics';

// Step 3: Wrap root mount target in ErrorBoundary to protect against any rendering crashes
initConsentGatedAnalytics();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
      <CookieConsent />
    </ErrorBoundary>
  </React.StrictMode>
);
