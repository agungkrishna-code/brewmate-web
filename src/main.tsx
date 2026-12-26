import '@/styles/base.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app';
import { openConnection } from '@/database/connection';
import { installThemeCss } from '@/styles/theme-vars';

installThemeCss();
openConnection();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
