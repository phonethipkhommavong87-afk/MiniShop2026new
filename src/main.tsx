import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { CurrencyProvider } from './context/CurrencyContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Automatic recovery from stale mobile browser caches / chunk load errors
const CHUNK_RELOAD_GUARD_KEY = 'minishop_chunk_reload_at';
function recoverFromStaleChunkError(): void {
  try {
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) || '0');
    const now = Date.now();
    if (!lastReload || now - lastReload > 15_000) {
      sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
      window.location.reload();
    }
  } catch {
    // ignore storage restriction
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    recoverFromStaleChunkError();
  });
  window.addEventListener('unhandledrejection', (event) => {
    const msg = String(
      event.reason instanceof Error ? event.reason.message : event.reason || ''
    );
    if (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('Loading chunk') ||
      msg.includes('ChunkLoadError')
    ) {
      event.preventDefault();
      recoverFromStaleChunkError();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <CurrencyProvider>
      <App />
    </CurrencyProvider>
  </ErrorBoundary>
);

// Optional progressive web-font enhancement after first paint:
// Never blocks initial render on networks without Google access or VPN.
const loadOptionalFonts = () => {
  if (typeof document === 'undefined') return;
  if (document.getElementById('minishop-optional-fonts')) return;
  const link = document.createElement('link');
  link.id = 'minishop-optional-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Lao:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap';
  document.head.appendChild(link);
};

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadOptionalFonts, { timeout: 1500 });
  } else {
    setTimeout(loadOptionalFonts, 600);
  }
}
