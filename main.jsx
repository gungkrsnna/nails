import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import logo from './logo.png';

const icon = document.createElement('link');
icon.rel = 'icon';
icon.href = logo;
document.head.appendChild(icon);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
