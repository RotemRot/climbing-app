import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rubik/hebrew-400.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/hebrew-500.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/hebrew-700.css';
import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/hebrew-800.css';
import '@fontsource/rubik/latin-800.css';
import './styles.css';
import App from './App';
import { UpdatePrompt } from './ui/UpdatePrompt';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <UpdatePrompt />
  </StrictMode>,
);
