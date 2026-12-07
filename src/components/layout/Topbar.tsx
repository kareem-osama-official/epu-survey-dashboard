import { useRef } from 'react';
import logo from '@/assets/university-logo.jpg';
import collegeLogo from '@/assets/college-logo.jpg';
import { BdiNumber } from '@/components/common/BdiNumber';
import { Icon } from '@/components/common/Icon';
import { useSurvey } from '@/context/SurveyContext';
import { parseDataSnapshot } from '@/utils/dataPortability';

interface TopbarProps {
  onOpenImport: () => void;
  onOpenSettings: () => void;
}

export function Topbar({ onOpenImport, onOpenSettings }: TopbarProps) {
  const dataFileRef = useRef<HTMLInputElement>(null);
  const {
    lastSyncStamp,
    settings,
    updateSettings,
    googleFormConfig,
    importedCount,
    lang,
    t,
    toggleLanguage,
    isDemoData,
    syncFailure,
    exportData,
    replaceStore,
    notify,
  } = useSurvey();

  const isDark = settings.theme === 'dark';

  return (
    <header className="ud-top">
      <div className="ud-brands">
        <div className="ud-brand ud-brand--uni">
          <span className="ud-logo-wrap">
            <img
              className="ud-logo"
              src={logo}
              alt={lang === 'en' ? t.uniNameEn : t.uniNameAr}
              width={76}
              height={76}
              decoding="async"
            />
          </span>
          <div className="ud-brand-text">
            <div className="ud-uni">
              {lang === 'en' ? t.uniNameEn : t.uniNameAr}
            </div>
            <div className="ud-en">
              {lang === 'en' ? t.uniNameAr : t.uniNameEn}
            </div>
          </div>
        </div>

        <div className="ud-brand ud-brand--college">
          <div className="ud-brand-text">
            <div className="ud-uni">
              {lang === 'en' ? t.collegeNameEn : t.collegeNameAr}
            </div>
            <div className="ud-en">
              {lang === 'en' ? t.collegeNameAr : t.collegeNameEn}
            </div>
          </div>
          <span className="ud-logo-wrap">
            <img
              className="ud-logo ud-logo--college"
              src={collegeLogo}
              alt={lang === 'en' ? t.collegeNameEn : t.collegeNameAr}
              width={76}
              height={76}
              decoding="async"
            />
          </span>
        </div>
      </div>

      <div className="ud-top-sep" aria-hidden="true" />

      <div className="ud-hero-t">
        <span className="ud-eyebrow">{t.heroEyebrow}</span>
        <h1 className="ud-h1">{t.heroTitle}</h1>
        <p className="ud-lead">{t.heroLead}</p>
      </div>

      <div className="ud-top-bottom">
        <div className="ud-hero-badges">
          {isDemoData ? <span className="ud-demo is-highlight">بيانات تجريبية للعرض</span> : null}
          {syncFailure ? <span className="ud-demo is-highlight">تعذر تحديث البيانات</span> : (
            <span className="ud-demo is-live">
              <i className="ud-live-dot" aria-hidden="true" />
              <span>{t.autoSyncActive} · <BdiNumber value={lastSyncStamp} /></span>
            </span>
          )}
          <span className="ud-demo">
            <Icon name="shield" />
            <span>{t.qaDirectorBadge}</span>
          </span>
          <span className="ud-demo">
            <Icon name="sparkles" />
            <span>
              {t.aiEngineLabel}:{' '}
              {settings.aiMode === 'gemini' && settings.geminiApiKey
                ? t.aiGeminiShort
                : t.aiLocalShort}
            </span>
          </span>
          {googleFormConfig ? (
            <span className="ud-demo is-highlight">
              <Icon name="link" />
              <span>{t.googleConnectedBadge}</span>
            </span>
          ) : null}
          {importedCount > 0 ? (
            <span className="ud-demo is-highlight">
              <Icon name="file" />
              <span>
                <BdiNumber value={importedCount} /> {t.importedBadge}
              </span>
            </span>
          ) : null}
        </div>

        <div className="ud-tools">
          <button type="button" className="ud-btn is-glass-outline" onClick={exportData}>
            <Icon name="file" /><span>تصدير البيانات</span>
          </button>
          <button type="button" className="ud-btn is-glass-outline" onClick={() => dataFileRef.current?.click()}>
            <Icon name="upload" /><span>استيراد البيانات</span>
          </button>
          <input
            ref={dataFileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (!file) return;
              try {
                replaceStore(parseDataSnapshot(await file.text()));
              } catch (error) {
                notify(error instanceof Error ? error.message : 'تعذر استيراد ملف JSON.');
              }
            }}
          />
          <button type="button" className="ud-btn is-glass" onClick={onOpenImport}>
            <Icon name="upload" />
            <span>{t.importBtn}</span>
          </button>

          <button type="button" className="ud-btn is-glass-outline" onClick={onOpenSettings}>
            <Icon name="sliders" />
            <span>{t.settingsBtn}</span>
          </button>

          <button
            type="button"
            className="ud-btn is-glass-outline"
            onClick={toggleLanguage}
            aria-label={t.langToggleAria}
          >
            <Icon name="globe" />
            <span>{t.langToggleLabel}</span>
          </button>

          <button
            type="button"
            className="ud-btn is-glass-outline ud-btn-icon"
            onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
            aria-label={isDark ? t.themeLightAria : t.themeDarkAria}
            title={isDark ? t.themeLightAria : t.themeDarkAria}
          >
            <Icon name={isDark ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>
  );
}
