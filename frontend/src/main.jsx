import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { installDemoFetch } from './lib/demoMode';
import './index.css';

installDemoFetch();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);