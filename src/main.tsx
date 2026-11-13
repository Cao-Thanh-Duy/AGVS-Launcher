import '@fontsource-variable/manrope';
import '@fontsource-variable/jetbrains-mono';
import '@/shared/styles/globals.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';

import { AppProviders } from '@/app/providers';
import { router } from '@/app/router';
import { initTheme } from '@/shared/hooks/useTheme';

initTheme();

const root = document.getElementById('root');
if (!root) throw new Error('Không tìm thấy #root trong index.html');

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
