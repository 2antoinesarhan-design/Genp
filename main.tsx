import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Vite HMR errors that are expected in this environment
if ((import.meta as any).env.DEV) {
  const suppressPatterns = [
    'WebSocket',
    'vite',
    'hmr',
    'reload',
    'connection',
    'closed without opened',
    'failed to connect to websocket',
    'websocket is closed before the connection is established'
  ];

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason?.message || String(event.reason || '');
    if (suppressPatterns.some(pattern => reason.toLowerCase().includes(pattern.toLowerCase()))) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  window.onerror = (message, source, lineno, colno, error) => {
    const msg = String(message || '');
    if (suppressPatterns.some(pattern => msg.toLowerCase().includes(pattern.toLowerCase()))) {
      return true; // Suppress the error
    }
    return false;
  };

  // Also suppress console errors that match these patterns
  const originalError = console.error;
  console.error = (...args) => {
    const msg = args.join(' ');
    if (suppressPatterns.some(pattern => msg.toLowerCase().includes(pattern.toLowerCase()))) {
      return;
    }
    originalError.apply(console, args);
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
