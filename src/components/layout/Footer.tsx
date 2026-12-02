import { BdiNumber } from '@/components/common/BdiNumber';
import { useSurvey } from '@/context/SurveyContext';

export function Footer() {
  const { accessibleSubjects, importedCount, settings, lastSyncStamp, t } = useSurvey();

  return (
    <footer className="ud-foot">
      <span>
        {t.footerUniversity} · {t.footerCoursesCount}:{' '}
        <BdiNumber value={accessibleSubjects.length} /> (
        <BdiNumber value={importedCount} /> {t.footerImportedCount}) ·{' '}
        {t.footerThreshold}: <BdiNumber value={settings.threshold.toFixed(2)} /> ·{' '}
        {t.footerAutoSync}: <BdiNumber value={lastSyncStamp} />
      </span>
    </footer>
  );
}
