import { createInitialPlannerState, SECTION_IDS } from '@/ai/search/improvementPlanner';
import {
  dijkstra,
  Graph,
  lowerBound,
  mergeSort,
  mstClusters,
  quickSort,
  topK,
  upperBound,
  type WeightedEdge,
} from '@/algorithms';
import { COLLEGES, MAX_LEVELS_COUNT } from '@/data/constants';
import { tCourseName, tInstructorName } from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type {
  College,
  Comment,
  FilterState,
  Language,
  Question,
  SentimentTone,
  Subject,
  SubjectPeerStats,
} from '@/types/survey';
import { calcParticipationRate } from './formatters';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  calculateZScore,
} from './statistics';

export function calculateAverage(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function isBelowThreshold(mean: number, threshold: number): boolean {
  return mean < threshold;
}

export function getGradeLabel(
  mean: number,
  threshold: number,
  lang: Language = 'ar'
): string {
  if (lang === 'en') {
    if (mean >= 4.3) return 'Excellent';
    if (mean >= 3.9) return 'Very Good';
    if (mean >= threshold) return 'Good';
    return 'Needs Review';
  }
  if (mean >= 4.3) return 'ممتاز';
  if (mean >= 3.9) return 'جيد جدًا';
  if (mean >= threshold) return 'جيد';
  return 'يحتاج مراجعة';
}

export function getCollegeInfo(collegeId: string): College | undefined {
  return COLLEGES.find((c) => c.id === collegeId);
}

export function getCollegeName(collegeId: string, lang: Language = 'ar'): string {
  const found = getCollegeInfo(collegeId);
  if (!found) return collegeId;
  return lang === 'en' ? found.nameEn : found.name;
}

/** إرجاع السنوات الدراسية الفعلية لكل كلية (4 سنوات للحاسبات والأعمال، 5 سنوات للهندسة والصيدلة والطب) */
export function getCollegeLevels(collegeId: string, lang: Language = 'ar'): string[] {
  const info = getCollegeInfo(collegeId);
  const count = info?.levelsCount ?? 4;
  return LEVELS_BY_LANG[lang].slice(0, count);
}

export function filterAndSortSubjects(
  subjects: Subject[],
  filters: FilterState,
  threshold: number
): Subject[] {
  const normalizedQuery = filters.search.trim().toLowerCase();

  const filtered = subjects.filter((subject) => {
    if (subject.college !== filters.college) return false;
    if (subject.level !== filters.level) return false;
    if (filters.onlyAlerted && !isBelowThreshold(subject.mean, threshold)) return false;

    if (normalizedQuery) {
      const hay = [
        subject.name,
        tCourseName(subject.name, 'en'),
        subject.instructor,
        tInstructorName(subject.instructor, 'en'),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  return mergeSort(filtered, (a, b) => {
    switch (filters.sortBy) {
      case 'mean_asc':
        return a.mean - b.mean;
      case 'participation_desc':
        return (
          (calcParticipationRate(b.respondents, b.enrolled) ?? -1) -
          (calcParticipationRate(a.respondents, a.enrolled) ?? -1)
        );
      case 'polarization_desc':
        return (
          calculatePolarizationIndex(calculateSubjectStdDev(b)) -
          calculatePolarizationIndex(calculateSubjectStdDev(a))
        );
      case 'trend_desc':
        return (
          calculateTrendDelta(b.termHistory) - calculateTrendDelta(a.termHistory)
        );
      case 'mean_desc':
      default:
        return b.mean - a.mean;
    }
  });
}

const numberAscending = (a: number, b: number) => a - b;
const numberDescending = (a: number, b: number) => b - a;

/**
 * فرز المصفوفات الرقمية عبر quickSort لأن استقرار الترتيب غير مطلوب للأرقام المجردة،
 * بخلاف مصفوفات الكائنات التي تُفرز عبر mergeSort المستقرة.
 */
export function countBelowThresholdViaBinarySearch(
  subjects: readonly Subject[],
  threshold: number
): number {
  if (subjects.length === 0) return 0;
  const sortedMeans = quickSort(
    subjects.map((s) => s.mean),
    numberAscending
  );
  return lowerBound(sortedMeans, threshold, numberAscending);
}

/** حساب عدد المقررات المتميزة (≥ 4.5 افتراضيًا) عبر quickSort الرقمي و upperBound */
export function countExcellentCoursesViaBinarySearch(
  subjects: readonly Subject[],
  minExcellentScore = 4.5
): number {
  if (subjects.length === 0) return 0;
  // فرز رقمي تنازلي بـ quickSort يتيح لـ upperBound إرجاع عدد العناصر الأكبر من أو تساوي الحد مباشرة
  const sortedDesc = quickSort(
    subjects.map((s) => s.mean),
    numberDescending
  );
  return upperBound(sortedDesc, minExcellentScore, numberDescending);
}

/** حساب الرتبة المئينية لمقرر مقارنةً بأقرانه عبر فرز الأرقام بـ quickSort و lowerBound */
export function getCoursePercentileRank(
  peerMeans: readonly number[],
  courseMeanScore: number
): number {
  if (peerMeans.length <= 1) return 100;
  const sortedMeans = quickSort(peerMeans, numberAscending);
  const strictlyBelow = lowerBound(sortedMeans, courseMeanScore, numberAscending);
  return Math.round((strictlyBelow / Math.max(1, sortedMeans.length - 1)) * 100);
}

function euclideanSectionDistance(vecA: Record<string, number>, vecB: Record<string, number>): number {
  let sqSum = 0;
  for (const sec of SECTION_IDS) {
    const diff = (vecA[sec] ?? 0) - (vecB[sec] ?? 0);
    sqSum += diff * diff;
  }
  return Math.sqrt(sqSum);
}

export interface CourseClusterGroup {
  members: Subject[];
  weakestSection: { id: string; mean: number } | undefined;
}

/** تجميع مقررات كلية إلى k مجموعات متشابهة عبر خوارزمية Kruskal MST و Union-Find و DFS */
export function clusterCollegeCourses(
  collegeSubjects: readonly Subject[],
  k = 3
): CourseClusterGroup[] {
  if (collegeSubjects.length === 0) return [];

  const vectors = collegeSubjects.map((s) => createInitialPlannerState(s).sectionMeans);
  const edges: WeightedEdge[] = [];

  for (let i = 0; i < collegeSubjects.length; i++) {
    const vecA = vectors[i]!;
    for (let j = i + 1; j < collegeSubjects.length; j++) {
      edges.push({ u: i, v: j, w: euclideanSectionDistance(vecA, vectors[j]!) });
    }
  }

  const effectiveK = Math.max(1, Math.min(k, collegeSubjects.length));
  const groups = mstClusters(collegeSubjects.length, edges, effectiveK);

  return groups.map((indices) => {
    const members = mergeSort(
      indices.map((idx) => collegeSubjects[idx]!).filter(Boolean),
      (a, b) => a.mean - b.mean
    );
    const sectionAvgs = SECTION_IDS.map((sec) => {
      const sum = members.reduce(
        (acc, m) => acc + (createInitialPlannerState(m).sectionMeans[sec] ?? m.mean),
        0
      );
      return { id: sec, mean: members.length > 0 ? sum / members.length : 0 };
    });
    const weakestSection = mergeSort(sectionAvgs, (a, b) => a.mean - b.mean)[0];
    return { members, weakestSection };
  });
}

export interface ReferenceCourseMatch {
  subject: Subject;
  distance: number;
}

/** إيجاد أقرب مقرر ناجح في نفس الكلية للتعلم منه عبر بيان 3-NN المتناثر وخوارزمية ديكسترا */
export function findNearestReferenceCourse(
  collegeSubjects: readonly Subject[],
  currentSubjectId: string,
  threshold: number,
  kNeighbors = 3
): ReferenceCourseMatch | null {
  const sourceIndex = collegeSubjects.findIndex((s) => s.id === currentSubjectId);
  if (sourceIndex < 0 || collegeSubjects.length < 2) return null;

  const vectors = collegeSubjects.map((s) => createInitialPlannerState(s).sectionMeans);
  const graph = new Graph(collegeSubjects.length);

  for (let i = 0; i < collegeSubjects.length; i++) {
    const vecA = vectors[i]!;
    const candidates: Array<{ v: number; w: number }> = [];
    for (let j = 0; j < collegeSubjects.length; j++) {
      if (i === j) continue;
      candidates.push({ v: j, w: euclideanSectionDistance(vecA, vectors[j]!) });
    }
    const nearest = topK(candidates, kNeighbors, (a, b) => a.w - b.w);
    nearest.forEach((edge) => {
      graph.addEdge(i, edge.v, edge.w);
    });
  }

  const { dist } = dijkstra(graph, sourceIndex);
  const targetMinMean = threshold + 0.3;

  let best: ReferenceCourseMatch | null = null;
  for (let i = 0; i < collegeSubjects.length; i++) {
    if (i === sourceIndex) continue;
    const candidate = collegeSubjects[i];
    const pathDist = dist[i] ?? Infinity;
    if (!candidate || !Number.isFinite(pathDist) || candidate.mean < targetMinMean) {
      continue;
    }
    if (!best || pathDist < best.distance) {
      best = { subject: candidate, distance: pathDist };
    }
  }

  return best;
}

export function getTotalQuestionsCount(subject: Subject): number {
  return subject.sections.reduce((acc, section) => acc + section.questions.length, 0);
}

export function getSubjectPeerStats(
  subjects: Subject[],
  subject: Subject
): SubjectPeerStats {
  const levelSubjects = subjects.filter(
    (item) => item.college === subject.college && item.level === subject.level
  );
  const peers = mergeSort(levelSubjects, (a, b) => b.mean - a.mean);

  const peerMeans = peers.map((item) => item.mean);
  const levelAverage = calculateAverage(peerMeans);
  const rankIndex = peers.findIndex((item) => item.id === subject.id);
  const rank = rankIndex >= 0 ? rankIndex + 1 : 0;

  return {
    peers,
    levelAverage,
    rank,
    diffFromLevel: subject.mean - levelAverage,
    zScore: calculateZScore(subject.mean, peerMeans),
  };
}

export function getQuestionExtremes(questions: Question[]): {
  best: Question | undefined;
  worst: Question | undefined;
} {
  if (questions.length === 0) {
    return { best: undefined, worst: undefined };
  }
  const best = questions.reduce((max, current) =>
    current.mean > max.mean ? current : max
  );
  const worst = questions.reduce((min, current) =>
    current.mean < min.mean ? current : min
  );
  return { best, worst };
}

export function getCommentCountsByTone(
  comments: Comment[]
): Record<SentimentTone, number> {
  return comments.reduce<Record<SentimentTone, number>>(
    (acc, comment) => {
      acc[comment.tone] += 1;
      return acc;
    },
    { pos: 0, mid: 0, neg: 0 }
  );
}

export interface MatrixCell {
  collegeId: string;
  levelIndex: number;
  isApplicable: boolean;
  mean: number;
  count: number;
  alertedCount: number;
  respondents: number;
}

/** بناء مصفوفة الخريطة الحرارية (الكليات الخمس × السنوات الدراسية 1..5) */
export function getCollegeLevelMatrix(
  subjects: Subject[],
  threshold: number
): MatrixCell[] {
  const cells: MatrixCell[] = [];

  COLLEGES.forEach((college) => {
    for (let levelIndex = 0; levelIndex < MAX_LEVELS_COUNT; levelIndex++) {
      const isApplicable = levelIndex < college.levelsCount;
      const cellSubjects = isApplicable
        ? subjects.filter((s) => s.college === college.id && s.level === levelIndex)
        : [];
      const mean = calculateAverage(cellSubjects.map((s) => s.mean));
      const alertedCount = countBelowThresholdViaBinarySearch(
        cellSubjects,
        threshold
      );
      const respondents = cellSubjects.reduce((acc, s) => acc + s.respondents, 0);

      cells.push({
        collegeId: college.id,
        levelIndex,
        isApplicable,
        mean,
        count: cellSubjects.length,
        alertedCount,
        respondents,
      });
    }
  });

  return cells;
}

export interface SystemicSectionStat {
  id: string;
  name: string;
  mean: number;
  occurrences: number;
  belowThresholdCount: number;
}

/** تجميع متوسطات المحاور عبر جميع المواد لاكتشاف نقاط الاختناق العامة */
export function getSystemicSectionStats(
  subjects: Subject[],
  threshold: number
): SystemicSectionStat[] {
  const bucket = new Map<
    string,
    { id: string; name: string; sum: number; count: number; low: number }
  >();

  subjects.forEach((subject) => {
    subject.sections.forEach((section) => {
      const existing = bucket.get(section.id) ?? {
        id: section.id,
        name: section.name,
        sum: 0,
        count: 0,
        low: 0,
      };
      existing.sum += section.mean;
      existing.count += 1;
      if (section.mean < threshold) {
        existing.low += 1;
      }
      bucket.set(section.id, existing);
    });
  });

  const stats = Array.from(bucket.values()).map((entry) => ({
    id: entry.id,
    name: entry.name,
    mean: entry.count > 0 ? entry.sum / entry.count : 0,
    occurrences: entry.count,
    belowThresholdCount: entry.low,
  }));

  return mergeSort(stats, (a, b) => a.mean - b.mean);
}
