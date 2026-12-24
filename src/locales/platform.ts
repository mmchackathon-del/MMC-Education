// Module imports and dependencies.
import type { Language } from '../types/i18n';
import type { SearchCategory } from '../types/search';

/**
 * Interface defining PlatformTranslations.
 */
export interface PlatformTranslations {
  // Search localized section.
  search: {
    triggerLabel: string;
    shortcutHint: string;
    modalTitle: string;
    modalSubtitle: string;
    inputPlaceholder: string;
    allCategories: string;
    previewBanner: string;
    emptyTitle: string;
    emptyBody: string;
    loading: string;
    close: string;
    categories: Record<SearchCategory, string>;
  };
  // Audit localized section.
  audit: {
    title: string;
    subtitle: string;
    previewNotice: string;
    searchPlaceholder: string;
    filterAll: string;
    domains: {
      security: string;
      academic: string;
      exam: string;
      finance: string;
    };
    tableHeaders: {
      timestamp: string;
      domain: string;
      action: string;
      summary: string;
      source: string;
    };
    emptyState: string;
    refresh: string;
  };
  // Print localized section.
  print: {
    printPdf: string;
    attendanceReportHeading: string;
    examResultsHeading: string;
    generatedOn: string;
  };
}

/**
 * Localized copy dictionary for platform en.
 */
export const platformEn: PlatformTranslations = {
  // Search localized section.
  search: {
    triggerLabel: 'Search platform',
    shortcutHint: 'Ctrl K',
    modalTitle: 'Platform Search',
    modalSubtitle: 'Results are strictly scoped to your active institution and role permissions.',
    inputPlaceholder: 'Search students, classes, subjects, courses, exams, or notices...',
    allCategories: 'All',
    previewBanner: 'Preview sample dataset active until live Supabase credentials are configured.',
    emptyTitle: 'No matching records found',
    emptyBody: 'Try another keyword or clear the category filter.',
    loading: 'Searching authorized records...',
    close: 'Close',
    categories: {
      students: 'Students',
      teachers: 'Teachers',
      classes: 'Classes',
      subjects: 'Subjects',
      courses: 'Courses',
      assignments: 'Assignments',
      examinations: 'Examinations',
      notices: 'Notices',
    },
  },
  // Audit localized section.
  audit: {
    title: 'Audit & Activity Logs',
    subtitle: 'Unified audit trail covering security role updates, academic edits, exam approvals, and financial events.',
    previewNotice: 'Preview sample audit records shown because Supabase is not configured in this environment.',
    searchPlaceholder: 'Filter logs by action, entity, or summary...',
    filterAll: 'All Domains',
    domains: {
      security: 'Security & Roles',
      academic: 'Academics',
      exam: 'Examinations',
      finance: 'Finance (Demo/Ledger)',
    },
    tableHeaders: {
      timestamp: 'Timestamp',
      domain: 'Domain',
      action: 'Action',
      summary: 'Summary',
      source: 'Source',
    },
    emptyState: 'No audit log entries match the selected filters.',
    refresh: 'Refresh',
  },
  // Print localized section.
  print: {
    printPdf: 'Print / Save PDF',
    attendanceReportHeading: 'Official Attendance Summary Report',
    examResultsHeading: 'Official Examination Results Register',
    generatedOn: 'Generated on',
  },
};

/**
 * Localized copy dictionary for platform ne.
 */
export const platformNe: PlatformTranslations = {
  // Search localized section.
  search: {
    triggerLabel: 'प्लेटफर्म खोज्नुहोस्',
    shortcutHint: 'Ctrl K',
    modalTitle: 'प्लेटफर्म खोज',
    modalSubtitle: 'नतिजाहरू तपाईंको सक्रिय संस्था र भूमिका अनुमतिभित्र मात्र सीमित छन्।',
    inputPlaceholder: 'विद्यार्थी, कक्षा, विषय, पाठ्यक्रम, परीक्षा वा सूचना खोज्नुहोस्...',
    allCategories: 'सबै',
    previewBanner: 'लाइभ सुपाबेस कन्फिगर नभएसम्म पूर्वावलोकन नमुना डेटा देखाइएको छ।',
    emptyTitle: 'कुनै मिल्दो अभिलेख भेटिएन',
    emptyBody: 'अर्को शब्द प्रयास गर्नुहोस् वा श्रेणी फिल्टर हटाउनुहोस्।',
    loading: 'अधिकृत अभिलेखहरू खोजिँदैछ...',
    close: 'बन्द गर्नुहोस्',
    categories: {
      students: 'विद्यार्थीहरू',
      teachers: 'शिक्षकहरू',
      classes: 'कक्षाहरू',
      subjects: 'विषयहरू',
      courses: 'पाठ्यक्रम',
      assignments: 'गृहकार्य',
      examinations: 'परीक्षाहरू',
      notices: 'सूचनाहरू',
    },
  },
  // Audit localized section.
  audit: {
    title: 'अडिट र गतिविधि लग',
    subtitle: 'सुरक्षा भूमिका परिवर्तन, शैक्षिक संशोधन, परीक्षा स्वीकृति र आर्थिक गतिविधिको एकीकृत अभिलेख।',
    previewNotice: 'यो वातावरणमा सुपाबेस जडान नभएकोले नमुना अडिट लग देखाइएको छ।',
    searchPlaceholder: 'कार्य, एकाइ वा सारांशद्वारा लग छान्नुहोस्...',
    filterAll: 'सबै क्षेत्र',
    domains: {
      security: 'सुरक्षा र भूमिका',
      academic: 'शैक्षिक',
      exam: 'परीक्षा',
      finance: 'आर्थिक (डेमो/लेजर)',
    },
    tableHeaders: {
      timestamp: 'समय',
      domain: 'क्षेत्र',
      action: 'कार्य',
      summary: 'सारांश',
      source: 'स्रोत',
    },
    emptyState: 'छानिएको फिल्टरसँग मेल खाने कुनै अडिट लग छैन।',
    refresh: 'ताजा पार्नुहोस्',
  },
  // Print localized section.
  print: {
    printPdf: 'प्रिन्ट / पीडीएफ सुरक्षित',
    attendanceReportHeading: 'आधिकारिक हाजिरी सारांश प्रतिवेदन',
    examResultsHeading: 'आधिकारिक परीक्षा नतिजा रजिस्टर',
    generatedOn: 'तयार मिति',
  },
};

/**
 * Returns localized platform-wide search, audit log, and print strings.
 */
export function getPlatformTranslations(language: Language): PlatformTranslations {
  return language === 'ne' ? platformNe : platformEn;
}
