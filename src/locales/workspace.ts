// Module imports and dependencies.
import type { Language } from '../types';

/**
 * Structured translation dictionary for role dashboards and institution management.
 */
export interface WorkspaceTranslations {
  // Common localized section.
  common: {
    active: string;
    inactive: string;
    planned: string;
    completed: string;
    current: string;
    loading: string;
    save: string;
    saving: string;
    cancel: string;
    create: string;
    edit: string;
    manage: string;
    backToList: string;
    previous: string;
    next: string;
    pageOf: string;
    showingRange: string;
    noRecords: string;
    viewDataTable: string;
    viewChart: string;
    profileMenu: string;
    activeInstitution: string;
    noInstitutionAssigned: string;
    allInstitutions: string;
    liveRecordsLabel: string;
  };
  // Dashboards localized section.
  dashboards: {
    hubTitle: string;
    hubSubtitle: string;
    previewBannerTitle: string;
    previewBannerBody: string;
    perspectiveLabel: string;
    quickActionsTitle: string;
    activityTitle: string;
    activityEmpty: string;
    noLiveStatsNote: string;
    curriculumSummaryNote: string;
    roles: {
      super_admin: { title: string; subtitle: string };
      institution_admin: { title: string; subtitle: string };
      principal: { title: string; subtitle: string };
      teacher: { title: string; subtitle: string };
      student: { title: string; subtitle: string };
      parent: { title: string; subtitle: string };
      accountant: { title: string; subtitle: string };
      academic_staff: { title: string; subtitle: string };
    };
    metrics: {
      totalInstitutions: string;
      activeInstitutions: string;
      totalUsers: string;
      pendingUsers: string;
      totalStudents: string;
      totalTeachers: string;
      totalClasses: string;
      totalDepartments: string;
      activeSessions: string;
      pendingMembers: string;
      linkedChildren: string;
      assignedSubjects: string;
      enrolledClasses: string;
      outstandingFees: string;
      collectedFees: string;
      paymentRecords: string;
      attendanceRate: string;
      upcomingExams: string;
      assignmentsDue: string;
      noticesCount: string;
    };
    charts: {
      byProvinceTitle: string;
      byProvinceAlt: string;
      byTypeTitle: string;
      byTypeAlt: string;
      roleBreakdownTitle: string;
      roleBreakdownAlt: string;
      emptyChart: string;
    };
    sections: {
      systemOverview: string;
      systemOverviewBody: string;
      institutionStats: string;
      attendanceOverview: string;
      feeOverview: string;
      examOverview: string;
      academicPerformance: string;
      teacherOverview: string;
      studentOverview: string;
      notices: string;
      assignedClasses: string;
      assignments: string;
      results: string;
      linkedChildren: string;
      financialReports: string;
      paymentHistory: string;
      curriculumOverview: string;
    };
    emptyStates: {
      noAttendance: string;
      noFees: string;
      noExams: string;
      noAssignments: string;
      noResults: string;
      noNotices: string;
      noClassesAssigned: string;
      noSubjectsAssigned: string;
      noLinkedChildren: string;
      noPayments: string;
      noReports: string;
    };
    actions: {
      manageInstitutions: string;
      registerInstitution: string;
      manageUsers: string;
      viewRoles: string;
      openProfile: string;
      openSettings: string;
      manageSessions: string;
      manageDepartments: string;
      manageClasses: string;
    };
  };
  // Institutions localized section.
  institutions: {
    title: string;
    subtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    registerButton: string;
    searchPlaceholder: string;
    allProvinces: string;
    allTypes: string;
    allStatuses: string;
    emptyTitle: string;
    emptyBody: string;
    superAdminOnlyNotice: string;
    table: {
      name: string;
      code: string;
      type: string;
      location: string;
      status: string;
      actions: string;
    };
    activate: string;
    deactivate: string;
    toggleSuccess: string;
    createSuccess: string;
    updateSuccess: string;
    actionError: string;
    tabs: {
      profile: string;
      settings: string;
      sessions: string;
      departments: string;
      classes: string;
      staff: string;
      activity: string;
    };
    fields: {
      name: string;
      code: string;
      logoUrl: string;
      registrationNumber: string;
      institutionType: string;
      province: string;
      district: string;
      municipality: string;
      ward: string;
      address: string;
      email: string;
      phone: string;
      website: string;
      description: string;
    };
    settingsFields: {
      calendarSystem: string;
      calendarBs: string;
      calendarAd: string;
      defaultLanguage: string;
      academicStartMonth: string;
      gradingScale: string;
      gradingGpa: string;
      gradingPercentage: string;
      gradingLetter: string;
      attendanceMode: string;
      attendanceDaily: string;
      attendancePeriod: string;
      timezone: string;
      notificationEmail: string;
      allowSelfReg: string;
      savedSuccess: string;
    };
    sessions: {
      title: string;
      subtitle: string;
      nameLabel: string;
      calendarLabel: string;
      startDateLabel: string;
      endDateLabel: string;
      statusLabel: string;
      setCurrentLabel: string;
      addButton: string;
      empty: string;
      created: string;
      markedCurrent: string;
    };
    departments: {
      title: string;
      subtitle: string;
      nameLabel: string;
      codeLabel: string;
      descriptionLabel: string;
      addButton: string;
      empty: string;
      created: string;
    };
    classes: {
      title: string;
      subtitle: string;
      nameLabel: string;
      gradeLabel: string;
      sectionLabel: string;
      capacityLabel: string;
      departmentLabel: string;
      sessionLabel: string;
      noneOption: string;
      addButton: string;
      empty: string;
      created: string;
    };
    staff: {
      title: string;
      subtitle: string;
      emailLabel: string;
      roleLabel: string;
      addButton: string;
      empty: string;
      addedSuccess: string;
      statusUpdated: string;
      tableHeaders: {
        member: string;
        role: string;
        status: string;
        joined: string;
      };
    };
    errors: {
      name_required: string;
      code_invalid: string;
      type_invalid: string;
      province_invalid: string;
      district_required: string;
      ward_invalid: string;
      email_invalid: string;
      phone_invalid: string;
      url_https_only: string;
      date_invalid: string;
      date_order: string;
      grade_required: string;
      capacity_invalid: string;
    };
    detailNotFound: string;
    readOnlyHint: string;
  };
}

