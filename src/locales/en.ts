// Module imports and dependencies.
import type { TranslationDictionary } from '../types';

/**
 * Complete English translation dictionary for the Siksha Nepal interface.
 */
export const en: TranslationDictionary = {
  // Meta localized section.
  meta: {
    siteName: 'Siksha Nepal',
    tagline: 'Unified Education Ecosystem for Nepal',
  },
  // A11y localized section.
  a11y: {
    skipToContent: 'Skip to main content',
    mainNavigation: 'Primary navigation',
    mobileNavigation: 'Mobile navigation',
    dashboardNavigation: 'Dashboard navigation',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    switchLanguage: 'Switch interface language',
    breadcrumb: 'Breadcrumb',
    toggleSidebar: 'Toggle sidebar navigation',
    rolePerspective: 'Preview perspective selector',
    languageGroup: 'Language selection',
  },
  // Nav localized section.
  nav: {
    overview: 'Overview',
    services: 'Services',
    institutions: 'Institutions',
    academics: 'Academics',
    lms: 'Learning (LMS)',
    exams: 'Exams & Results',
    finance: 'Finance & Fees',
    communication: 'Communication',
    audit: 'Audit Logs',
    learning: 'Learning',
    contact: 'Contact',
    dashboard: 'Dashboard',
    backToSite: 'Public Site',
    profile: 'My Profile',
    users: 'Users & Access',
    roles: 'Roles & Permissions',
    architecture: 'Architecture',
    settings: 'Settings',
  },
  // Common localized section.
  common: {
    languageEn: 'EN',
    languageNe: 'ने',
    exploreServices: 'Explore Services',
    openDashboard: 'Open Dashboard',
    viewArchitecture: 'Design System',
    learnMore: 'Learn more',
    backHome: 'Back to Home',
    reset: 'Reset',
    clearFilters: 'Clear filters',
    statusActive: 'Active',
    statusPending: 'Pending',
    statusReady: 'Ready',
    statusNotConfigured: 'Not configured',
    all: 'All',
    searchPlaceholder: 'Search records...',
    noResults: 'No matching records found.',
    imageFallbackLabel: 'Illustration unavailable',
    save: 'Save',
  },
  // Hero localized section.
  hero: {
    contextLine: 'Nepal Education Platform',
    title: 'A dependable digital foundation for schools and colleges across Nepal',
    subtitle:
      'Built to bring institutional administration, classroom teaching, family communication, and student learning onto one bilingual, accessible platform designed for Nepal’s academic context.',
    primaryCta: 'Explore Workspace',
    secondaryCta: 'View Services',
    imageAlt:
      'Modern sunlit campus courtyard in Kathmandu Valley where Nepali students study together with notebooks and laptops',
    caption: 'Designed for Grade 1 to 12 schools, colleges, and community campuses across all seven provinces.',
  },
  // Intro localized section.
  intro: {
    sectionLabel: 'Platform Introduction',
    title: 'Structured to grow carefully from foundation to full academic operations',
    lead:
      'Educational institutions across Nepal need reliable software that works in both English and Nepali, runs smoothly on modest bandwidth, and stays organized across academic operations, learning, examinations, and communication.',
    pillars: [
      {
        number: '01',
        title: 'Bilingual from day one',
        description:
          'Available in both English and native Nepali Unicode so schools, staff, and families can work in the language they prefer.',
      },
      {
        number: '02',
        title: 'Built for everyday use',
        description:
          'Designed for educators, administrators, guardians, and students with a clean interface that stays legible across devices.',
      },
      {
        number: '03',
        title: 'Extensible architecture',
        description:
          'Strict TypeScript and environment-based configuration keep institutional operations organized, scalable, and maintainable.',
      },
    ],
  },
  // Services localized section.
  services: {
    sectionLabel: 'Education Services',
    title: 'Integrated modules across the ecosystem',
    subtitle:
      'Six coordinated service areas operating on a unified role-based academic and communication architecture.',
    pageTitle: 'Education Services Overview',
    pageLead:
      'Explore how Siksha Nepal organizes school administration, classroom instruction, family updates, and digital learning into coherent modules built on a single architecture.',
    items: [
      {
        number: '01',
        category: 'Administration',
        title: 'Institution & Campus Governance',
        description:
          'Academic calendars, staff records, and policy documents to Nepalese school and college workflows.',
        outcome: 'Consistent records across branches and academic sessions',
      },
      {
        number: '02',
        category: 'Academics',
        title: 'Curriculum & Lesson Planning',
        description:
          'Structured syllabus, subject allocations, weekly timetables, and classroom resources.',
        outcome: 'Clear term planning for principals and teachers',
      },
      {
        number: '03',
        category: 'Operations',
        title: 'Attendance & Daily Schedules',
        description:
          'Streamlined roll calls, holiday schedules aligned with B.S and A.D dates, and tracking designed for mobile use.',
        outcome: 'Reduced manual ledger work for faculty staff',
      },
      {
        number: '04',
        category: 'Assessment',
        title: 'Examinations & Grading Frameworks',
        description:
          'Configurable evaluation criteria, grade sheets, term progress reports, and transparent calculation workflows.',
        outcome: 'Accurate, auditable student progress histories',
      },
      {
        number: '05',
        category: 'Community',
        title: 'Parent & Guardian Communication',
        description:
          'Clear bilingual notices, meeting schedules, and progress digests.',
        outcome: 'Direct, readable updates for every household',
      },
      {
        number: '06',
        category: 'Learning',
        title: 'Digital Library & Self-Study',
        description:
          'Organized reading lists, assignment submissions, and structured study materials accessible on low-bandwidth connections too.',
        outcome: 'Focused study spaces inside and outside class',
      },
    ],
  },
  // Features localized section.
  features: {
    sectionLabel: 'Platform Capabilities',
    title: 'Engineering standards enforced across the platform',
    subtitle:
      'Every module in Siksha Nepal upholds strict standards for accessibility, theme consistency, localization, security, and maintainability.',
    imageAlt:
      'Nepali secondary school students collaborating over notebooks and a laptop while a teacher guides discussion in a sunlit classroom',
    items: [
      {
        title: 'English & Nepali Unicode Support',
        description:
          'Full interface dictionaries maintain key parity across English and Devanagari Unicode with proper fallback typography.',
        detail: 'Instant language toggle persisted locally without reloading active screens.',
      },
      {
        title: 'Accessible Responsive Layout',
        description:
          'Semantic landmarks, keyboard focus outlines, and touch-friendly controls adapt cleanly from phones to wide desktops.',
        detail: 'Built around 44px minimum touch targets and WCAG-conscious contrast tokens.',
      },
      {
        title: 'Reusable Interface Primitives',
        description:
          'Shared buttons, inputs, tables, modals, and status banners keep workflows consistent across every module.',
        detail: 'Centralized styling tokens simplify branding adjustments and maintenance.',
      },
      {
        title: 'Environment & Storage Integrity',
        description:
          'Runtime checks validate Supabase configuration safely on the client without exposing private secrets.',
        detail: 'Role-based access controls and row-level policies protect institutional records.',
      },
      {
        title: 'Lazy-Loaded Routing Shell',
        description:
          'Route-level code splitting keeps initial downloads compact for schools working on modest regional bandwidth.',
        detail: 'Each dashboard workspace loads only when a user opens that module.',
      },
    ],
  },
  // Institutions localized section.
  institutions: {
    sectionLabel: 'For Institutions',
    title: 'Designed for the full range of Nepali educational institutions',
    subtitle:
      'Adaptable workspace structures serving basic schools, higher secondary colleges, community campuses, and multi-campus networks.',
    pageTitle: 'Institution-Focused Architecture',
    pageLead:
      'Understand how a single cohesive frontend shell serves administrators, educators, students, and families without overwhelming any single role.',
    imageAlt:
      'Two Nepali educators reviewing curriculum binders and a tablet together inside a bright minimalist faculty office',
    types: [
      {
        code: '01',
        title: 'Basic & Secondary Schools',
        summary: [
          'Supports grades 1–10 with structured class sections',
          'Daily teacher coordination',
          'Concise bilingual parent circulars',
        ],
        audience: 'Headteachers, class teachers, parents',
      },
      {
        code: '02',
        title: 'Higher Secondary Colleges (+2)',
        summary: [
          'Accommodates science, management, humanities, and education streams',
          'Faculty-level schedules',
          'Exam readiness views',
        ],
        audience: 'Academic coordinators, lecturers, students',
      },
      {
        code: '03',
        title: 'Community & Technical Campuses',
        summary: [
          'Clear semester structures',
          'Resource organization',
          'Low-bandwidth accessibility suited for regional campuses',
        ],
        audience: 'Campus chiefs, registrars, learners',
      },
      {
        code: '04',
        title: 'Multi-Campus School Networks',
        summary: [
          'Consistent design tokens across campuses',
          'Uniform navigation patterns',
          'Familiar tools for staff moving between campuses',
        ],
        audience: 'Directors, operations leads, IT teams',
      },
    ],
    metrics: [
      {
        value: '8',
        label: 'Integrated platform modules',
        context: 'Academics, LMS, exams, finance, communication, and audit',
      },
      {
        value: '2',
        label: 'Built-in languages',
        context: 'English and Nepali Unicode ready',
      },
      {
        value: '7',
        label: 'Provinces addressed',
        context: 'Built for urban and regional connectivity',
      },
      {
        value: '4',
        label: 'Core user groups',
        context: 'Admins, teachers, students, and parents',
      },
    ],
  },
  // Learning localized section.
  learning: {
    sectionLabel: 'Learning Platform',
    title: 'A calm, distraction-free environment built for focused study',
    subtitle:
      'Structured learning workspaces prioritize clear typography, organized reading paths, and straightforward assignment feedback.',
    pageTitle: 'Learning Platform Introduction',
    pageLead:
      'Effective digital education avoids visual clutter. Our learning workspace blueprint puts reading legibility, predictable navigation, and bilingual clarity first.',
    imageAlt:
      'Quiet university library reading room in Nepal with tall timber bookshelves and students studying in natural window light',
    stages: [
      {
        step: 'Step 01',
        title: 'Organize curriculum & resources',
        description:
          'Teachers structure subjects into clear chapters, attach verified reading materials, and share bilingual guidance for every class.',
      },
      {
        step: 'Step 02',
        title: 'Guide daily practice & participation',
        description:
          'Students navigate assigned tasks, revision notes, and schedules from a single uncluttered workspace on desktop or phone.',
      },
      {
        step: 'Step 03',
        title: 'Review progress with clarity',
        description:
          'Faculty and parents gain structured summaries of coursework completion and upcoming milestones without noisy dashboards.',
      },
    ],
  },
  // Cta localized section.
  cta: {
    sectionLabel: 'Early Consultation',
    title: 'Plan your institution’s rollout path',
    subtitle:
      'Submit your institution details to start onboarding consultation with platform administrators.',
    formTitle: 'Institution Inquiry Form',
    nameLabel: 'Full name',
    namePlaceholder: 'e.g., Sita Sharma',
    institutionLabel: 'School or college name',
    institutionPlaceholder: 'e.g., Shree Janasewa Secondary School',
    emailLabel: 'Email address',
    emailPlaceholder: 'name@institution.edu.np',
    phoneLabel: 'Phone number (optional)',
    phonePlaceholder: '+977 9800000000',
    roleLabel: 'Your role',
    roleOptions: {
      administrator: 'School or College Administrator',
      teacher: 'Teacher or Faculty Member',
      student: 'Student',
      parent: 'Parent or Guardian',
    },
    messageLabel: 'How do you plan to use the platform?',
    messagePlaceholder: 'Share your institution level, preferred language, and key goals...',
    submitButton: 'Submit Inquiry',
    submittingButton: 'Submitting...',
    note: 'Inquiries are stored securely in Supabase PostgreSQL and reviewed by platform administrators.',
    errors: {
      nameRequired: 'Please enter your full name (at least 2 characters).',
      institutionRequired: 'Please enter your school or college name.',
      emailInvalid: 'Please enter a valid email address.',
      phoneInvalid: 'Please enter a valid phone number using digits, spaces, or + / -.',
      messageMin: 'Please enter a brief note (at least 10 characters).',
      notConfigured:
        'Database connection is not configured in this environment yet, so inquiries cannot be saved right now.',
      submitFailed: 'Could not save your inquiry right now. Please check your details and try again.',
    },
    successTitle: 'Inquiry received',
    successBody:
      'Your institutional inquiry has been saved securely. An administrator will review your request.',
    submitAnother: 'Submit another inquiry',
  },
  // Footer localized section.
  footer: {
    description:
      'A structured, bilingual education ecosystem built for schools, colleges, teachers, students, and families across Nepal.',
    platformHeading: 'Platform',
    ecosystemHeading: 'Workspace',
    preferencesHeading: 'Preferences',
    copyright: '© 2026 Siksha Nepal.',
    demoNotice: 'Unified Nepal Education Ecosystem · Online fee payments are not yet connected.',
    location: 'Kathmandu Valley, Nepal',
    emailLabel: 'info@sikshanepal.example',
  },
  // Architecture localized section.
  architecture: {
    title: 'Architecture & Design System',
    subtitle: 'Live visual reference for CSS custom properties, typography hierarchy, and reusable platform components.',
    tokensTitle: 'Color Tokens (No Gradients)',
    tokensSubtitle: 'Live semantic color tokens rendered directly from centralized CSS custom properties.',
    swatches: [
      { name: 'Primary', variable: '--color-primary', usage: 'Primary buttons, active links, focus rings' },
      { name: 'Secondary', variable: '--color-secondary', usage: 'Restrained accents and key editorial markers' },
      { name: 'Background', variable: '--color-bg', usage: 'Dominant page canvas' },
      { name: 'Surface', variable: '--color-surface', usage: 'Cards, panels, header, and sidebar' },
      { name: 'Surface Muted', variable: '--color-surface-muted', usage: 'Subtle recessed bars and controls' },
      { name: 'Border', variable: '--color-border', usage: 'Hairline structural dividers' },
    ],
    typographyTitle: 'Typography Scale',
    typographySubtitle: 'Plus Jakarta Sans display, DM Sans body, Noto Sans Devanagari Unicode fallback, and IBM Plex Mono tabular data.',
    displaySample: 'Education built with clarity and trust.',
    bodySample:
      'Clean reading hierarchy keeps institutional notices, curriculum outlines, and student resources effortless to scan in both English and Nepali.',
    monoSample: '08 · 2083-01-15 · 98.4% · EN/NE',
    componentsTitle: 'Reusable UI Primitives',
    componentsSubtitle: 'Interactive controls built to respect 44px touch targets and visible keyboard focus.',
    buttonsLabel: 'Button variants',
    inputsLabel: 'Form controls',
    alertsLabel: 'Semantic feedback alerts',
    inputSampleLabel: 'Sample institution code',
    inputSamplePlaceholder: 'e.g., KTM-014',
    inputSampleHelper: 'Used for demonstration only in the design system reference.',
    selectSampleLabel: 'Academic medium',
    selectOptions: [
      { value: 'en', label: 'English Medium' },
      { value: 'ne', label: 'Nepali Medium (नेपाली माध्यम)' },
      { value: 'bilingual', label: 'Bilingual (द्विभाषी)' },
    ],
    infoAlert: 'Informational status paired with icon and explicit text label.',
    successAlert: 'Success status confirming an operation completed cleanly.',
    warningAlert: 'Warning status highlighting items requiring review before rollout.',
    errorAlert: 'Error status describing an issue clearly without relying on color alone.',
    structureTitle: 'Project Directory Structure',
    structureSubtitle: 'Modular organization across all functional platform domains.',
    folders: [
      { path: 'src/components/', purpose: 'Reusable UI primitives, global search, protected routes, and error boundaries' },
      { path: 'src/layouts/', purpose: 'Public landing layout and collapsible dashboard shell' },
      { path: 'src/pages/', purpose: 'Lazy-loaded route views across public, auth, and dashboard workflows' },
      { path: 'src/features/', purpose: 'Domain workspaces for dashboards, academics, LMS, exams, finance demo, and communication' },
      { path: 'src/hooks/', purpose: 'Context providers for language, auth, active institution, notifications, and routing' },
      { path: 'src/services/', purpose: 'Supabase data services, search engine, storage helpers, and notification realtime' },
      { path: 'src/config/', purpose: 'Centralized environment parsing, role hierarchy, and navigation definitions' },
      { path: 'src/styles/', purpose: 'Global CSS custom properties and design tokens' },
      { path: 'src/types/', purpose: 'Shared TypeScript domain contracts and database record types' },
      { path: 'src/locales/', purpose: 'Centralized English and Nepali Unicode domain dictionaries' },
      { path: 'src/utils/', purpose: 'Pure tested domain logic, RBAC checks, BS/AD dates, grading, and search' },
    ],
  },
  // Settings localized section.
  settings: {
    title: 'Workspace Preferences',
    subtitle: 'Manage display language and inspect backend connection readiness.',
    languageTitle: 'Language',
    languageDescription: 'Toggle the entire interface between English and Nepali Unicode.',
    languageLabel: 'Active interface language',
    backendTitle: 'Supabase Integration',
    backendDescription: 'Environment variable status checked safely on the client without exposing secrets.',
    envLabel: 'Runtime environment',
    supabaseUrlLabel: 'VITE_SUPABASE_URL',
    supabaseKeyLabel: 'VITE_SUPABASE_ANON_KEY',
    storageTitle: 'Browser Storage',
    storageDescription: 'Reset locally saved language preferences back to system defaults.',
    resetPreferences: 'Reset Saved Preferences',
    resetSuccess: 'Saved preferences have been cleared and restored to defaults.',
  },
  // Not found localized section.
  notFound: {
    code: '404',
    title: 'Page not found',
    description: 'The requested route does not exist. Return to the public landing page or open the dashboard workspace.',
    primaryCta: 'Return to Home',
    secondaryCta: 'Open Dashboard',
  },
  // Error boundary localized section.
  errorBoundary: {
    title: 'Something went wrong',
    description: 'An unexpected rendering issue occurred. Reload the application to return to a stable state.',
    reload: 'Reload Application',
  },
};
