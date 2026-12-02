import { SelectField } from '@/components/common/SelectField';
import { useSurvey } from '@/context/SurveyContext';
import { COLLEGES } from '@/data/constants';
import { getCollegeInfo, getCollegeLevels } from '@/utils/surveyHelpers';

export function FilterBar() {
  const { filters, setFilters, lang, t } = useSurvey();

  const collegeIndex = Math.max(
    0,
    COLLEGES.findIndex((c) => c.id === filters.college)
  );

  const collegeLevels = getCollegeLevels(filters.college, lang);
  const clampedLevel = Math.min(filters.level, Math.max(0, collegeLevels.length - 1));
  const selectedCollege = getCollegeInfo(filters.college);
  const levelLabelWithYears = selectedCollege
    ? `${t.levelLabel} (${lang === 'en' ? selectedCollege.degreeNoteEn : selectedCollege.degreeNoteAr})`
    : t.levelLabel;

  return (
    <section className="ud-filters" aria-label={t.collegeLabel}>
      <SelectField
        label={t.collegeLabel}
        icon="uni"
        value={collegeIndex}
        options={COLLEGES.map((c) => (lang === 'en' ? c.nameEn : c.name))}
        onPick={(index) => {
          const picked = COLLEGES[index];
          if (picked) {
            const nextLevels = getCollegeLevels(picked.id, lang);
            setFilters({
              ...filters,
              college: picked.id,
              level: Math.min(filters.level, nextLevels.length - 1),
            });
          }
        }}
      />
      <SelectField
        label={levelLabelWithYears}
        icon="layers"
        value={clampedLevel}
        options={collegeLevels}
        onPick={(index) => setFilters({ ...filters, level: index })}
      />
    </section>
  );
}