/**
 * Localized copy dictionary for workspace en.
 */
const workspaceEn: WorkspaceTranslations = {
  // Common localized section.
  common: {
    active: 'Active',
    inactive: 'Inactive',
    planned: 'Planned',
    completed: 'Completed',
    current: 'Current',
    loading: 'Loading data...',
    save: 'Save Changes',
    saving: 'Saving...',
    cancel: 'Cancel',
    create: 'Create',
    edit: 'Edit',
    manage: 'Manage',
    backToList: 'Back to Institutions',
    previous: 'Previous',
    next: 'Next',
    pageOf: 'Page',
    showingRange: 'Showing',
    noRecords: 'No records available yet.',
    viewDataTable: 'Data table',
    viewChart: 'Chart view',
    profileMenu: 'Account menu',
    activeInstitution: 'Active institution',
    noInstitutionAssigned: 'No institution assigned',
    allInstitutions: 'All institutions',
    liveRecordsLabel: 'Requires live records',
  },
  // Dashboards localized section.
  dashboards: {
    hubTitle: 'Workspace Dashboard',
    hubSubtitle: 'Role-specific operational summary backed by authorized PostgreSQL queries.',
    previewBannerTitle: 'Supabase not connected — Previewing role dashboard structure',
    previewBannerBody:
      'No mock production statistics are shown. Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and apply the Supabase database migrations to populate real institutional metrics.',
    perspectiveLabel: 'Inspect role dashboard',
    quickActionsTitle: 'Quick Actions',
    activityTitle: 'Recent Activity',
    activityEmpty: 'No recorded activity entries for your current scope yet.',
    noLiveStatsNote: 'Connect Supabase to load live database counts.',
    curriculumSummaryNote:
      'Manage academic sessions, departments, classes, subjects, and weekly timetables across the Academics and Institutions workspaces.',
    roles: {
      super_admin: {
        title: 'Super Administrator Dashboard',
        subtitle: 'Platform-wide institutions, registered accounts, distribution charts, and system activity.',
      },
      institution_admin: {
        title: 'Institution Administrator Dashboard',
        subtitle: 'Students, faculty, classes, academic structure, operational summaries, and recent activity.',
      },
      principal: {
        title: 'Principal / Head Teacher Dashboard',
        subtitle: 'Academic oversight, teacher and student summaries, attendance, exams, and institutional notices.',
      },
      teacher: {
        title: 'Teacher Dashboard',
        subtitle: 'Assigned classes, subjects, student overview, attendance shortcuts, assignments, and exams.',
      },
      student: {
        title: 'Student Dashboard',
        subtitle: 'Enrolled classes, subjects, attendance, assignments, upcoming exams, results, and notices.',
      },
      parent: {
        title: 'Parent / Guardian Dashboard',
        subtitle: 'Verified linked children, attendance summaries, progress, assignments, exams, and fees.',
      },
      accountant: {
        title: 'Accountant Dashboard',
        subtitle: 'Fee summaries, outstanding balances, payment records, and institutional financial reports.',
      },
      academic_staff: {
        title: 'Academic Staff Dashboard',
        subtitle: 'Academic sessions, departments, classes, and curriculum coordination overview.',
      },
    },
    metrics: {
      totalInstitutions: 'Total institutions',
      activeInstitutions: 'Active institutions',
      totalUsers: 'Registered users',
      pendingUsers: 'Pending accounts',
      totalStudents: 'Total students',
      totalTeachers: 'Total teachers',
      totalClasses: 'Total classes',
      totalDepartments: 'Departments',
      activeSessions: 'Active sessions',
      pendingMembers: 'Invited members',
      linkedChildren: 'Linked children',
      assignedSubjects: 'Assigned subjects',
      enrolledClasses: 'Enrolled classes',
      outstandingFees: 'Outstanding balances',
      collectedFees: 'Collected fees',
      paymentRecords: 'Payment records',
      attendanceRate: 'Attendance overview',
      upcomingExams: 'Upcoming exams',
      assignmentsDue: 'Assignments',
      noticesCount: 'Notices',
    },
    charts: {
      byProvinceTitle: 'Institutions by Province',
      byProvinceAlt: 'Horizontal bar chart displaying institution counts across Nepal provinces.',
      byTypeTitle: 'Institutions by Type',
      byTypeAlt: 'Horizontal bar chart displaying institution counts grouped by institution type.',
      roleBreakdownTitle: 'Active Members by Role',
      roleBreakdownAlt: 'Horizontal bar chart showing active institution membership distribution across roles.',
      emptyChart: 'No distribution data available yet.',
    },
    sections: {
      systemOverview: 'System Overview',
      systemOverviewBody:
        'Database isolation enforces institution scoping through PostgreSQL Row Level Security and verified server-side aggregation functions.',
      institutionStats: 'Institution Statistics',
      attendanceOverview: 'Attendance Overview',
      feeOverview: 'Fee Overview',
      examOverview: 'Examination Overview',
      academicPerformance: 'Academic Performance',
      teacherOverview: 'Teacher Overview',
      studentOverview: 'Student Overview',
      notices: 'Institution Notices',
      assignedClasses: 'Assigned Classes & Subjects',
      assignments: 'Assignments',
      results: 'Examination Results',
      linkedChildren: 'Linked Children',
      financialReports: 'Financial Reports',
      paymentHistory: 'Payment Records',
      curriculumOverview: 'Academic Structure Overview',
    },
    emptyStates: {
      noAttendance: 'No attendance logs are recorded for this term yet. Record daily attendance in Academics.',
      noFees: 'Fee ledgers and billing records are not configured yet.',
      noExams: 'No upcoming examinations scheduled yet.',
      noAssignments: 'No active assignments posted yet.',
      noResults: 'No published examination results available yet.',
      noNotices: 'No institutional notices published yet.',
      noClassesAssigned: 'No classes or sections are currently assigned to your membership.',
      noSubjectsAssigned: 'No subjects are currently listed on your membership profile.',
      noLinkedChildren: 'No verified student accounts are linked to this guardian profile yet.',
      noPayments: 'No payment transactions recorded yet.',
      noReports: 'Financial summary reports will generate automatically once fee transactions exist.',
    },
    actions: {
      manageInstitutions: 'Manage Institutions',
      registerInstitution: 'Register Institution',
      manageUsers: 'Manage Users',
      viewRoles: 'Roles & Permissions',
      openProfile: 'My Profile',
      openSettings: 'Workspace Settings',
      manageSessions: 'Academic Sessions',
      manageDepartments: 'Departments',
      manageClasses: 'Classes & Sections',
    },
  },
  // Institutions localized section.
  institutions: {
    title: 'Institution Management',
    subtitle: 'Register, configure, and govern schools, colleges, and community campuses across Nepal.',
    registerTitle: 'Register Educational Institution',
    registerSubtitle: 'Create a new tenant record with Nepal province, district, municipality, and ward details.',
    registerButton: 'Register Institution',
    searchPlaceholder: 'Search by name, code, or district...',
    allProvinces: 'All provinces',
    allTypes: 'All types',
    allStatuses: 'All statuses',
    emptyTitle: 'No institutions found',
    emptyBody: 'No matching institution records exist in your authorized scope yet.',
    superAdminOnlyNotice: 'Only Super Administrators can register new institutions or change active status globally.',
    table: {
      name: 'Institution',
      code: 'Code',
      type: 'Type',
      location: 'Location',
      status: 'Status',
      actions: 'Actions',
    },
    activate: 'Activate',
    deactivate: 'Deactivate',
    toggleSuccess: 'Institution status updated.',
    createSuccess: 'Institution registered successfully.',
    updateSuccess: 'Institution profile updated.',
    actionError: 'Operation could not be completed. Verify permissions and try again.',
    tabs: {
      profile: 'Profile',
      settings: 'Settings',
      sessions: 'Sessions',
      departments: 'Departments',
      classes: 'Classes',
      staff: 'Staff',
      activity: 'Activity',
    },
    fields: {
      name: 'Institution name',
      code: 'Unique code',
      logoUrl: 'Logo URL (HTTPS)',
      registrationNumber: 'Registration number',
      institutionType: 'Institution type',
      province: 'Province',
      district: 'District',
      municipality: 'Municipality / Rural Municipality',
      ward: 'Ward number',
      address: 'Street / Tole address',
      email: 'Official email',
      phone: 'Contact phone',
      website: 'Website (HTTPS)',
      description: 'Institution overview',
    },
    settingsFields: {
      calendarSystem: 'Primary calendar system',
      calendarBs: 'Bikram Sambat (BS)',
      calendarAd: 'Gregorian (AD)',
      defaultLanguage: 'Default language',
      academicStartMonth: 'Academic year start month (1–12)',
      gradingScale: 'Grading scale',
      gradingGpa: 'GPA (4.0 scale)',
      gradingPercentage: 'Percentage (%)',
      gradingLetter: 'Letter grade',
      attendanceMode: 'Attendance mode',
      attendanceDaily: 'Daily attendance',
      attendancePeriod: 'Period-wise attendance',
      timezone: 'Timezone',
      notificationEmail: 'Notification email',
      allowSelfReg: 'Allow student self-registration requests',
      savedSuccess: 'Institution settings saved.',
    },
    sessions: {
      title: 'Academic Sessions',
      subtitle: 'Configure academic years or semesters for this institution.',
      nameLabel: 'Session name',
      calendarLabel: 'Calendar',
      startDateLabel: 'Start date',
      endDateLabel: 'End date',
      statusLabel: 'Status',
      setCurrentLabel: 'Mark as current session',
      addButton: 'Add Session',
      empty: 'No academic sessions created yet.',
      created: 'Academic session added.',
      markedCurrent: 'Current academic session updated.',
    },
    departments: {
      title: 'Departments',
      subtitle: 'Organize academic faculties and administrative units.',
      nameLabel: 'Department name',
      codeLabel: 'Code',
      descriptionLabel: 'Description',
      addButton: 'Add Department',
      empty: 'No departments configured yet.',
      created: 'Department created.',
    },
    classes: {
      title: 'Classes & Sections',
      subtitle: 'Define grades, streams, sections, and seat capacities.',
      nameLabel: 'Class name',
      gradeLabel: 'Grade / Level',
      sectionLabel: 'Section',
      capacityLabel: 'Capacity',
      departmentLabel: 'Department',
      sessionLabel: 'Academic session',
      noneOption: 'None',
      addButton: 'Add Class',
      empty: 'No classes configured yet.',
      created: 'Class created.',
    },
    staff: {
      title: 'Staff & Member Assignments',
      subtitle: 'Add existing user accounts to this institution with scoped roles.',
      emailLabel: 'User email',
      roleLabel: 'Assigned role',
      addButton: 'Assign Member',
      empty: 'No memberships recorded for this institution yet.',
      addedSuccess: 'Member assigned to institution.',
      statusUpdated: 'Membership status updated.',
      tableHeaders: {
        member: 'Member',
        role: 'Role',
        status: 'Status',
        joined: 'Joined',
      },
    },
    errors: {
      name_required: 'Enter a name with at least 2 characters.',
      code_invalid: 'Code must be 2–24 alphanumeric, hyphen, or underscore characters.',
      type_invalid: 'Select a valid institution type.',
      province_invalid: 'Select a valid province.',
      district_required: 'Select or enter a district.',
      ward_invalid: 'Ward number must be an integer between 1 and 35.',
      email_invalid: 'Enter a valid email address.',
      phone_invalid: 'Enter a valid phone number.',
      url_https_only: 'URL must start with https://',
      date_invalid: 'Enter a valid date (YYYY-MM-DD).',
      date_order: 'End date must be after the start date.',
      grade_required: 'Enter a grade or level.',
      capacity_invalid: 'Capacity must be an integer between 1 and 500.',
    },
    detailNotFound: 'Institution record not found or access denied.',
    readOnlyHint: 'You have read-only access to this institution profile.',
  },
};

