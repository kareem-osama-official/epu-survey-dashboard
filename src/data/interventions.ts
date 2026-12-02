export type SectionTargetId = 'course' | 'book' | 'teach' | 'lab' | 'exam';

export interface Intervention {
  id: string;
  nameAr: string;
  nameEn: string;
  targetSection: SectionTargetId;
  effect: number; // الزيادة المتوقعة في متوسط المحور المستهدف (0..1)
  costHours: number; // تكلفة التنفيذ بعدد الساعات (عدد صحيح)
}

/**
 * كتالوج تدخلات التحسين الأكاديمي لوحدة ضمان الجودة.
 * تنبيه: قيم الأثر وتكلفة الساعات تقديرات استرشادية قابلة للتخصيص وليست قياسات تجريبية فعلية
 * (These values are configurable estimates, not measured empirical data).
 */
export const QUALITY_INTERVENTIONS: readonly Intervention[] = [
  {
    id: 'teach-workshop',
    nameAr: 'ورشة طرق التدريس التفاعلية للمحاضر',
    nameEn: 'Teaching-methods workshop for the instructor',
    targetSection: 'teach',
    effect: 0.35,
    costHours: 12,
  },
  {
    id: 'teach-office-hours',
    nameAr: 'تخصيص ساعات مكتبية أسبوعية منتظمة',
    nameEn: 'Weekly office hours',
    targetSection: 'teach',
    effect: 0.15,
    costHours: 4,
  },
  {
    id: 'teach-recordings',
    nameAr: 'نشر محاضرات مسجلة مع أمثلة تطبيقية محلولة',
    nameEn: 'Publish recorded lectures with worked examples',
    targetSection: 'teach',
    effect: 0.25,
    costHours: 8,
  },
  {
    id: 'course-syllabus',
    nameAr: 'تحديث توصيف المقرر ومخرجات التعلم المستهدفة',
    nameEn: 'Update the course outline and learning outcomes',
    targetSection: 'course',
    effect: 0.3,
    costHours: 10,
  },
  {
    id: 'course-cases',
    nameAr: 'دمج حالات دراسية وتطبيقات مرتبطة بسوق العمل',
    nameEn: 'Add labor-market case studies and applied projects',
    targetSection: 'course',
    effect: 0.2,
    costHours: 6,
  },
  {
    id: 'book-notes',
    nameAr: 'إعداد مذكرة ملخصة معتمدة وإتاحتها إلكترونيًا',
    nameEn: 'Approved summary notes published digitally',
    targetSection: 'book',
    effect: 0.25,
    costHours: 6,
  },
  {
    id: 'book-refs',
    nameAr: 'تحديث الكتاب الدراسي وإضافة مراجع رقمية حديثة',
    nameEn: 'Update textbook and open digital references',
    targetSection: 'book',
    effect: 0.35,
    costHours: 9,
  },
  {
    id: 'lab-sessions',
    nameAr: 'زيادة عدد السكاشن والتطبيق العملي بالمعمل',
    nameEn: 'Extra lab sessions',
    targetSection: 'lab',
    effect: 0.4,
    costHours: 16,
  },
  {
    id: 'lab-maintenance',
    nameAr: 'صيانة وتجهيز أجهزة وبرامج المعامل الدراسية',
    nameEn: 'Lab equipment and software maintenance',
    targetSection: 'lab',
    effect: 0.2,
    costHours: 8,
  },
  {
    id: 'lab-ta-support',
    nameAr: 'زيادة دعم المعيدين أثناء السكاشن العملية',
    nameEn: 'Expand teaching assistant support during lab hours',
    targetSection: 'lab',
    effect: 0.25,
    costHours: 10,
  },
  {
    id: 'exam-rubric',
    nameAr: 'نشر نموذج امتحان استرشادي ومعايير تقييم واضحة',
    nameEn: 'Model exam with a published rubric',
    targetSection: 'exam',
    effect: 0.3,
    costHours: 5,
  },
  {
    id: 'exam-feedback',
    nameAr: 'تسريع إعلان نتائج التقييم وتقديم تغذية راجعة منظمة',
    nameEn: 'Accelerate grade release with structured midterm feedback',
    targetSection: 'exam',
    effect: 0.25,
    costHours: 7,
  },
];
