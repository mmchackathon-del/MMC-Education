// Module imports and dependencies.
import type { Language } from '../types/i18n';
import { isDashboardPath, matchKnownRoute, normalizePath } from './routing';

/**
 * Interface defining RouteSeoMeta.
 */
export interface RouteSeoMeta {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  isPublicIndexable: boolean;
}

/**
 * Static public indexable routes configuration mapping.
 */
const PUBLIC_INDEXABLE_ROUTES = new Set(['/', '/services', '/institutions', '/learning']);

/**
 * Module constant for route titles.
 */
const ROUTE_TITLES: Record<string, { en: string; ne: string; descEn: string; descNe: string }> = {
  '/': {
    en: 'Siksha Nepal — Unified Education Ecosystem for Nepal',
    ne: 'शिक्षा नेपाल — नेपालका लागि एकीकृत शिक्षा प्रणाली',
    descEn:
      'Bilingual Nepali and English digital platform unifying school management, academics, LMS, examinations, fee administration, and school communication across Nepal.',
    descNe:
      'नेपालभरका विद्यालय र कलेजका लागि प्रशासन, शैक्षिक व्यवस्थापन, सिकाइ प्रणाली, परीक्षा, शुल्क व्यवस्थापन र सञ्चारलाई जोड्ने द्विभाषी डिजिटल प्लेटफर्म।',
  },
  '/services': {
    en: 'Education Services | Siksha Nepal',
    ne: 'शैक्षिक सेवाहरू | शिक्षा नेपाल',
    descEn:
      'Explore institution administration, attendance, timetables, LMS coursework, examinations, and parent communication modules.',
    descNe:
      'संस्था व्यवस्थापन, हाजिरी, समयतालिका, सिकाइ सामग्री, परीक्षा र अभिभावक सञ्चार सेवाहरू हेर्नुहोस्।',
  },
  '/institutions': {
    en: 'For Schools & Colleges | Siksha Nepal',
    ne: 'विद्यालय र कलेजका लागि | शिक्षा नेपाल',
    descEn:
      'Built for basic schools, secondary schools, +2 colleges, community campuses, and multi-campus networks across all seven provinces of Nepal.',
    descNe:
      'सातै प्रदेशका आधारभूत, माध्यमिक, उच्च माध्यमिक (+२) र सामुदायिक क्याम्पसहरूका लागि तयार।',
  },
  '/learning': {
    en: 'Learning Platform | Siksha Nepal',
    ne: 'सिकाइ प्लेटफर्म | शिक्षा नेपाल',
    descEn:
      'Structured bilingual curriculum lessons, assignments, and low-bandwidth digital study workspaces for students and teachers in Nepal.',
    descNe:
      'विद्यार्थी र शिक्षकका लागि कम इन्टरनेट गतिमा चल्ने द्विभाषी पाठ, गृहकार्य र अध्ययन कार्यक्षेत्र।',
  },
  '/login': {
    en: 'Sign In | Siksha Nepal',
    ne: 'लगइन | शिक्षा नेपाल',
    descEn: 'Sign in to your Siksha Nepal institution workspace.',
    descNe: 'आफ्नो शिक्षा नेपाल संस्थागत कार्यक्षेत्रमा लगइन गर्नुहोस्।',
  },
  '/register': {
    en: 'Create Account | Siksha Nepal',
    ne: 'खाता खोल्नुहोस् | शिक्षा नेपाल',
    descEn: 'Register an account for Siksha Nepal.',
    descNe: 'शिक्षा नेपालमा नयाँ खाता दर्ता गर्नुहोस्।',
  },
  '/forgot-password': {
    en: 'Forgot Password | Siksha Nepal',
    ne: 'पासवर्ड बिर्सनुभयो | शिक्षा नेपाल',
    descEn: 'Request a password reset link.',
    descNe: 'पासवर्ड रिसेट लिङ्क अनुरोध गर्नुहोस्।',
  },
  '/reset-password': {
    en: 'Reset Password | Siksha Nepal',
    ne: 'पासवर्ड रिसेट | शिक्षा नेपाल',
    descEn: 'Update your account password.',
    descNe: 'आफ्नो खाताको पासवर्ड परिवर्तन गर्नुहोस्।',
  },
  '/verify-email': {
    en: 'Verify Email | Siksha Nepal',
    ne: 'इमेल प्रमाणीकरण | शिक्षा नेपाल',
    descEn: 'Confirm your email address.',
    descNe: 'आफ्नो इमेल ठेगाना प्रमाणित गर्नुहोस्।',
  },
  '/auth/callback': {
    en: 'Signing In | Siksha Nepal',
    ne: 'साइन इन हुँदैछ | शिक्षा नेपाल',
    descEn: 'Completing authentication with your account provider.',
    descNe: 'प्रमाणीकरण प्रक्रिया पूरा हुँदैछ।',
  },
  '/dashboard': {
    en: 'Dashboard | Siksha Nepal',
    ne: 'ड्यासबोर्ड | शिक्षा नेपाल',
    descEn: 'Role-specific educational operations workspace.',
    descNe: 'भूमिका आधारित शैक्षिक सञ्चालन ड्यासबोर्ड।',
  },
  '/dashboard/institutions': {
    en: 'Institutions | Siksha Nepal',
    ne: 'संस्थाहरू | शिक्षा नेपाल',
    descEn: 'Manage educational institutions, campuses, sessions, and departments.',
    descNe: 'शैक्षिक संस्था, सत्र र विभागहरू व्यवस्थापन गर्नुहोस्।',
  },
  '/dashboard/institutions/detail': {
    en: 'Institution Profile | Siksha Nepal',
    ne: 'संस्थाको विवरण | शिक्षा नेपाल',
    descEn: 'Configure institution profile, classes, sessions, and staff memberships.',
    descNe: 'संस्थाको प्रोफाइल, कक्षा, सत्र र कर्मचारी सदस्यता कन्फिगर गर्नुहोस्।',
  },
  '/dashboard/academics': {
    en: 'Academics | Siksha Nepal',
    ne: 'शैक्षिक व्यवस्थापन | शिक्षा नेपाल',
    descEn: 'Manage classes, subjects, student admissions, attendance, and timetables.',
    descNe: 'कक्षा, विषय, विद्यार्थी भर्ना, हाजिरी र समयतालिका व्यवस्थापन।',
  },
  '/dashboard/lms': {
    en: 'Learning Management (LMS) | Siksha Nepal',
    ne: 'सिकाइ प्रणाली | शिक्षा नेपाल',
    descEn: 'Manage courses, lessons, assignments, grading, and student study progress.',
    descNe: 'पाठ्यक्रम, पाठ, गृहकार्य, मूल्याङ्कन र विद्यार्थी प्रगति।',
  },
  '/dashboard/exams': {
    en: 'Examinations & Results | Siksha Nepal',
    ne: 'परीक्षा र नतिजा | शिक्षा नेपाल',
    descEn: 'Configure grading rules, enter marks, approve results, and print report cards.',
    descNe: 'ग्रेडिङ मापदण्ड, अंक प्रविष्टि, नतिजा प्रकाशन र लब्धाङ्कपत्र।',
  },
  '/dashboard/finance': {
    en: 'Finance & Fees | Siksha Nepal',
    ne: 'आर्थिक तथा शुल्क | शिक्षा नेपाल',
    descEn: 'Manage institutional fee structures, student accounts, payment verification, and receipts.',
    descNe: 'संस्थागत शुल्क संरचना, विद्यार्थी खाता, भुक्तानी प्रमाणीकरण र रसिद व्यवस्थापन।',
  },
  '/dashboard/communication': {
    en: 'Communication & Notices | Siksha Nepal',
    ne: 'सञ्चार र सूचना | शिक्षा नेपाल',
    descEn: 'Publish institutional notices, message staff and parents, and manage alerts.',
    descNe: 'सूचना प्रकाशन, सन्देश र अलर्ट व्यवस्थापन।',
  },
  '/dashboard/audit': {
    en: 'Audit & Activity Logs | Siksha Nepal',
    ne: 'अडिट र गतिविधि लग | शिक्षा नेपाल',
    descEn: 'Inspect security, academic, examination, and financial audit logs.',
    descNe: 'सुरक्षा, शैक्षिक, परीक्षा र आर्थिक अडिट लगहरू हेर्नुहोस्।',
  },
  '/dashboard/profile': {
    en: 'My Profile | Siksha Nepal',
    ne: 'मेरो प्रोफाइल | शिक्षा नेपाल',
    descEn: 'Manage your account profile and security details.',
    descNe: 'आफ्नो प्रोफाइल र सुरक्षा विवरण व्यवस्थापन गर्नुहोस्।',
  },
  '/dashboard/users': {
    en: 'Users & Access | Siksha Nepal',
    ne: 'प्रयोगकर्ता व्यवस्थापन | शिक्षा नेपाल',
    descEn: 'Manage institution users, roles, account status, and parent-student links.',
    descNe: 'प्रयोगकर्ता, भूमिका, खाता स्थिति र अभिभावक समन्वय।',
  },
  '/dashboard/roles': {
    en: 'Roles & Permissions | Siksha Nepal',
    ne: 'भूमिका र अनुमति | शिक्षा नेपाल',
    descEn: 'Review role-based access control permissions.',
    descNe: 'भूमिका आधारित पहुँच नियन्त्रण अनुमतिहरू।',
  },
  '/dashboard/architecture': {
    en: 'Architecture & Design System | Siksha Nepal',
    ne: 'संरचना र डिजाइन प्रणाली | शिक्षा नेपाल',
    descEn: 'Inspect theme tokens, Unicode typography scale, and UI components.',
    descNe: 'थिम टोकन, युनिकोड टाइपोग्राफी र यूआई कम्पोनेन्ट सन्दर्भ।',
  },
  '/dashboard/settings': {
    en: 'Settings | Siksha Nepal',
    ne: 'सेटिङ्स | शिक्षा नेपाल',
    descEn: 'Configure display language and inspect backend readiness.',
    descNe: 'भाषा र प्रणाली कन्फिगरेसन व्यवस्थापन गर्नुहोस्।',
  },
};

/**
 * Computes route-scoped document title, description, and crawler robots policy.
 * Private dashboard and auth routes strictly return `noindex, nofollow`.
 */
export function getRouteSeoMeta(rawPathname: string, language: Language): RouteSeoMeta {
  const normalized = normalizePath(rawPathname);
  const matched = matchKnownRoute(normalized);
  const entry = matched ? ROUTE_TITLES[matched] : undefined;

  const isPublicIndexable = matched !== null && PUBLIC_INDEXABLE_ROUTES.has(matched) && !isDashboardPath(normalized);
  const robots: 'index, follow' | 'noindex, nofollow' = isPublicIndexable
    ? 'index, follow'
    : 'noindex, nofollow';

  if (!entry) {
    return {
      title: language === 'ne' ? 'पृष्ठ भेटिएन | शिक्षा नेपाल' : 'Page Not Found | Siksha Nepal',
      description: ROUTE_TITLES['/']![language === 'ne' ? 'descNe' : 'descEn'],
      robots: 'noindex, nofollow',
      isPublicIndexable: false,
    };
  }

  return {
    title: language === 'ne' ? entry.ne : entry.en,
    description: language === 'ne' ? entry.descNe : entry.descEn,
    robots,
    isPublicIndexable,
  };
}
