import React from 'react';
import { createRoot } from 'react-dom/client';
import VocalSignApp from './VocalSignApp.jsx';
import './style.css';

const container = document.getElementById('root');
createRoot(container).render(
  <React.StrictMode>
    <VocalSignApp />
  </React.StrictMode>
);
