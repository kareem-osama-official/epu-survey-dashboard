import type { Language } from '@/types/survey';

export const LEVELS_BY_LANG: Record<Language, readonly string[]> = {
  ar: [
    'المستوى الأول',
    'المستوى الثاني',
    'المستوى الثالث',
    'المستوى الرابع',
    'المستوى الخامس',
  ],
  en: ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'],
};

export const LIKERT_SCALE_BY_LANG: Record<Language, readonly string[]> = {
  ar: ['ممتاز', 'جيد جدًا', 'جيد', 'مقبول', 'ضعيف'],
  en: ['Excellent', 'Very Good', 'Good', 'Fair', 'Poor'],
};

export interface UiDictionary {
  pageTitle: string;
  uniNameAr: string;
  uniNameEn: string;
  collegeNameAr: string;
  collegeNameEn: string;
  heroEyebrow: string;
  heroTitle: string;
  heroLead: string;
  importBtn: string;
  settingsBtn: string;
  langToggleLabel: string;
  langToggleAria: string;
  themeLightAria: string;
  themeDarkAria: string;
  autoSyncActive: string;
  qaDirectorBadge: string;
  googleConnectedBadge: string;
  aiEngineLabel: string;
  aiLocalShort: string;
  aiGeminiShort: string;
  importedBadge: string;
  navCourses: string;
  navOverview: string;
  navCompare: string;
  navAi: string;
  footerUniversity: string;
  footerCoursesCount: string;
  footerImportedCount: string;
  footerThreshold: string;
  footerAutoSync: string;
  collegeLabel: string;
  levelLabel: string;
  searchPlaceholder: string;
  sortLabel: string;
  sortOptions: {
    mean_desc: string;
    mean_asc: string;
    participation_desc: string;
    polarization_desc: string;
    trend_desc: string;
  };
  onlyAlertedBtn: string;
  thresholdShort: string;
  exportExcelBtn: string;
  exportPdfBtn: string;
  exportingPdfBtn: string;
  editCourseMetaBtn: string;
  saveChangesBtn: string;
  courseNameLabel: string;
  kpiLevelAvg: string;
  outOf5: string;
  kpiTotalResp: string;
  inCourses: string;
  kpiTopCourse: string;
  meanLabel: string;
  kpiAlertedCourses: string;
  belowThresholdHint: string;
  comparisonTitle: string;
  legendLevelAvg: string;
  legendThreshold: string;
  alertTag: string;
  coursesHeading: string;
  coursesSubtitle: string;
  emptyCoursesTitle: string;
  emptyCoursesBody: string;
  resetFiltersBtn: string;
  cardImported: string;
  cardPolarization: string;
  cardLowSample: string;
  cardAlertPrefix: string;
  statResponses: string;
  statParticipation: string;
  statQuestions: string;
  openAnalysis: string;
  backToCourses: string;
  importedDataBadge: string;
  subjectAlertBanner: (score: string, threshold: string) => string;
  polarizationAlertBanner: (pol: number, std: string) => string;
  autoDetectTitle: string;
  autoDetectBody: (secCount: number, qCount: number, openCount: number) => string;
  kpiRankZ: string;
  ofWord: string;
  higherWord: string;
  lowerWord: string;
  byWord: string;
  kpiSampleRel: string;
  kpiStdDev: string;
  polarizationPrefix: string;
  kpiTrend: string;
  trendImproved: string;
  trendDeclined: string;
  trendStable: string;
  singleTerm: string;
  trendPanelTitle: string;
  trendPanelSub: string;
  thresholdLineLegend: string;
  sectionAvgTitle: string;
  sectionPillAvg: string;
  commentsTitle: string;
  commentUnit: string;
  bestWorstSummary: (bestText: string, bestScore: string, worstText: string, worstScore: string) => string;
  topicsNlpLabel: string;
  negativeShort: string;
  filterAll: string;
  filterPos: string;
  filterMid: string;
  filterNeg: string;
  searchCommentsPlaceholder: string;
  noCommentsMatch: string;
  aiPanelTitle: string;
  aiPanelSub: string;
  riskIndexLabel: string;
  aiStrengthsTitle: string;
  aiWeaknessesTitle: string;
  aiNoWeaknesses: string;
  aiRootCausesTitle: string;
  generateAiPlanBtn: string;
  actionPlanTitle: string;
  actionPlanSub: string;
  actionItemUnit: string;
  actionPlaceholder: string;
  actionOwnerPlaceholder: string;
  addActionBtn: string;
  deleteActionAria: string;
  actionEmpty: string;
  responsiblePrefix: string;
  aiSuggestedBadge: string;
  priorityLabels: { high: string; medium: string; low: string };
  statusLabels: { pending: string; in_progress: string; done: string };
  overviewOverallMean: string;
  acrossCourses: (n: number) => string;
  avgParticipationSub: (pct: number) => string;
  overviewCoursesBelow: string;
  overviewWeakestSection: string;
  heatmapTitle: string;
  heatmapSub: string;
  exportAllExcel: string;
  exportExecutivePdf: string;
  heatmapCorner: string;
  heatmapCoursesUnit: string;
  heatmapAlertUnit: string;
  heatmapNotApplicable: string;
  systemicSectionsTitle: string;
  systemicSectionsSub: string;
  priorityReviewTitle: string;
  belowWord: string;
  noUrgentCourses: string;
  compareTitle: string;
  compareSub: string;
  compareSlot1: string;
  compareSlot2: string;
  compareSlot3: string;
  compareNone: string;
  radarTitle: string;
  radarSub: string;
  compareTrendTitle: string;
  compareTrendSub: string;
  noMultiTermData: string;
  compareTableTitle: string;
  metricCol: string;
  collegeLevelRow: string;
  instructorRow: string;
  overallMeanRow: string;
  participationRow: string;
  polarizationRow: string;
  notIncluded: string;
  pickAtLeastTwo: string;
  aiHubTitle: string;
  aiHubSub: string;
  aiOfflineBtn: string;
  aiGeminiBtn: string;
  geminiMissingWarn: string;
  topicClusteringTitle: string;
  topicClusteringSub: string;
  askAiTitle: string;
  overallAvgPill: string;
  youLabel: string;
  aiAdvisorLabel: string;
  aiThinking: string;
  chatPlaceholder: string;
  sendBtn: string;
  suggestedPrompts: readonly string[];
  aiWelcomeMsg: (courses: number, responses: number) => string;
  importModalTitle: string;
  importModalSub: string;
  tabFileUpload: string;
  tabGoogleForm: string;
  googleFormUrlLabel: string;
  googleFormUrlPlaceholder: string;
  googleFormGuideTitle: string;
  googleFormGuideSteps: readonly string[];
  connectGoogleFormBtn: string;
  connectingGoogleBtn: string;
  disconnectGoogleBtn: string;
  googleFormConnectedInfo: (url: string, lastSynced?: string) => string;
  defaultCollege: string;
  defaultLevel: string;
  defaultCourseName: string;
  defaultInstructor: string;
  defaultEnrolled: string;
  dropzoneTitle: string;
  dropzoneSub: string;
  downloadSampleBtn: string;
  clearImportedBtn: string;
  previewHeading: string;
  responsesBadge: string;
  previewSummary: (q: number, open: number, courses: number) => string;
  cancelBtn: string;
  confirmImportBtn: string;
  settingsTitle: string;
  settingsSub: string;
  thresholdSettingTitle: string;
  lenientLabel: string;
  strictLabel: string;
  restoreDefaultThreshold: string;
  autoSyncSettingTitle: string;
  autoSyncSub: string;
  autoSyncOptions: { s15: string; s30: string; s60: string; off: string };
  aiEngineSettingTitle: string;
  offlineNlpTitle: string;
  offlineNlpDesc: string;
  geminiApiTitle: string;
  geminiApiDesc: string;
  geminiKeyLabel: string;
  doneBtn: string;
  notFoundTitle: string;
  notFoundBody: string;
  backHomeBtn: string;
  percentileBadge: (pct: number) => string;
  medianLabel: string;
  medianOutliersNote: string;
  aiRiskReasoningTitle: string;
  aiNoRiskRules: string;
  aiAStarPlanTitle: string;
  aiAStarAboveThreshold: string;
  aiAStarHoursLabel: string;
  aiAStarProjectedMeanLabel: string;
  aiAStarNodesLabel: string;
  aiAStarEstimatesNote: string;
  overviewExcellentCourses: string;
  overviewExcellentHint: string;
  clustersSectionTitle: string;
  clustersSectionSub: string;
  clusterSelectCollegeLabel: string;
  clusterTitle: (idx: number, count: number) => string;
  clusterWeakestLabel: string;
  clusterAdminRec: (sectionName: string, count: number) => string;
  knapsackBudgetTitle: string;
  knapsackBudgetHoursLabel: string;
  knapsackDiffNote: string;
  knapsackNoFit: string;
  refCourseTitle: string;
  refCourseSub: string;
  refCourseDistance: string;
  refCourseOpenBtn: string;
  aiLearningTitle: string;
  aiLearningSub: string;
  aiLearningTransitionsLabel: string;
  aiLearningTopLeverageLabel: string;
}