/**
 * Localized copy dictionary for workspace ne.
 */
const workspaceNe: WorkspaceTranslations = {
  // Common localized section.
  common: {
    active: 'सक्रिय',
    inactive: 'निष्क्रिय',
    planned: 'नियोजित',
    completed: 'सम्पन्न',
    current: 'चालु',
    loading: 'डेटा लोड हुँदैछ...',
    save: 'परिवर्तन सुरक्षित गर्नुहोस्',
    saving: 'सुरक्षित हुँदैछ...',
    cancel: 'रद्द गर्नुहोस्',
    create: 'सिर्जना गर्नुहोस्',
    edit: 'सम्पादन',
    manage: 'व्यवस्थापन',
    backToList: 'संस्था सूचीमा फर्कनुहोस्',
    previous: 'अघिल्लो',
    next: 'अर्को',
    pageOf: 'पृष्ठ',
    showingRange: 'देखाइँदै',
    noRecords: 'हाल कुनै अभिलेख उपलब्ध छैन।',
    viewDataTable: 'डेटा तालिका',
    viewChart: 'चार्ट दृश्य',
    profileMenu: 'खाता मेनु',
    activeInstitution: 'सक्रिय संस्था',
    noInstitutionAssigned: 'संस्था तोकिएको छैन',
    allInstitutions: 'सबै संस्थाहरू',
    liveRecordsLabel: 'लाइभ अभिलेख आवश्यक',
  },
  // Dashboards localized section.
  dashboards: {
    hubTitle: 'कार्यक्षेत्र ड्यासबोर्ड',
    hubSubtitle: 'अधिकृत पोस्टग्रेस क्वेरीमा आधारित भूमिका-विशेष कार्यसारांश।',
    previewBannerTitle: 'सुपाबेस जडान छैन — भूमिका ड्यासबोर्ड संरचना पूर्वावलोकन',
    previewBannerBody:
      'कुनै नक्कली तथ्याङ्क देखाइएको छैन। वास्तविक संस्थागत डेटा हेर्न VITE_SUPABASE_URL र VITE_SUPABASE_ANON_KEY राखी सुपाबेस माइग्रेसन लागू गर्नुहोस्।',
    perspectiveLabel: 'भूमिका ड्यासबोर्ड छान्नुहोस्',
    quickActionsTitle: 'द्रुत कार्यहरू',
    activityTitle: 'हालैका गतिविधिहरू',
    activityEmpty: 'तपाईंको क्षेत्रभित्र हाल कुनै गतिविधि अभिलेख छैन।',
    noLiveStatsNote: 'लाइभ डेटाबेस संख्याका लागि सुपाबेस जडान गर्नुहोस्।',
    curriculumSummaryNote:
      'शैक्षिक व्यवस्थापन र संस्था कार्यक्षेत्रबाट शैक्षिक सत्र, विभाग, कक्षा, विषय र समयतालिका व्यवस्थापन गर्नुहोस्।',
    roles: {
      super_admin: {
        title: 'सुपर प्रशासक ड्यासबोर्ड',
        subtitle: 'सबै संस्था, दर्ता प्रयोगकर्ता, वितरण चार्ट र प्रणाली गतिविधिहरू।',
      },
      institution_admin: {
        title: 'संस्था प्रशासक ड्यासबोर्ड',
        subtitle: 'विद्यार्थी, शिक्षक, कक्षा, शैक्षिक संरचना र हालैका गतिविधिहरू।',
      },
      principal: {
        title: 'प्रधानाध्यापक ड्यासबोर्ड',
        subtitle: 'शैक्षिक प्रदर्शन, शिक्षक तथा विद्यार्थी सारांश, हाजिरी, परीक्षा र सूचनाहरू।',
      },
      teacher: {
        title: 'शिक्षक ड्यासबोर्ड',
        subtitle: 'तोकिएका कक्षा, विषय, विद्यार्थी विवरण, हाजिरी, गृहकार्य र परीक्षाहरू।',
      },
      student: {
        title: 'विद्यार्थी ड्यासबोर्ड',
        subtitle: 'भर्ना कक्षा, विषय, हाजिरी, गृहकार्य, आगामी परीक्षा, नतिजा र सूचनाहरू।',
      },
      parent: {
        title: 'अभिभावक ड्यासबोर्ड',
        subtitle: 'जोडिएका सन्तान, हाजिरी सारांश, प्रगति, गृहकार्य, नतिजा र शुल्क विवरण।',
      },
      accountant: {
        title: 'लेखापाल ड्यासबोर्ड',
        subtitle: 'शुल्क सारांश, बाँकी रकम, भुक्तानी अभिलेख र आर्थिक प्रतिवेदनहरू।',
      },
      academic_staff: {
        title: 'शैक्षिक कर्मचारी ड्यासबोर्ड',
        subtitle: 'शैक्षिक सत्र, विभाग, कक्षा र पाठ्यक्रम समन्वय सारांश।',
      },
    },
    metrics: {
      totalInstitutions: 'कुल संस्थाहरू',
      activeInstitutions: 'सक्रिय संस्थाहरू',
      totalUsers: 'दर्ता प्रयोगकर्ता',
      pendingUsers: 'प्रतीक्षारत खाता',
      totalStudents: 'कुल विद्यार्थी',
      totalTeachers: 'कुल शिक्षक',
      totalClasses: 'कुल कक्षाहरू',
      totalDepartments: 'विभागहरू',
      activeSessions: 'सक्रिय सत्रहरू',
      pendingMembers: 'आमंत्रित सदस्य',
      linkedChildren: 'जोडिएका सन्तान',
      assignedSubjects: 'तोकिएका विषय',
      enrolledClasses: 'भर्ना कक्षाहरू',
      outstandingFees: 'बाँकी शुल्क',
      collectedFees: 'संकलित शुल्क',
      paymentRecords: 'भुक्तानी अभिलेख',
      attendanceRate: 'हाजिरी सारांश',
      upcomingExams: 'आगामी परीक्षा',
      assignmentsDue: 'गृहकार्य',
      noticesCount: 'सूचनाहरू',
    },
    charts: {
      byProvinceTitle: 'प्रदेशअनुसार संस्थाहरू',
      byProvinceAlt: 'नेपालका प्रदेशअनुसार संस्था संख्या देखाउने तेर्सो बार चार्ट।',
      byTypeTitle: 'प्रकारअनुसार संस्थाहरू',
      byTypeAlt: 'संस्था प्रकारअनुसार संख्या देखाउने तेर्सो बार चार्ट।',
      roleBreakdownTitle: 'भूमिकाअनुसार सक्रिय सदस्य',
      roleBreakdownAlt: 'भूमिकाअनुसार सक्रिय संस्थागत सदस्यता देखाउने बार चार्ट।',
      emptyChart: 'हाल वितरण डेटा उपलब्ध छैन।',
    },
    sections: {
      systemOverview: 'प्रणाली सारांश',
      systemOverviewBody:
        'पोस्टग्रेस रो लेभल सेक्युरिटी र सर्भर एग्रीगेसनमार्फत संस्थागत डेटा पृथकीकरण सुरक्षित गरिएको छ।',
      institutionStats: 'संस्थागत तथ्याङ्क',
      attendanceOverview: 'हाजिरी सारांश',
      feeOverview: 'शुल्क सारांश',
      examOverview: 'परीक्षा सारांश',
      academicPerformance: 'शैक्षिक प्रदर्शन',
      teacherOverview: 'शिक्षक सारांश',
      studentOverview: 'विद्यार्थी सारांश',
      notices: 'संस्थागत सूचनाहरू',
      assignedClasses: 'तोकिएका कक्षा र विषय',
      assignments: 'गृहकार्यहरू',
      results: 'परीक्षा नतिजाहरू',
      linkedChildren: 'जोडिएका सन्तान',
      financialReports: 'आर्थिक प्रतिवेदनहरू',
      paymentHistory: 'भुक्तानी अभिलेखहरू',
      curriculumOverview: 'शैक्षिक संरचना सारांश',
    },
    emptyStates: {
      noAttendance: 'यस सत्रको हाजिरी अभिलेख हालसम्म दर्ता गरिएको छैन। शैक्षिक व्यवस्थापनबाट दैनिक हाजिरी राख्नुहोस्।',
      noFees: 'शुल्क खाता र बिलिङ अभिलेख हाल कन्फिगर गरिएको छैन।',
      noExams: 'हाल कुनै आगामी परीक्षा तालिका छैन।',
      noAssignments: 'हाल कुनै सक्रिय गृहकार्य राखिएको छैन।',
      noResults: 'हाल कुनै प्रकाशित परीक्षा नतिजा उपलब्ध छैन।',
      noNotices: 'हाल कुनै संस्थागत सूचना प्रकाशित छैन।',
      noClassesAssigned: 'तपाईंको सदस्यतामा हाल कुनै कक्षा तोकिएको छैन।',
      noSubjectsAssigned: 'तपाईंको सदस्यतामा हाल कुनै विषय उल्लेख छैन।',
      noLinkedChildren: 'यस अभिभावक खातामा हाल कुनै प्रमाणित विद्यार्थी जोडिएको छैन।',
      noPayments: 'हाल कुनै भुक्तानी कारोबार अभिलेख छैन।',
      noReports: 'शुल्क कारोबार भएपछि आर्थिक प्रतिवेदन स्वतः तयार हुनेछ।',
    },
    actions: {
      manageInstitutions: 'संस्था व्यवस्थापन',
      registerInstitution: 'संस्था दर्ता गर्नुहोस्',
      manageUsers: 'प्रयोगकर्ता व्यवस्थापन',
      viewRoles: 'भूमिका र अनुमति',
      openProfile: 'मेरो प्रोफाइल',
      openSettings: 'कार्यक्षेत्र सेटिङ',
      manageSessions: 'शैक्षिक सत्र',
      manageDepartments: 'विभागहरू',
      manageClasses: 'कक्षा र सेक्सन',
    },
  },
  // Institutions localized section.
  institutions: {
    title: 'संस्था व्यवस्थापन',
    subtitle: 'नेपालभरका विद्यालय, कलेज र सामुदायिक क्याम्पस दर्ता तथा व्यवस्थापन गर्नुहोस्।',
    registerTitle: 'शैक्षिक संस्था दर्ता गर्नुहोस्',
    registerSubtitle: 'प्रदेश, जिल्ला, पालिका र वडा विवरणसहित नयाँ संस्था थप्नुहोस्।',
    registerButton: 'संस्था दर्ता गर्नुहोस्',
    searchPlaceholder: 'नाम, कोड वा जिल्लाबाट खोज्नुहोस्...',
    allProvinces: 'सबै प्रदेश',
    allTypes: 'सबै प्रकार',
    allStatuses: 'सबै स्थिति',
    emptyTitle: 'कुनै संस्था भेटिएन',
    emptyBody: 'तपाईंको अनुमति क्षेत्रभित्र हाल मिल्दोजुल्दो संस्था अभिलेख छैन।',
    superAdminOnlyNotice: 'नयाँ संस्था दर्ता वा सक्रिय स्थिति विश्वव्यापी रूपमा बदल्ने अधिकार सुपर प्रशासकलाई मात्र छ।',
    table: {
      name: 'संस्था',
      code: 'कोड',
      type: 'प्रकार',
      location: 'ठेगाना',
      status: 'स्थिति',
      actions: 'कार्यहरू',
    },
    activate: 'सक्रिय गर्नुहोस्',
    deactivate: 'निष्क्रिय गर्नुहोस्',
    toggleSuccess: 'संस्थाको स्थिति अद्यावधिक भयो।',
    createSuccess: 'संस्था सफलतापूर्वक दर्ता भयो।',
    updateSuccess: 'संस्थाको विवरण अद्यावधिक भयो।',
    actionError: 'कार्य पूरा हुन सकेन। अनुमति जाँच गरी फेरि प्रयास गर्नुहोस्।',
    tabs: {
      profile: 'प्रोफाइल',
      settings: 'सेटिङ',
      sessions: 'सत्रहरू',
      departments: 'विभागहरू',
      classes: 'कक्षाहरू',
      staff: 'कर्मचारी',
      activity: 'गतिविधि',
    },
    fields: {
      name: 'संस्थाको नाम',
      code: 'अद्वितीय कोड',
      logoUrl: 'लोगो लिङ्क (HTTPS)',
      registrationNumber: 'दर्ता नम्बर',
      institutionType: 'संस्थाको प्रकार',
      province: 'प्रदेश',
      district: 'जिल्ला',
      municipality: 'नगरपालिका / गाउँपालिका',
      ward: 'वडा नम्बर',
      address: 'टोल / ठेगाना',
      email: 'आधिकारिक इमेल',
      phone: 'सम्पर्क फोन',
      website: 'वेबसाइट (HTTPS)',
      description: 'संस्थाको परिचय',
    },
    settingsFields: {
      calendarSystem: 'मुख्य पात्रो प्रणाली',
      calendarBs: 'विक्रम संवत (BS)',
      calendarAd: 'ग्रेगोरियन (AD)',
      defaultLanguage: 'पूर्वनिर्धारित भाषा',
      academicStartMonth: 'शैक्षिक वर्ष सुरु महिना (१–१२)',
      gradingScale: 'मूल्याङ्कन प्रणाली',
      gradingGpa: 'GPA (४.० स्केल)',
      gradingPercentage: 'प्रतिशत (%)',
      gradingLetter: 'लेटर ग्रेड',
      attendanceMode: 'हाजिरी प्रणाली',
      attendanceDaily: 'दैनिक हाजिरी',
      attendancePeriod: 'पिरियडअनुसार हाजिरी',
      timezone: 'समय क्षेत्र',
      notificationEmail: 'सूचना इमेल',
      allowSelfReg: 'विद्यार्थी स्व-दर्ता अनुरोध अनुमति दिनुहोस्',
      savedSuccess: 'संस्थागत सेटिङ सुरक्षित भयो।',
    },
    sessions: {
      title: 'शैक्षिक सत्रहरू',
      subtitle: 'यस संस्थाको लागि शैक्षिक वर्ष वा सेमेस्टर व्यवस्थापन गर्नुहोस्।',
      nameLabel: 'सत्रको नाम',
      calendarLabel: 'पात्रो',
      startDateLabel: 'सुरु मिति',
      endDateLabel: 'अन्त्य मिति',
      statusLabel: 'स्थिति',
      setCurrentLabel: 'चालु सत्रको रूपमा तोक्नुहोस्',
      addButton: 'सत्र थप्नुहोस्',
      empty: 'हाल कुनै शैक्षिक सत्र सिर्जना गरिएको छैन।',
      created: 'शैक्षिक सत्र थपियो।',
      markedCurrent: 'चालु शैक्षिक सत्र अद्यावधिक भयो।',
    },
    departments: {
      title: 'विभागहरू',
      subtitle: 'शैक्षिक संकाय र प्रशासनिक एकाइहरू व्यवस्थित गर्नुहोस्।',
      nameLabel: 'विभागको नाम',
      codeLabel: 'कोड',
      descriptionLabel: 'विवरण',
      addButton: 'विभाग थप्नुहोस्',
      empty: 'हाल कुनै विभाग कन्फिगर गरिएको छैन।',
      created: 'विभाग सिर्जना भयो।',
    },
    classes: {
      title: 'कक्षा र सेक्सनहरू',
      subtitle: 'कक्षा, सेक्सन र सिट क्षमता परिभाषित गर्नुहोस्।',
      nameLabel: 'कक्षाको नाम',
      gradeLabel: 'कक्षा / तह',
      sectionLabel: 'सेक्सन',
      capacityLabel: 'क्षमता',
      departmentLabel: 'विभाग',
      sessionLabel: 'शैक्षिक सत्र',
      noneOption: 'कुनै पनि होइन',
      addButton: 'कक्षा थप्नुहोस्',
      empty: 'हाल कुनै कक्षा कन्फिगर गरिएको छैन।',
      created: 'कक्षा सिर्जना भयो।',
    },
    staff: {
      title: 'कर्मचारी र सदस्य व्यवस्थापन',
      subtitle: 'विद्यमान प्रयोगकर्ता खाताहरूलाई संस्थामा भूमिका सहित जोड्नुहोस्।',
      emailLabel: 'प्रयोगकर्ता इमेल',
      roleLabel: 'तोकिएको भूमिका',
      addButton: 'सदस्य जोड्नुहोस्',
      empty: 'यस संस्थामा हाल कुनै सदस्यता अभिलेख छैन।',
      addedSuccess: 'सदस्य संस्थामा थपियो।',
      statusUpdated: 'सदस्यता स्थिति अद्यावधिक भयो।',
      tableHeaders: {
        member: 'सदस्य',
        role: 'भूमिका',
        status: 'स्थिति',
        joined: 'जोडिएको मिति',
      },
    },
    errors: {
      name_required: 'कम्तीमा २ अक्षरको नाम लेख्नुहोस्।',
      code_invalid: 'कोड २–२४ अक्षर, अंक, हाइफन वा अन्डरस्कोरको हुनुपर्छ।',
      type_invalid: 'सही संस्था प्रकार छान्नुहोस्।',
      province_invalid: 'सही प्रदेश छान्नुहोस्।',
      district_required: 'जिल्ला छान्नुहोस् वा लेख्नुहोस्।',
      ward_invalid: 'वडा नम्बर १ देखि ३५ बीचको पूर्ण अंक हुनुपर्छ।',
      email_invalid: 'सही इमेल ठेगाना लेख्नुहोस्।',
      phone_invalid: 'सही फोन नम्बर लेख्नुहोस्।',
      url_https_only: 'लिङ्क https:// बाट सुरु हुनुपर्छ।',
      date_invalid: 'सही मिति (YYYY-MM-DD) लेख्नुहोस्।',
      date_order: 'अन्त्य मिति सुरु मितिभन्दा पछि हुनुपर्छ।',
      grade_required: 'कक्षा वा तह लेख्नुहोस्।',
      capacity_invalid: 'क्षमता १ देखि ५०० बीचको पूर्ण अंक हुनुपर्छ।',
    },
    detailNotFound: 'संस्था अभिलेख भेटिएन वा पहुँच निषेधित छ।',
    readOnlyHint: 'तपाईंलाई यस संस्था प्रोफाइलमा हेर्ने मात्र अनुमति छ।',
  },
};

/**
 * Returns the localized workspace dashboard and institution dictionary for English or Nepali Unicode.
 */
export function getWorkspaceTranslations(language: Language): WorkspaceTranslations {
  return language === 'ne' ? workspaceNe : workspaceEn;
}

export { workspaceEn, workspaceNe };
