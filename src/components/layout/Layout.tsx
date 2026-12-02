import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Icon } from '@/components/common/Icon';
import { ImportModal } from '@/components/modals/ImportModal';
import { SettingsModal } from '@/components/modals/SettingsModal';
import { useSurvey } from '@/context/SurveyContext';
import { Footer } from './Footer';
import { Topbar } from './Topbar';

export function Layout({ children }: { children: ReactNode }) {
  const [importOpen, setImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { toastMessage, lang, t } = useSurvey();

  return (
    <div className="ud-shell" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Topbar
        onOpenImport={() => setImportOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <nav className="ud-nav" aria-label="Primary navigation">
        <NavLink to="/" end className={({ isActive }) => `ud-nav-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="layers" />
          <span>{t.navCourses}</span>
        </NavLink>
        <NavLink to="/overview" className={({ isActive }) => `ud-nav-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="grid" />
          <span>{t.navOverview}</span>
        </NavLink>
        <NavLink to="/compare" className={({ isActive }) => `ud-nav-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="compare" />
          <span>{t.navCompare}</span>
        </NavLink>
        <NavLink to="/ai" className={({ isActive }) => `ud-nav-tab${isActive ? ' is-active' : ''}`}>
          <Icon name="sparkles" />
          <span>{t.navAi}</span>
        </NavLink>
      </nav>

      <main>{children}</main>

      <Footer />

      {toastMessage ? (
        <div className="ud-toast" role="status" aria-live="polite">
          <Icon name="check" />
          <span>{toastMessage}</span>
        </div>
      ) : null}

      <ImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
