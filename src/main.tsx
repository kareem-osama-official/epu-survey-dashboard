import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { initializeAlgorithms } from './algorithms';
import './styles/index.css';

async function startApplication(): Promise<void> {
  await initializeAlgorithms();

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root was not found');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  );
}

void startApplication().catch((error: unknown) => {
  console.error('Failed to initialize the application.', error);
  const rootElement = document.getElementById('root');
  if (rootElement) {
    rootElement.textContent = 'تعذر تشغيل الخوارزميات. يرجى إعادة تحميل الصفحة.';
  }
});
