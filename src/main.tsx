import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { detectInitialLang, I18nProvider } from './i18n/I18nContext';
import { loadAutosave } from './store/persistence';
import { createInitialState, simStore } from './store/simStore';
import { bootRoom } from './room/room';
import { ThemeProvider } from './theme/ThemeContext';
import { ToastProvider } from './ui/common/Toast';
import './styles/index.css';
import './cappy-a11y.css';
import './cappy-a11y.js';

const lang = detectInitialLang();

// Przywrócenie autozapisu awaryjnego (jeśli istnieje); w przeciwnym razie – sesja demonstracyjna w wybranym języku.
const autosave = loadAutosave();
simStore.replace(autosave ? autosave.state : createInitialState(lang), true);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <I18nProvider initialLang={lang}>
        <ToastProvider>
          <App restoredAt={autosave?.savedAt ?? null} />
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>
  </StrictMode>,
);

void bootRoom(lang);