export const UI_TEXT: Record<Language, UiDictionary> = {
  ar: {
    pageTitle: 'لوحة تحليل استبيانات الطلاب | جامعة شرق بورسعيد الأهلية',
    uniNameAr: 'جامعة شرق بورسعيد الأهلية',
    uniNameEn: 'EAST PORT SAID NATIONAL UNIVERSITY',
    collegeNameAr: 'كلية علوم الحاسب وتقنية المعلومات',
    collegeNameEn: 'FACULTY OF COMPUTER SCIENCE & INFORMATION TECHNOLOGY',
    heroEyebrow: 'نظام ضمان الجودة وتقييم المقررات بالذكاء الاصطناعي',
    heroTitle: 'لوحة تحليل استبيانات الطلاب',
    heroLead:
      'منظومة تحليل متكاملة لكليات الجامعة الخمس وفق عدد سنوات الدراسة الفعلي لكل كلية: مزامنة تلقائية، تشخيص ذكي بالـ AI، وتقارير PDF و Excel معتمدة.',
    importBtn: 'استيراد استبيان',
    settingsBtn: 'الإعدادات والـ AI',
    langToggleLabel: 'English',
    langToggleAria: 'Switch language to English',
    themeLightAria: 'تفعيل الوضع الفاتح',
    themeDarkAria: 'تفعيل الوضع الليلي',
    autoSyncActive: 'مزامنة تلقائية',
    qaDirectorBadge: 'وحدة ضمان الجودة',
    googleConnectedBadge: 'مربوط بـ Google Forms',
    aiEngineLabel: 'محرك الذكاء الاصطناعي',
    aiLocalShort: 'Arabic/EN NLP المحلي',
    aiGeminiShort: 'Gemini LLM',
    importedBadge: 'مقررات مستوردة',
    navCourses: 'لوحة المواد',
    navOverview: 'النظرة التنفيذية والخريطة الحرارية',
    navCompare: 'مقارنة المواد والاتجاهات',
    navAi: 'المستشار الذكي (AI)',
    footerUniversity: 'منظومة ضمان الجودة وتحليل الاستبيانات — جامعة شرق بورسعيد الأهلية',
    footerCoursesCount: 'المقررات المتاحة',
    footerImportedCount: 'مستورد فعليًا',
    footerThreshold: 'حد التنبيه',
    footerAutoSync: 'آخر مزامنة تلقائية',
    collegeLabel: 'الكلية',
    levelLabel: 'السنة / المستوى الدراسي',
    searchPlaceholder: 'ابحث باسم المادة أو اسم الدكتور...',
    sortLabel: 'ترتيب المواد',
    sortOptions: {
      mean_desc: 'الأعلى تقييمًا',
      mean_asc: 'الأقل تقييمًا (الأولوية)',
      participation_desc: 'الأعلى مشاركة',
      polarization_desc: 'الأكثر تباينًا في الآراء',
      trend_desc: 'الأكثر تحسنًا عن الترم السابق',
    },
    onlyAlertedBtn: 'مواد التنبيه فقط',
    thresholdShort: 'الحد',
    exportExcelBtn: 'تصدير Excel',
    exportPdfBtn: 'تصدير PDF',
    exportingPdfBtn: 'جاري تجهيز PDF...',
    editCourseMetaBtn: 'تعديل اسم المادة والدكتور',
    saveChangesBtn: 'حفظ التعديلات',
    courseNameLabel: 'اسم المقرر',
    kpiLevelAvg: 'متوسط المستوى',
    outOf5: 'من 5',
    kpiTotalResp: 'إجمالي الردود',
    inCourses: 'مقررات',
    kpiTopCourse: 'الأعلى تقييمًا',
    meanLabel: 'المتوسط',
    kpiAlertedCourses: 'مواد عليها تنبيه',
    belowThresholdHint: 'متوسط أقل من',
    comparisonTitle: 'مقارنة متوسطات المواد',
    legendLevelAvg: 'متوسط المستوى',
    legendThreshold: 'حد التنبيه',
    alertTag: 'تنبيه',
    coursesHeading: 'المقررات الدراسية',
    coursesSubtitle: 'اضغط على أي مقرر لعرض التحليل الإحصائي وتشخيص الذكاء الاصطناعي',
    emptyCoursesTitle: 'لا توجد مقررات مطابقة',
    emptyCoursesBody: 'لم يتم العثور على مواد تطابق شروط البحث أو الصلاحية الحالية في هذا المستوى.',
    resetFiltersBtn: 'إعادة ضبط البحث والفلاتر',
    cardImported: 'مستورد',
    cardPolarization: 'تباين',
    cardLowSample: 'عينة منخفضة',
    cardAlertPrefix: 'تنبيه: ',
    statResponses: 'رد',
    statParticipation: 'مشاركة',
    statQuestions: 'سؤال',
    openAnalysis: 'عرض التحليل الكامل',
    backToCourses: 'العودة إلى المقررات',
    importedDataBadge: 'بيانات مستوردة فعليًا',
    subjectAlertBanner: (score, thr) =>
      `تنبيه أكاديمي: متوسط المادة (${score}) أقل من حد التنبيه (${thr}) ويحتاج إلى مراجعة وإجراء تصحيحي.`,
    polarizationAlertBanner: (pol, std) =>
      `ملاحظة إحصائية: يوجد استقطاب وتباين ملحوظ في آراء الطلاب (مؤشر التباين ${pol}%، σ = ${std}) مما يشير لانقسام التجربة بين فئتين من الطلاب.`,
    autoDetectTitle: 'قراءة النموذج تلقائيًا',
    autoDetectBody: (secCount, qCount, openCount) =>
      `تم تحليل ${secCount} أقسام و${qCount} سؤال تقييمي (من ممتاز إلى ضعيف) و${openCount} سؤال مفتوح، مع حساب الانحراف المعياري ومؤشر المخاطرة.`,
    kpiRankZ: 'الترتيب و Z-Score',
    ofWord: 'من',
    higherWord: 'أعلى',
    lowerWord: 'أقل',
    byWord: 'بـ',
    kpiSampleRel: 'نسبة المشاركة والموثوقية',
    kpiStdDev: 'التباين والانحراف (σ)',
    polarizationPrefix: 'مؤشر الاستقطاب',
    kpiTrend: 'الاتجاه عن الترم السابق',
    trendImproved: 'تحسن ملحوظ',
    trendDeclined: 'تراجع يحتاج متابعة',
    trendStable: 'أداء مستقر',
    singleTerm: 'فصل دراسي واحد',
    trendPanelTitle: 'التطور الزمني عبر الفصول الدراسية',
    trendPanelSub: 'مقارنة أداء المقرر عبر 3 فصول دراسية متتالية مقارنة بحد التنبيه',
    thresholdLineLegend: 'حد التنبيه',
    sectionAvgTitle: 'متوسط كل محور',
    sectionPillAvg: 'المتوسط',
    commentsTitle: 'الردود المفتوحة وتحليل المشاعر والموضوعات',
    commentUnit: 'تعليق',
    bestWorstSummary: (bText, bScore, wText, wScore) =>
      `أعلى بند تقييمًا: «${bText}» (${bScore}). أقل بند: «${wText}» (${wScore}).`,
    topicsNlpLabel: 'الموضوعات المرصودة بالـ NLP:',
    negativeShort: 'سلبي',
    filterAll: 'الكل',
    filterPos: 'إيجابي',
    filterMid: 'محايد',
    filterNeg: 'يحتاج تحسين',
    searchCommentsPlaceholder: 'بحث في التعليقات...',
    noCommentsMatch: 'لا توجد تعليقات مطابقة للتصفية الحالية.',
    aiPanelTitle: 'التشخيص الذكي للمقرر (AI Diagnostics)',
    aiPanelSub: 'ربط تلقائي بين انخفاض المحاور، التباين الإحصائي، وتحليل تعليقات الطلاب',
    riskIndexLabel: 'مؤشر المخاطرة',
    aiStrengthsTitle: 'نقاط القوة المرصودة',
    aiWeaknessesTitle: 'نقاط الضعف والتنبيهات',
    aiNoWeaknesses: 'لا توجد نقاط ضعف حرجة أقل من حد التنبيه الحالي.',
    aiRootCausesTitle: 'الربط السببي (الأرقام + التعليقات)',
    generateAiPlanBtn: 'توليد خطة تحسين ذكية وإضافتها للمتابعة',
    actionPlanTitle: 'خطة التحسين والمتابعة (Action Plan)',
    actionPlanSub: 'توثيق الإجراءات التصحيحية للمقرر ومتابعة حالة تنفيذها لملف الجودة',
    actionItemUnit: 'إجراء',
    actionPlaceholder: 'أضف إجراءً تصحيحيًا جديدًا (مثلاً: توفير بنك أسئلة تدريبي قبل الميدترم)...',
    actionOwnerPlaceholder: 'المسؤول',
    addActionBtn: 'إضافة',
    deleteActionAria: 'حذف الإجراء',
    actionEmpty: 'لم تُضف إجراءات متابعة بعد. يمكنك الضغط على «توليد خطة تحسين ذكية» أعلاه أو إضافة إجراء يدويًا.',
    responsiblePrefix: 'المسؤول',
    aiSuggestedBadge: 'مقترح بالـ AI',
    priorityLabels: {
      high: 'أولوية عالية',
      medium: 'أولوية متوسطة',
      low: 'أولوية منخفضة',
    },
    statusLabels: {
      pending: 'قيد المراجعة',
      in_progress: 'جاري التنفيذ',
      done: 'مكتمل',
    },
    overviewOverallMean: 'المتوسط العام المتاح',
    acrossCourses: (n) => `عبر ${n} مقررًا`,
    avgParticipationSub: (pct) => `متوسط المشاركة ${pct}%`,
    overviewCoursesBelow: 'مقررات تحت الحد',
    overviewWeakestSection: 'أضعف محور متكرر',
    heatmapTitle: 'الخريطة الحرارية للكليات الخمس وسنوات الدراسة',
    heatmapSub: 'اضغط على أي خلية للانتقال مباشرة إلى مقررات الكلية والسنة الدراسية المحددة',
    exportAllExcel: 'تصدير Excel منسق',
    exportExecutivePdf: 'تصدير PDF تنفيذي',
    heatmapCorner: 'الكلية / السنة الدراسية',
    heatmapCoursesUnit: 'مواد',
    heatmapAlertUnit: 'تنبيه',
    heatmapNotApplicable: 'برنامج 4 سنوات',
    systemicSectionsTitle: 'أداء المحاور على مستوى الجامعة',
    systemicSectionsSub: 'ترتيب المحاور من الأقل تقييمًا لاكتشاف نقاط التحسين المؤسسية',
    priorityReviewTitle: 'أولوية المراجعة والتدخل السريع',
    belowWord: 'أقل من',
    noUrgentCourses: 'لا توجد مواد تحتاج لتدخل عاجل ضمن الحد الحالي.',
    compareTitle: 'مقارنة المقررات الدراسية جنبًا إلى جنب',
    compareSub: 'اختر مادتين أو ثلاث لمقارنة أداء المحاور الخمسة والتطور عبر الفصول الدراسية',
    compareSlot1: 'المادة الأولى',
    compareSlot2: 'المادة الثانية',
    compareSlot3: 'مادة ثالثة (اختياري)',
    compareNone: '— بدون —',
    radarTitle: 'مخطط الرادار للمحاور (Radar Chart)',
    radarSub: 'تمثيل بصري لنقاط القوة والفجوات بين المقررات المختارة',
    compareTrendTitle: 'تطور الأداء عبر الفصول',
    compareTrendSub: 'مقارنة المسار الزمني للمقررات المختارة مقابل حد التنبيه',
    noMultiTermData: 'لا تتوفر بيانات تاريخية متعددة الفصول للمواد المختارة.',
    compareTableTitle: 'جدول المقارنة الإحصائي التفصيلي',
    metricCol: 'المؤشر',
    collegeLevelRow: 'الكلية والمستوى',
    instructorRow: 'المحاضر',
    overallMeanRow: 'المتوسط العام',
    participationRow: 'نسبة المشاركة',
    polarizationRow: 'مؤشر التباين (Polarization)',
    notIncluded: 'غير متضمن',
    pickAtLeastTwo: 'اختر مادتين على الأقل لعرض المقارنة.',
    aiHubTitle: 'مركز الذكاء الاصطناعي والتحليل اللغوي (Hybrid AI)',
    aiHubSub: 'يعمل بالمحرك المحلي (بدون إنترنت) أو عبر Gemini LLM مع إخفاء كامل لهوية الطلاب',
    aiOfflineBtn: 'محلي Offline NLP',
    aiGeminiBtn: 'Gemini LLM API',
    geminiMissingWarn:
      'وضع Gemini مُفعّل لكن لم تدخل مفتاح API بعد — أدخله من «الإعدادات والـ AI» بالأعلى أو سيتم الرد بالمحرك المحلي تلقائيًا.',
    topicClusteringTitle: 'تحليل موضوعات التعليقات (Topic Clustering)',
    topicClusteringSub: 'تصنيف آلي للردود المفتوحة إلى 6 محاور أكاديمية وتوزيع مشاعرها',
    askAiTitle: 'اسأل المستشار الذكي',
    overallAvgPill: 'متوسط عام',
    youLabel: 'أنت',
    aiAdvisorLabel: 'المستشار الذكي',
    aiThinking: 'جاري تحليل البيانات وصياغة الإجابة...',
    chatPlaceholder: 'اكتب سؤالك عن النتائج...',
    sendBtn: 'إرسال',
    suggestedPrompts: [
      'أعطني ملخصًا تنفيذيًا للوضع العام',
      'ما هي أضعف المواد التي تحتاج مراجعة؟',
      'ما هي أكثر الشكاوى تكرارًا في تعليقات الطلاب؟',
      'اقترح خطة تحسين للمحور الأضعف',
      'ما المواد منخفضة المشاركة أو عالية التباين؟',
    ],
    aiWelcomeMsg: (courses, responses) =>
      `أهلاً بك في المستشار الذكي لضمان الجودة. أقرأ حاليًا بيانات ${courses} مقررًا عبر كليات الجامعة بإجمالي ${responses} استجابة طلابية. اسألني أي سؤال عن أداء المواد أو الشكاوى أو خطط التحسين.`,
    importModalTitle: 'استيراد أو ربط استبيان (Excel / CSV / Google Forms)',
    importModalSub:
      'ارفع ملف ردود مباشرة أو اربط رابط Google Sheets الخاص باستبيان Google Forms ليتم التحليل والمزامنة تلقائيًا.',
    tabFileUpload: 'رفع ملف Excel / CSV',
    tabGoogleForm: 'ربط مباشر بـ Google Forms',
    googleFormUrlLabel: 'رابط Google Sheet (CSV أو رابط الجدول المنشور أو Apps Script)',
    googleFormUrlPlaceholder: 'https://docs.google.com/spreadsheets/d/...',
    googleFormGuideTitle: 'طريقة ربط Google Form في 3 خطوات:',
    googleFormGuideSteps: [
      'افتح نموذج Google Form → تبويب الردود (Responses) → اضغط "الربط بجداول بيانات Google".',
      'من جدول Google Sheets اختر: ملف (File) ← مشاركة (Share) ← النشر على الويب (Publish to web) بصيغة CSV، أو اجعل المشاركة "أي شخص لديه الرابط".',
      'انسخ الرابط والصقه هنا؛ سيقرأ النظام الردود تلقائيًا ويجلب أي رد جديد مع المزامنة التلقائية.',
    ],
    connectGoogleFormBtn: 'فحص وربط الاستبيان الآن',
    connectingGoogleBtn: 'جاري الاتصال وقراءة الردود...',
    disconnectGoogleBtn: 'فصل الربط الحالي',
    googleFormConnectedInfo: (url, lastSynced) =>
      `مربوط حاليًا بالرابط: ${url}${lastSynced ? ` · آخر مزامنة: ${lastSynced}` : ''}`,
    defaultCollege: 'الكلية الافتراضية',
    defaultLevel: 'المستوى الدراسي الافتراضي',
    defaultCourseName: 'اسم المادة (إن لم يكن في عمود)',
    defaultInstructor: 'المحاضر',
    defaultEnrolled: 'إجمالي المسجلين',
    dropzoneTitle: 'اسحب ملف Excel أو CSV هنا، أو اضغط للاختيار',
    dropzoneSub: 'يدعم تقييمات (1–5) أو (ممتاز..ضعيف) أو (أوافق بشدة..لا أوافق بشدة) أو الإنجليزية',
    downloadSampleBtn: 'تنزيل ملف Excel نموذجي للاختبار',
    clearImportedBtn: 'مسح المستورد',
    previewHeading: 'معاينة الاكتشاف التلقائي للبيانات',
    responsesBadge: 'استجابة',
    previewSummary: (q, open, courses) =>
      `تم رصد ${q} سؤال تقييمي و ${open} عمود للتعليقات المفتوحة، وتوليد ${courses} مقرر جاهز للتحليل.`,
    cancelBtn: 'إلغاء',
    confirmImportBtn: 'اعتماد وإضافة للوحة',
    settingsTitle: 'إعدادات التحليل والذكاء الاصطناعي',
    settingsSub: 'خصص حد التنبيه الأكاديمي، تردد المزامنة التلقائية، ومحرك الذكاء الاصطناعي.',
    thresholdSettingTitle: 'حد التنبيه الأكاديمي (Threshold)',
    lenientLabel: '2.50 (متساهل)',
    strictLabel: '4.50 (صارم)',
    restoreDefaultThreshold: 'استعادة الافتراضي (3.50)',
    autoSyncSettingTitle: 'تردد المزامنة التلقائية (Auto-Sync)',
    autoSyncSub: 'يتحدث النظام تلقائيًا بدون الحاجة لزر تحديث يدوي، ويتزامن لحظيًا بين التبويبات.',
    autoSyncOptions: {
      s15: 'كل 15 ثانية',
      s30: 'كل 30 ثانية',
      s60: 'كل دقيقة',
      off: 'عند التغيير فقط',
    },
    aiEngineSettingTitle: 'محرك الذكاء الاصطناعي الهجين (Hybrid AI)',
    offlineNlpTitle: 'المحرك المحلي الذكي (Offline NLP)',
    offlineNlpDesc: 'تحليل مشاعر عربي/إنجليزي + استخراج الموضوعات + RAG محلي بدون إنترنت أو API Key.',
    geminiApiTitle: 'Google Gemini LLM (اختياري عبر API)',
    geminiApiDesc: 'يرسل ملخصًا إحصائيًا مجهول الهوية لنموذج Gemini لصياغة استشارات متقدمة.',
    geminiKeyLabel: 'مفتاح Gemini API (يُحفظ في الجلسة الحالية فقط للأمان)',
    doneBtn: 'تم',
    notFoundTitle: 'المادة غير موجودة',
    notFoundBody:
      'لم يتم العثور على الصفحة أو المقرر المطلوب. يمكنك العودة إلى لوحة الاستبيانات الرئيسية.',
    backHomeBtn: 'العودة إلى الرئيسية',
    percentileBadge: (pct) => `المرتبة المئينية: أعلى من ${pct}% من الأقران`,
    medianLabel: 'الوسيط',
    medianOutliersNote:
      'الوسيط (Median) لا يتأثر بالقيم الشاذة مقارنة بالمتوسط الحسابي عند وجود مقرر منخفض جدًا أو مرتفع جدًا.',
    aiRiskReasoningTitle: 'لماذا هذا المقرر في دائرة الخطر؟ (قواعد الاستنتاج)',
    aiNoRiskRules: 'لم تتفعل قواعد مخاطرة حرجة في قاعدة المعرفة لهذا المقرر.',
    aiAStarPlanTitle: 'خطة التحسين المقترحة (خوارزمية A*)',
    aiAStarAboveThreshold: 'المقرر يتجاوز حد الجودة المستهدف حاليًا ولا يحتاج تدخلاً عاجلاً.',
    aiAStarHoursLabel: 'إجمالي الساعات',
    aiAStarProjectedMeanLabel: 'المتوسط المتوقع',
    aiAStarNodesLabel: 'العقد المستكشفة',
    aiAStarEstimatesNote:
      'ملاحظة: قيم الأثر والساعات تقديرات استرشادية قابلة للتخصيص وليست قياسات تجريبية فعلية.',
    overviewExcellentCourses: 'مقررات متميزة (≥ 4.5)',
    overviewExcellentHint: 'تقييم 4.50 فأعلى',
    clustersSectionTitle: 'مجموعات المقررات ذات المشاكل المتشابهة (MST Clustering)',
    clustersSectionSub:
      'تجميع مقررات الكلية المختارة عبر شجرة Kruskal حسب المسافة الإقليدية بين محاور التقييم الخمسة.',
    clusterSelectCollegeLabel: 'اختر الكلية',
    clusterTitle: (idx, count) => `المجموعة #${idx} (${count} مقرر)`,
    clusterWeakestLabel: 'أضعف محور بالمتوسط',
    clusterAdminRec: (sectionName, count) =>
      `تدخل إداري واحد على محور «${sectionName}» يخدم ${count} مقررات في هذه المجموعة.`,
    knapsackBudgetTitle: 'خطة التحسين ضمن ميزانية الساعات (0/1 Knapsack DP)',
    knapsackBudgetHoursLabel: 'ميزانية الساعات المتاحة',
    knapsackDiffNote:
      'A* = أرخص خطة تصل إلى حد الجودة؛ Knapsack = أفضل تحسين ممكن ضمن ميزانيتك المتاحة.',
    knapsackNoFit: 'لا توجد تدخلات تناسب ميزانية الساعات المحددة.',
    refCourseTitle: 'مقرر مرجعي مشابه ناجح للتعلم منه (Dijkstra)',
    refCourseSub:
      'أقرب مقرر في نفس الكلية من حيث تشابه ملف التقييم الخماسي وبمتوسط لا يقل عن الحد + 0.30.',
    refCourseDistance: 'مسافة التشابه (Dijkstra)',
    refCourseOpenBtn: 'عرض المقرر المرجعي',
    aiLearningTitle: 'دورة وكيل التعلّم (Critic · Learning Element · Problem Generator)',
    aiLearningSub:
      'يقارن الناقد تطور المقرر الفعلي عبر الفصول، ويضبط عنصر التعلّم أوزان المحاور من بيانات الأقران، ويقترح مولّد المشكلات خطوة استكشافية.',
    aiLearningTransitionsLabel: 'تحولات فصول مُتعلَّم منها',
    aiLearningTopLeverageLabel: 'أعلى محور استجابة',
  },
  en: {
    pageTitle: 'Course Survey Analytics | East Port Said National University',
    uniNameAr: 'جامعة شرق بورسعيد الأهلية',
    uniNameEn: 'EAST PORT SAID NATIONAL UNIVERSITY',
    collegeNameAr: 'كلية علوم الحاسب وتقنية المعلومات',
    collegeNameEn: 'FACULTY OF COMPUTER SCIENCE & INFORMATION TECHNOLOGY',
    heroEyebrow: 'AI-Powered Academic Quality Assurance & Course Evaluation',
    heroTitle: 'Student Course Survey Analytics',
    heroLead:
      'Unified quality intelligence across all 5 EPUNU faculties with exact program years (4-year & 5-year), live auto-sync, hybrid AI diagnostics, and styled Excel & PDF exports.',
    importBtn: 'Import Survey',
    settingsBtn: 'Settings & AI',
    langToggleLabel: 'عربي',
    langToggleAria: 'التبديل إلى اللغة العربية',
    themeLightAria: 'Switch to light mode',
    themeDarkAria: 'Switch to dark mode',
    autoSyncActive: 'Auto-synced',
    qaDirectorBadge: 'Quality Assurance Unit',
    googleConnectedBadge: 'Google Forms Live',
    aiEngineLabel: 'AI Engine',
    aiLocalShort: 'Local Hybrid NLP',
    aiGeminiShort: 'Gemini LLM',
    importedBadge: 'Imported courses',
    navCourses: 'Courses Dashboard',
    navOverview: 'Executive Heatmap',
    navCompare: 'Compare & Trends',
    navAi: 'AI Quality Advisor',
    footerUniversity: 'Academic Quality & Survey Analytics — East Port Said National University',
    footerCoursesCount: 'Accessible courses',
    footerImportedCount: 'imported',
    footerThreshold: 'Alert threshold',
    footerAutoSync: 'Last auto-sync',
    collegeLabel: 'Faculty',
    levelLabel: 'Academic Year / Level',
    searchPlaceholder: 'Search by course title or instructor...',
    sortLabel: 'Sort courses',
    sortOptions: {
      mean_desc: 'Highest Rated',
      mean_asc: 'Lowest Rated (Priority)',
      participation_desc: 'Highest Participation',
      polarization_desc: 'Highest Polarization',
      trend_desc: 'Most Improved vs Prior Term',
    },
    onlyAlertedBtn: 'Flagged Only',
    thresholdShort: 'Limit',
    exportExcelBtn: 'Export Excel',
    exportPdfBtn: 'Export PDF',
    exportingPdfBtn: 'Generating PDF...',
    editCourseMetaBtn: 'Edit Course / Instructor',
    saveChangesBtn: 'Save Changes',
    courseNameLabel: 'Course Title',
    kpiLevelAvg: 'Level Average',
    outOf5: 'of 5',
    kpiTotalResp: 'Total Responses',
    inCourses: 'courses',
    kpiTopCourse: 'Top Rated Course',
    meanLabel: 'Mean',
    kpiAlertedCourses: 'Flagged Courses',
    belowThresholdHint: 'Mean below',
    comparisonTitle: 'Course Mean Comparison',
    legendLevelAvg: 'Level Mean',
    legendThreshold: 'Alert Threshold',
    alertTag: 'Flagged',
    coursesHeading: 'Courses',
    coursesSubtitle: 'Select any course to inspect full statistical breakdown and AI diagnostics',
    emptyCoursesTitle: 'No matching courses',
    emptyCoursesBody: 'No courses match the active search query, filters, or RBAC scope at this level.',
    resetFiltersBtn: 'Reset search & filters',
    cardImported: 'Imported',
    cardPolarization: 'Polarization',
    cardLowSample: 'Low Sample',
    cardAlertPrefix: 'Alert: ',
    statResponses: 'Responses',
    statParticipation: 'Turnout',
    statQuestions: 'Items',
    openAnalysis: 'View Full Analysis',
    backToCourses: 'Back to Courses',
    importedDataBadge: 'Live Imported Data',
    subjectAlertBanner: (score, thr) =>
      `Academic Alert: Course mean (${score}) is below the threshold (${thr}) and requires review and corrective action.`,
    polarizationAlertBanner: (pol, std) =>
      `Statistical Notice: Significant response polarization detected (Polarization = ${pol}%, σ = ${std}), indicating split student experiences.`,
    autoDetectTitle: 'Automatic Form Schema Detection',
    autoDetectBody: (secCount, qCount, openCount) =>
      `Detected ${secCount} evaluation dimensions, ${qCount} Likert-scale items (5 to 1), and ${openCount} open-ended prompts with standard deviation & risk scoring.`,
    kpiRankZ: 'Level Rank & Z-Score',
    ofWord: 'of',
    higherWord: 'above',
    lowerWord: 'below',
    byWord: 'by',
    kpiSampleRel: 'Turnout & Reliability',
    kpiStdDev: 'Spread & Std Dev (σ)',
    polarizationPrefix: 'Polarization Index',
    kpiTrend: 'Term-over-Term Trend',
    trendImproved: 'Notable improvement',
    trendDeclined: 'Decline — monitor closely',
    trendStable: 'Stable performance',
    singleTerm: 'Single semester data',
    trendPanelTitle: 'Multi-Semester Performance Trend',
    trendPanelSub: 'Course mean progression across 3 consecutive semesters vs alert threshold',
    thresholdLineLegend: 'Threshold',
    sectionAvgTitle: 'Section Averages',
    sectionPillAvg: 'Mean',
    commentsTitle: 'Open-Ended Responses, Sentiment & Topic Analysis',
    commentUnit: 'comments',
    bestWorstSummary: (bText, bScore, wText, wScore) =>
      `Highest rated item: "${bText}" (${bScore}). Lowest item: "${wText}" (${wScore}).`,
    topicsNlpLabel: 'NLP-Detected Topics:',
    negativeShort: 'Neg',
    filterAll: 'All',
    filterPos: 'Positive',
    filterMid: 'Neutral',
    filterNeg: 'Needs Improvement',
    searchCommentsPlaceholder: 'Search comments...',
    noCommentsMatch: 'No comments match the active filter.',
    aiPanelTitle: 'AI Course Diagnostics',
    aiPanelSub: 'Automated cross-modal correlation between section drops, dispersion, and student comments',
    riskIndexLabel: 'Risk Score',
    aiStrengthsTitle: 'Detected Strengths',
    aiWeaknessesTitle: 'Risks & Gaps',
    aiNoWeaknesses: 'No critical weaknesses detected below the active threshold.',
    aiRootCausesTitle: 'Root-Cause Correlation (Metrics + Text)',
    generateAiPlanBtn: 'Generate AI Improvement Plan & Track',
    actionPlanTitle: 'Corrective Action Plan & Tracking',
    actionPlanSub: 'Document quality interventions and monitor execution status for accreditation files',
    actionItemUnit: 'actions',
    actionPlaceholder: 'Add corrective action (e.g., publish midterm practice bank)...',
    actionOwnerPlaceholder: 'Owner',
    addActionBtn: 'Add',
    deleteActionAria: 'Delete action',
    actionEmpty: 'No action items recorded yet. Click "Generate AI Improvement Plan & Track" above or add one manually.',
    responsiblePrefix: 'Owner',
    aiSuggestedBadge: 'AI Suggested',
    priorityLabels: {
      high: 'High Priority',
      medium: 'Medium Priority',
      low: 'Low Priority',
    },
    statusLabels: {
      pending: 'Pending Review',
      in_progress: 'In Progress',
      done: 'Completed',
    },
    overviewOverallMean: 'Overall Accessible Mean',
    acrossCourses: (n) => `Across ${n} courses`,
    avgParticipationSub: (pct) => `Avg turnout ${pct}%`,
    overviewCoursesBelow: 'Courses Below Threshold',
    overviewWeakestSection: 'Weakest Systemic Dimension',
    heatmapTitle: '5-Faculty × Academic Year Performance Heatmap',
    heatmapSub: 'Click any cell to drill directly into that faculty and academic year',
    exportAllExcel: 'Export Styled Excel',
    exportExecutivePdf: 'Export Executive PDF',
    heatmapCorner: 'Faculty / Academic Year',
    heatmapCoursesUnit: 'courses',
    heatmapAlertUnit: 'flagged',
    heatmapNotApplicable: '4-Year Program',
    systemicSectionsTitle: 'Systemic Dimension Performance',
    systemicSectionsSub: 'Dimensions ranked lowest to highest to pinpoint university-wide bottlenecks',
    priorityReviewTitle: 'Urgent Review Priority Queue',
    belowWord: 'Below',
    noUrgentCourses: 'No courses require urgent intervention under the current threshold.',
    compareTitle: 'Side-by-Side Course Comparison',
    compareSub: 'Select 2 or 3 courses to compare all 5 evaluation dimensions and multi-term trajectories',
    compareSlot1: 'Course A',
    compareSlot2: 'Course B',
    compareSlot3: 'Course C (Optional)',
    compareNone: '— None —',
    radarTitle: 'Dimension Radar Comparison',
    radarSub: 'Visual comparison of strengths and gaps across selected courses',
    compareTrendTitle: 'Multi-Term Trajectory',
    compareTrendSub: 'Historical mean progression vs alert threshold',
    noMultiTermData: 'Multi-term historical data is unavailable for the selected courses.',
    compareTableTitle: 'Detailed Statistical Comparison',
    metricCol: 'Metric',
    collegeLevelRow: 'Faculty & Level',
    instructorRow: 'Instructor',
    overallMeanRow: 'Overall Mean',
    participationRow: 'Turnout Rate',
    polarizationRow: 'Polarization Index',
    notIncluded: 'N/A',
    pickAtLeastTwo: 'Select at least two courses to view comparison charts.',
    aiHubTitle: 'Hybrid AI & NLP Quality Center',
    aiHubSub: 'Runs on offline bilingual NLP or optional Gemini LLM with full student privacy anonymization',
    aiOfflineBtn: 'Offline Local NLP',
    aiGeminiBtn: 'Gemini LLM API',
    geminiMissingWarn:
      'Gemini mode is active without an API key — enter one in "Settings & AI" above or responses will fall back to the local NLP engine.',
    topicClusteringTitle: 'Comment Topic Clustering',
    topicClusteringSub: 'Automatic classification of open-ended responses across 6 academic dimensions',
    askAiTitle: 'Ask AI Quality Advisor',
    overallAvgPill: 'Overall Mean',
    youLabel: 'You',
    aiAdvisorLabel: 'AI Advisor',
    aiThinking: 'Analyzing survey metrics and composing answer...',
    chatPlaceholder: 'Ask about survey results...',
    sendBtn: 'Send',
    suggestedPrompts: [
      'Give me an executive summary of overall performance',
      'Which courses are flagged and need urgent review?',
      'What are the most recurring student complaints?',
      'Recommend an improvement plan for the weakest dimension',
      'Which courses have low turnout or high polarization?',
    ],
    aiWelcomeMsg: (courses, responses) =>
      `Welcome to the AI Quality Advisor. I am analyzing ${courses} accessible courses across university faculties totaling ${responses} student responses. Ask me about flagged courses, recurring complaints, or improvement actions.`,
    importModalTitle: 'Import or Link Survey (Excel / CSV / Google Forms)',
    importModalSub:
      'Upload response spreadsheets or link a live Google Forms response Sheet URL for automatic parsing & syncing.',
    tabFileUpload: 'Upload Excel / CSV',
    tabGoogleForm: 'Live Google Forms Link',
    googleFormUrlLabel: 'Google Sheet URL (Published CSV, Share URL, or Apps Script Web App)',
    googleFormUrlPlaceholder: 'https://docs.google.com/spreadsheets/d/...',
    googleFormGuideTitle: 'How to connect Google Forms in 3 steps:',
    googleFormGuideSteps: [
      'Open your Google Form → Responses tab → click "Link to Sheets".',
      'In Google Sheets: File → Share → Publish to web as CSV (or set Share to "Anyone with the link can view").',
      'Paste the link below; the system automatically fetches existing & new student responses on every auto-sync cycle.',
    ],
    connectGoogleFormBtn: 'Fetch & Link Google Form',
    connectingGoogleBtn: 'Connecting & parsing responses...',
    disconnectGoogleBtn: 'Disconnect Google Form',
    googleFormConnectedInfo: (url, lastSynced) =>
      `Live-linked to: ${url}${lastSynced ? ` · Last synced: ${lastSynced}` : ''}`,
    defaultCollege: 'Default Faculty',
    defaultLevel: 'Default Academic Year',
    defaultCourseName: 'Course Title (if no column)',
    defaultInstructor: 'Instructor',
    defaultEnrolled: 'Enrolled Students',
    dropzoneTitle: 'Drag & drop an Excel or CSV file here, or click to browse',
    dropzoneSub: 'Supports 1–5 scales, Arabic (ممتاز..ضعيف), or English (Excellent..Poor / Strongly Agree..)',
    downloadSampleBtn: 'Download Sample Excel Template',
    clearImportedBtn: 'Clear Imported',
    previewHeading: 'Auto-Detected Schema Preview',
    responsesBadge: 'responses',
    previewSummary: (q, open, courses) =>
      `Detected ${q} rating items and ${open} open-ended comment columns, generating ${courses} ready-to-analyze course(s).`,
    cancelBtn: 'Cancel',
    confirmImportBtn: 'Confirm & Add to Dashboard',
    settingsTitle: 'Analytics & AI Engine Settings',
    settingsSub: 'Configure alert threshold, auto-sync interval, and hybrid AI engine.',
    thresholdSettingTitle: 'Academic Alert Threshold',
    lenientLabel: '2.50 (Lenient)',
    strictLabel: '4.50 (Strict)',
    restoreDefaultThreshold: 'Reset Default (3.50)',
    autoSyncSettingTitle: 'Auto-Sync Interval',
    autoSyncSub: 'Data updates automatically without manual refresh buttons and syncs across browser tabs.',
    autoSyncOptions: {
      s15: 'Every 15s',
      s30: 'Every 30s',
      s60: 'Every 60s',
      off: 'On change only',
    },
    aiEngineSettingTitle: 'Hybrid AI Engine',
    offlineNlpTitle: 'Offline Local NLP Engine',
    offlineNlpDesc: 'Bilingual sentiment + topic clustering + grounded local RAG with zero internet or API key.',
    geminiApiTitle: 'Google Gemini LLM (Optional API)',
    geminiApiDesc: 'Sends anonymized aggregated statistics to Gemini for advanced executive insights.',
    geminiKeyLabel: 'Gemini API Key (stored in sessionStorage only)',
    doneBtn: 'Done',
    notFoundTitle: 'Course Not Found',
    notFoundBody:
      'The requested page or course could not be found. Return to the main dashboard to browse all courses.',
    backHomeBtn: 'Back to Home',
    percentileBadge: (pct) => `Percentile Rank: Higher than ${pct}% of peers`,
    medianLabel: 'Median',
    medianOutliersNote:
      'The median resists extreme outlier courses unlike the arithmetic mean when a single course scores unusually high or low.',
    aiRiskReasoningTitle: 'Why is this course at risk? (Inference Trace)',
    aiNoRiskRules: 'No critical risk inference rules fired for this course.',
    aiAStarPlanTitle: 'Proposed Improvement Plan (A*)',
    aiAStarAboveThreshold: 'Course already exceeds the quality threshold; no emergency intervention required.',
    aiAStarHoursLabel: 'Total Hours',
    aiAStarProjectedMeanLabel: 'Projected Mean',
    aiAStarNodesLabel: 'Nodes Expanded',
    aiAStarEstimatesNote:
      'Note: Effect sizes and hour costs are configurable planning estimates, not measured empirical data.',
    overviewExcellentCourses: 'Excellent Courses (≥ 4.5)',
    overviewExcellentHint: 'Score 4.50 or higher',
    clustersSectionTitle: 'Course Groups with Similar Profiles (MST Clustering)',
    clustersSectionSub:
      'Clusters courses in the selected faculty using Kruskal MST over 5-section Euclidean distance.',
    clusterSelectCollegeLabel: 'Select Faculty',
    clusterTitle: (idx, count) => `Group #${idx} (${count} courses)`,
    clusterWeakestLabel: 'Weakest Avg Dimension',
    clusterAdminRec: (sectionName, count) =>
      `One targeted intervention on the "${sectionName}" dimension serves ${count} course(s).`,
    knapsackBudgetTitle: 'Improvement Plan Within Hours Budget (0/1 Knapsack DP)',
    knapsackBudgetHoursLabel: 'Available Hours Budget',
    knapsackDiffNote:
      'A* = cheapest plan reaching threshold; Knapsack = best achievable improvement within your budget.',
    knapsackNoFit: 'No interventions fit within the selected hours budget.',
    refCourseTitle: 'Similar Successful Reference Course (Dijkstra)',
    refCourseSub:
      'Nearest course in the same faculty by shortest 5-section similarity path with mean ≥ threshold + 0.30.',
    refCourseDistance: 'Graph Path Distance',
    refCourseOpenBtn: 'Open Reference Course',
    aiLearningTitle: 'Learning Agent Cycle (Critic · Learning Element · Problem Generator)',
    aiLearningSub:
      'Critic benchmarks actual semester delta, Learning Element adapts empirical section responsiveness, and Problem Generator proposes exploration.',
    aiLearningTransitionsLabel: 'Observed Term Transitions',
    aiLearningTopLeverageLabel: 'Top Empirical Leverage',
  },
};
