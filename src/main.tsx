import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';
import './styles.css';
import { App } from './App.tsx';

const siteKey = (import.meta.env.VITE_TENSORPASS_SITE_KEY as string | undefined) || undefined;

const client = new AiConnect({
  siteKey,
  freeAnswers: true,
  signInCallback: '/callback.html',
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AiConnectProvider client={client}>
      <App />
    </AiConnectProvider>
  </StrictMode>,
);
