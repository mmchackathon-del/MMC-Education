/**
 * Supported interface language codes for the platform.
 */
export type Language = 'en' | 'ne';

/**
 * Structured translation dictionary covering all interface copy.
 */
export interface TranslationDictionary {
  meta: {
    siteName: string;
    tagline: string;
  };
  a11y: {
    skipToContent: string;
    mainNavigation: string;
    mobileNavigation: string;
    dashboardNavigation: string;
    openMenu: string;
    closeMenu: string;
    switchLanguage: string;
    breadcrumb: string;
    toggleSidebar: string;
    rolePerspective: string;
    languageGroup: string;
  };
  nav: {
    overview: string;
    services: string;
    institutions: string;
    academics: string;
    lms: string;
    exams: string;
    finance: string;
    communication: string;
    audit: string;
    learning: string;
    contact: string;
    dashboard: string;
    backToSite: string;
    profile: string;
    users: string;
    roles: string;
    architecture: string;
    settings: string;
  };
  common: {
    languageEn: string;
    languageNe: string;
    exploreServices: string;
    openDashboard: string;
    viewArchitecture: string;
    learnMore: string;
    backHome: string;
    reset: string;
    clearFilters: string;
    statusActive: string;
    statusPending: string;
    statusReady: string;
    statusNotConfigured: string;
    all: string;
    searchPlaceholder: string;
    noResults: string;
    imageFallbackLabel: string;
    save: string;
  };
  hero: {
    contextLine: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    imageAlt: string;
    caption: string;
  };
  intro: {
    sectionLabel: string;
    title: string;
    lead: string;
    pillars: {
      number: string;
      title: string;
      description: string;
    }[];
  };
  services: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    pageTitle: string;
    pageLead: string;
    items: {
      number: string;
      category: string;
      title: string;
      description: string;
      outcome: string;
    }[];
  };
  features: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    items: {
      title: string;
      description: string;
      detail: string;
    }[];
    imageAlt: string;
  };
  institutions: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    pageTitle: string;
    pageLead: string;
    imageAlt: string;
    types: {
      code: string;
      title: string;
      summary: string[];
      audience: string;
    }[];
    metrics: {
      value: string;
      label: string;
      context: string;
    }[];
  };
  learning: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    pageTitle: string;
    pageLead: string;
    imageAlt: string;
    stages: {
      step: string;
      title: string;
      description: string;
    }[];
  };
  cta: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    institutionLabel: string;
    institutionPlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    roleLabel: string;
    roleOptions: {
      administrator: string;
      teacher: string;
      student: string;
      parent: string;
    };
    messageLabel: string;
    messagePlaceholder: string;
    submitButton: string;
    submittingButton: string;
    note: string;
    errors: {
      nameRequired: string;
      institutionRequired: string;
      emailInvalid: string;
      phoneInvalid: string;
      messageMin: string;
      notConfigured: string;
      submitFailed: string;
    };
    successTitle: string;
    successBody: string;
    submitAnother: string;
  };
  footer: {
    description: string;
    platformHeading: string;
    ecosystemHeading: string;
    preferencesHeading: string;
    copyright: string;
    demoNotice: string;
    location: string;
    emailLabel: string;
  };
  architecture: {
    title: string;
    subtitle: string;
    tokensTitle: string;
    tokensSubtitle: string;
    swatches: {
      name: string;
      variable: string;
      usage: string;
    }[];
    typographyTitle: string;
    typographySubtitle: string;
    displaySample: string;
    bodySample: string;
    monoSample: string;
    componentsTitle: string;
    componentsSubtitle: string;
    buttonsLabel: string;
    inputsLabel: string;
    alertsLabel: string;
    inputSampleLabel: string;
    inputSamplePlaceholder: string;
    inputSampleHelper: string;
    selectSampleLabel: string;
    selectOptions: { value: string; label: string }[];
    infoAlert: string;
    successAlert: string;
    warningAlert: string;
    errorAlert: string;
    structureTitle: string;
    structureSubtitle: string;
    folders: { path: string; purpose: string }[];
  };
  settings: {
    title: string;
    subtitle: string;
    languageTitle: string;
    languageDescription: string;
    languageLabel: string;
    backendTitle: string;
    backendDescription: string;
    envLabel: string;
    supabaseUrlLabel: string;
    supabaseKeyLabel: string;
    storageTitle: string;
    storageDescription: string;
    resetPreferences: string;
    resetSuccess: string;
  };
  notFound: {
    code: string;
    title: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
  };
  errorBoundary: {
    title: string;
    description: string;
    reload: string;
  };
}
