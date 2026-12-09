import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './shared.css';
import './styles.css';
import './premium.css';
import './site-footer.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
