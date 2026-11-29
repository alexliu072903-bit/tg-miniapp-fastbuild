import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';
window.Telegram?.WebApp?.ready();
createRoot(document.getElementById('root')).render(<App />);
