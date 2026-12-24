// Module imports and dependencies.
import type { Language } from '../types';

/**
 * Structured localization dictionary covering Academic Management System views.
 */
export interface AcademicsDictionary {
  // Page localized section.
  page: {
    title: string;
    subtitle: string;
    unconfiguredTitle: string;
    unconfiguredBody: string;
    noInstitutionTitle: string;
    noInstitutionBody: string;
    openInstitutions: string;
    bsDateLabel: string;
    tabsLabel: string;
    tabs: {
      classes: string;
      subjects: string;
      enrollments: string;
      attendance: string;
      timetable: string;
      reports: string;
    };
  };
  // Common localized section.
  common: {
    selectClass: string;
    selectSection: string;
    allSections: string;
    selectSubject: string;
    allSubjectsDaily: string;
    selectTeacher: string;
    selectSession: string;
    unassigned: string;
    room: string;
    capacity: string;
    actions: string;
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    edit: string;
    refresh: string;
    active: string;
    inactive: string;
    status: string;
    notes: string;
    date: string;
    loading: string;
    exportCsv: string;
    noRecords: string;
    requiredField: string;
    savedSuccess: string;
    deletedSuccess: string;
    errorGeneric: string;
    previewBanner: string;
    bsDateConverterTitle: string;
    bsDateConverterSubtitle: string;
    adDateInputLabel: string;
    convertedLabel: string;
    nepaliWeekdayLabel: string;
  };
  // Education levels localized section.
  educationLevels: {
    early_childhood: string;
    basic: string;
    secondary: string;
    higher_secondary: string;
    college_university: string;
  };
  // Subject types localized section.
  subjectTypes: {
    compulsory: string;
    optional: string;
  };
  // Admission statuses localized section.
  admissionStatuses: {
    submitted: string;
    under_review: string;
    accepted: string;
    rejected: string;
    enrolled: string;
  };
  // Enrollment statuses localized section.
  enrollmentStatuses: {
    active: string;
    promoted: string;
    transferred: string;
    withdrawn: string;
  };
  // Attendance statuses localized section.
  attendanceStatuses: {
    present: string;
    absent: string;
    late: string;
    excused: string;
  };
  // Classes localized section.
  classes: {
    title: string;
    subtitle: string;
    createClassTitle: string;
    classNameLabel: string;
    classNamePlaceholder: string;
    levelLabel: string;
    roomLabel: string;
    roomPlaceholder: string;
    capacityLabel: string;
    addClassButton: string;
    createSectionTitle: string;
    sectionNameLabel: string;
    sectionNamePlaceholder: string;
    classTeacherLabel: string;
    addSectionButton: string;
    enrolledCountLabel: string;
    sectionsHeading: string;
    noClasses: string;
    noSections: string;
    classCreated: string;
    sectionCreated: string;
    capacityBadge: string;
    editClassLevel: string;
    updateClassButton: string;
  };
  // Subjects localized section.
  subjects: {
    title: string;
    subtitle: string;
    createSubjectTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    codeLabel: string;
    codePlaceholder: string;
    creditHoursLabel: string;
    typeLabel: string;
    descriptionLabel: string;
    addSubjectButton: string;
    assignTitle: string;
    weeklyPeriodsLabel: string;
    assignButton: string;
    subjectListTitle: string;
    assignmentsListTitle: string;
    noSubjects: string;
    noAssignments: string;
    codeInvalid: string;
    creditInvalid: string;
    subjectCreated: string;
    assignmentCreated: string;
    assignmentRemoved: string;
  };
  // Enrollments localized section.
  enrollments: {
    title: string;
    subtitle: string;
    admissionsHeading: string;
    enrollmentsHeading: string;
    newAdmissionTitle: string;
    applicantName: string;
    dateOfBirth: string;
    gender: string;
    genderFemale: string;
    genderMale: string;
    genderOther: string;
    genderPreferNot: string;
    guardianName: string;
    guardianPhone: string;
    guardianEmail: string;
    targetClass: string;
    previousSchool: string;
    address: string;
    submitAdmission: string;
    phoneInvalid: string;
    emailInvalid: string;
    admissionCreated: string;
    statusUpdated: string;
    noAdmissions: string;
    enrollStudentTitle: string;
    studentSelectLabel: string;
    studentIdLabel: string;
    studentIdPlaceholder: string;
    rollNumberLabel: string;
    enrollmentDateLabel: string;
    enrollButton: string;
    enrollmentCreated: string;
    noEnrollments: string;
    filterStatusLabel: string;
    allStatuses: string;
    promoteAction: string;
    transferAction: string;
    withdrawAction: string;
    promoteModalTitle: string;
    transferModalTitle: string;
    targetSessionLabel: string;
    confirmPromote: string;
    confirmTransfer: string;
    confirmWithdraw: string;
    promotedSuccess: string;
    transferredSuccess: string;
    withdrawnSuccess: string;
    rosterSearchPlaceholder: string;
    idColumn: string;
    rollColumn: string;
    studentColumn: string;
  };
  // Attendance localized section.
  attendance: {
    title: string;
    subtitle: string;
    modeDaily: string;
    modeSubject: string;
    markAllPresent: string;
    saveAttendance: string;
    attendanceSaved: string;
    remarksPlaceholder: string;
    calendarTitle: string;
    calendarSubtitle: string;
    prevMonth: string;
    nextMonth: string;
    historyTitle: string;
    filterStudentPlaceholder: string;
    noEnrolledForAttendance: string;
    noHistoryRecords: string;
    summaryTotal: string;
    summaryPresent: string;
    summaryAbsent: string;
    summaryLate: string;
    summaryExcused: string;
    summaryRate: string;
    readOnlyNotice: string;
    markedCountLabel: string;
    legendLabel: string;
    noDateSelected: string;
    futureWarning: string;
  };
  // Timetable localized section.
  timetable: {
    title: string;
    subtitle: string;
    periodsTitle: string;
    periodNameLabel: string;
    periodNamePlaceholder: string;
    periodNumberLabel: string;
    startTimeLabel: string;
    endTimeLabel: string;
    isBreakLabel: string;
    addPeriodButton: string;
    periodCreated: string;
    periodInvalid: string;
    timeOrderInvalid: string;
    breakTag: string;
    weeklyGridTitle: string;
    assignSlotTitle: string;
    dayLabel: string;
    periodLabel: string;
    saveSlotButton: string;
    slotSaved: string;
    slotRemoved: string;
    conflictClassSlot: string;
    conflictTeacher: string;
    conflictRoom: string;
    conflictHeading: string;
    noPeriods: string;
    noEntries: string;
    emptySlot: string;
    clickToEdit: string;
    nepalWorkweekNote: string;
  };
  // Reports localized section.
  reports: {
    title: string;
    subtitle: string;
    distributionTitle: string;
    distributionSubtitle: string;
    studentBreakdownTitle: string;
    dateFromLabel: string;
    dateToLabel: string;
    applyFilter: string;
    noData: string;
    csvFilename: string;
    rateLabel: string;
    sessionsRecorded: string;
  };
}

/**
 * Localized copy dictionary for academics en.
 */
export const academicsEn: AcademicsDictionary = {
  // Page localized section.
  page: {
    title: 'Academic Management',
    subtitle:
      'Configure classes, sections, subjects, student admissions, enrollments, attendance, and Sunday–Saturday timetables.',
    unconfiguredTitle: 'Live academic database not configured',
    unconfiguredBody:
      'Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and apply the Supabase SQL migrations to persist live records. Local BS/AD calendar tools remain available below.',
    noInstitutionTitle: 'No active institution selected',
    noInstitutionBody:
      'Select or register an institution before managing classes, subjects, enrollments, attendance, or schedules.',
    openInstitutions: 'Open Institutions',
    bsDateLabel: 'Dual BS / AD Date',
    tabsLabel: 'Academic management sections',
    tabs: {
      classes: 'Classes & Sections',
      subjects: 'Subjects',
      enrollments: 'Admissions & Roster',
      attendance: 'Attendance',
      timetable: 'Timetable',
      reports: 'Reports',
    },
  },
  // Common localized section.
  common: {
    selectClass: 'Class / Grade',
    selectSection: 'Section',
    allSections: 'All sections',
    selectSubject: 'Subject',
    allSubjectsDaily: 'Daily attendance (no subject)',
    selectTeacher: 'Teacher',
    selectSession: 'Academic session',
    unassigned: 'Unassigned',
    room: 'Room',
    capacity: 'Capacity',
    actions: 'Actions',
    save: 'Save',
    saving: 'Saving...',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    refresh: 'Refresh',
    active: 'Active',
    inactive: 'Inactive',
    status: 'Status',
    notes: 'Notes',
    date: 'Date',
    loading: 'Loading academic records...',
    exportCsv: 'Export CSV',
    noRecords: 'No records found.',
    requiredField: 'This field is required.',
    savedSuccess: 'Changes saved successfully.',
    deletedSuccess: 'Record removed.',
    errorGeneric: 'Unable to complete the request. Please verify permissions and try again.',
    previewBanner: 'Read-only preview without live Supabase credentials. No mock institutional records are shown.',
    bsDateConverterTitle: 'Nepal Dual Calendar Converter (BS / AD)',
    bsDateConverterSubtitle: 'Verify Bikram Sambat equivalents for attendance dates and academic sessions (2078–2086 BS).',
    adDateInputLabel: 'Gregorian Date (AD)',
    convertedLabel: 'Bikram Sambat & AD',
    nepaliWeekdayLabel: 'Weekday',
  },
  // Education levels localized section.
  educationLevels: {
    early_childhood: 'Early Childhood (ECD / Pre-Primary)',
    basic: 'Basic Education (Grades 1–8)',
    secondary: 'Secondary Education (Grades 9–10)',
    higher_secondary: 'Higher Secondary (+2 / Grades 11–12)',
    college_university: 'College / University Program',
  },
  // Subject types localized section.
  subjectTypes: {
    compulsory: 'Compulsory',
    optional: 'Optional',
  },
  // Admission statuses localized section.
  admissionStatuses: {
    submitted: 'Submitted',
    under_review: 'Under Review',
    accepted: 'Accepted',
    rejected: 'Rejected',
    enrolled: 'Enrolled',
  },
  // Enrollment statuses localized section.
  enrollmentStatuses: {
    active: 'Active',
    promoted: 'Promoted',
    transferred: 'Transferred',
    withdrawn: 'Withdrawn',
  },
  // Attendance statuses localized section.
  attendanceStatuses: {
    present: 'Present',
    absent: 'Absent',
    late: 'Late',
    excused: 'Excused',
  },
  // Classes localized section.
  classes: {
    title: 'Classes & Sections',
    subtitle: 'Manage flexible education levels, rooms, capacities, and class teachers tailored to your institution.',
    createClassTitle: 'Add Class or Program',
    classNameLabel: 'Class / Grade Name',
    classNamePlaceholder: 'e.g., Grade 10 or BBS First Year',
    levelLabel: 'Education Level',
    roomLabel: 'Default Room',
    roomPlaceholder: 'e.g., Block A-204',
    capacityLabel: 'Seat Capacity',
    addClassButton: 'Create Class',
    createSectionTitle: 'Add Section to Class',
    sectionNameLabel: 'Section Name',
    sectionNamePlaceholder: 'e.g., A, Rose, Morning',
    classTeacherLabel: 'Class Teacher',
    addSectionButton: 'Add Section',
    enrolledCountLabel: 'Enrolled',
    sectionsHeading: 'Configured Sections',
    noClasses: 'No classes have been created for this institution yet.',
    noSections: 'No sections added for this class.',
    classCreated: 'Class created successfully.',
    sectionCreated: 'Section created successfully.',
    capacityBadge: 'seats',
    editClassLevel: 'Update Level / Room',
    updateClassButton: 'Update Class',
  },
  // Subjects localized section.
  subjects: {
    title: 'Subjects & Teacher Assignments',
    subtitle: 'Define subject codes, credit hours, compulsory or optional flags, and assign teaching staff per class.',
    createSubjectTitle: 'Create Subject',
    nameLabel: 'Subject Name',
    namePlaceholder: 'e.g., Compulsory Mathematics',
    codeLabel: 'Subject Code',
    codePlaceholder: 'e.g., MATH-101',
    creditHoursLabel: 'Credit Hours',
    typeLabel: 'Classification',
    descriptionLabel: 'Short Description',
    addSubjectButton: 'Save Subject',
    assignTitle: 'Assign Subject & Teacher to Class',
    weeklyPeriodsLabel: 'Weekly Periods',
    assignButton: 'Assign to Class',
    subjectListTitle: 'Institution Subjects',
    assignmentsListTitle: 'Class Subject Assignments',
    noSubjects: 'No subjects configured yet.',
    noAssignments: 'No subjects assigned to this class yet.',
    codeInvalid: 'Use 1–20 letters, numbers, hyphens, or underscores.',
    creditInvalid: 'Credit hours must be between 0.1 and 20.',
    subjectCreated: 'Subject saved.',
    assignmentCreated: 'Subject assigned to class.',
    assignmentRemoved: 'Subject assignment removed.',
  },
  // Enrollments localized section.
  enrollments: {
    title: 'Admissions & Student Enrollments',
    subtitle: 'Track admission applications, issue student ID numbers, enroll learners, and perform promotions or transfers.',
    admissionsHeading: 'Admission Applications',
    enrollmentsHeading: 'Active & Historical Roster',
    newAdmissionTitle: 'Record Admission Application',
    applicantName: 'Applicant Full Name',
    dateOfBirth: 'Date of Birth (AD)',
    gender: 'Gender (optional)',
    genderFemale: 'Female',
    genderMale: 'Male',
    genderOther: 'Other',
    genderPreferNot: 'Prefer not to say',
    guardianName: 'Parent / Guardian Name',
    guardianPhone: 'Guardian Phone',
    guardianEmail: 'Guardian Email (optional)',
    targetClass: 'Target Class',
    previousSchool: 'Previous School / College',
    address: 'Home Address',
    submitAdmission: 'Submit Application',
    phoneInvalid: 'Enter a valid phone number (7–20 digits/symbols).',
    emailInvalid: 'Enter a valid email address.',
    admissionCreated: 'Admission application recorded.',
    statusUpdated: 'Application status updated.',
    noAdmissions: 'No admission applications found.',
    enrollStudentTitle: 'Enroll Student Account',
    studentSelectLabel: 'Student Profile',
    studentIdLabel: 'Student ID Number',
    studentIdPlaceholder: 'e.g., SN-2082-001',
    rollNumberLabel: 'Roll Number',
    enrollmentDateLabel: 'Enrollment Date (AD)',
    enrollButton: 'Enroll Student',
    enrollmentCreated: 'Student enrolled successfully.',
    noEnrollments: 'No enrolled students match the current filter.',
    filterStatusLabel: 'Enrollment Status',
    allStatuses: 'All statuses',
    promoteAction: 'Promote',
    transferAction: 'Transfer Section',
    withdrawAction: 'Withdraw',
    promoteModalTitle: 'Promote Student to New Class',
    transferModalTitle: 'Transfer Student Section',
    targetSessionLabel: 'Target Academic Session',
    confirmPromote: 'Confirm Promotion',
    confirmTransfer: 'Confirm Transfer',
    confirmWithdraw: 'Mark Withdrawn',
    promotedSuccess: 'Student promoted via transactional RPC.',
    transferredSuccess: 'Student section updated.',
    withdrawnSuccess: 'Student status updated to withdrawn.',
    rosterSearchPlaceholder: 'Search by student name or ID...',
    idColumn: 'Student ID',
    rollColumn: 'Roll',
    studentColumn: 'Student',
  },
  // Attendance localized section.
  attendance: {
    title: 'Attendance Management',
    subtitle: 'Mark daily or subject-wise attendance with automatic BS/AD dual dates and duplicate protection.',
    modeDaily: 'Daily Class',
    modeSubject: 'Subject-wise',
    markAllPresent: 'Mark All Present',
    saveAttendance: 'Save Attendance',
    attendanceSaved: 'Attendance saved for selected date.',
    remarksPlaceholder: 'Optional note',
    calendarTitle: 'Monthly Attendance Calendar',
    calendarSubtitle: 'Select a day to review or mark attendance records.',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    historyTitle: 'Attendance History',
    filterStudentPlaceholder: 'Filter by student name...',
    noEnrolledForAttendance: 'No active students enrolled for the selected class/section.',
    noHistoryRecords: 'No attendance records found for the selected filters.',
    summaryTotal: 'Total Marked',
    summaryPresent: 'Present',
    summaryAbsent: 'Absent',
    summaryLate: 'Late',
    summaryExcused: 'Excused',
    summaryRate: 'Attendance Rate',
    readOnlyNotice: 'You have read-only access to attendance records.',
    markedCountLabel: 'Records',
    legendLabel: 'Status indicators',
    noDateSelected: 'Choose a date to begin marking.',
    futureWarning: 'Selected date is in the future. Confirm before recording attendance.',
  },
  // Timetable localized section.
  timetable: {
    title: 'Timetable Management',
    subtitle: 'Configure periods and breaks, assign weekly Sunday–Saturday schedules, and prevent teacher or room conflicts.',
    periodsTitle: 'Periods & Breaks Configuration',
    periodNameLabel: 'Period / Break Label',
    periodNamePlaceholder: 'e.g., Period 1 or Tiffin Break',
    periodNumberLabel: 'Order',
    startTimeLabel: 'Start Time',
    endTimeLabel: 'End Time',
    isBreakLabel: 'Mark as break / recess',
    addPeriodButton: 'Add Period',
    periodCreated: 'Period saved.',
    periodInvalid: 'Order must be an integer between 1 and 20.',
    timeOrderInvalid: 'End time must be strictly after start time.',
    breakTag: 'Break',
    weeklyGridTitle: 'Weekly Class Timetable (Sun–Sat)',
    assignSlotTitle: 'Assign Schedule Slot',
    dayLabel: 'Weekday',
    periodLabel: 'Period',
    saveSlotButton: 'Save Slot',
    slotSaved: 'Timetable slot saved.',
    slotRemoved: 'Timetable slot cleared.',
    conflictClassSlot: 'This class/section already has an entry in this day and period.',
    conflictTeacher: 'Selected teacher is already booked in another class during this slot.',
    conflictRoom: 'Selected room is already occupied during this slot.',
    conflictHeading: 'Scheduling conflicts detected',
    noPeriods: 'Configure timetable periods above before assigning weekly classes.',
    noEntries: 'No classes scheduled yet for this selection.',
    emptySlot: 'Free',
    clickToEdit: 'Select slot to edit',
    nepalWorkweekNote: 'Ordered Sunday through Saturday to align with Nepal school and college weeks.',
  },
  // Reports localized section.
  reports: {
    title: 'Attendance Reports & Export',
    subtitle: 'Inspect filtered attendance rates, status distribution, and download formula-safe CSV reports.',
    distributionTitle: 'Status Distribution',
    distributionSubtitle: 'Aggregated count across present, late, excused, and absent entries.',
    studentBreakdownTitle: 'Detailed Attendance Log',
    dateFromLabel: 'From Date (AD)',
    dateToLabel: 'To Date (AD)',
    applyFilter: 'Apply Filters',
    noData: 'No attendance entries match the selected reporting range.',
    csvFilename: 'siksha-nepal-attendance-report.csv',
    rateLabel: 'Attendance %',
    sessionsRecorded: 'entries',
  },
};

/**
 * Localized copy dictionary for academics ne.
 */
export const academicsNe: AcademicsDictionary = {
  // Page localized section.
  page: {
    title: 'शैक्षिक व्यवस्थापन',
    subtitle:
      'कक्षा, सेक्सन, विषय, विद्यार्थी भर्ना, नामांकन, हाजिरी र आइतबार–शनिबारको समय तालिका व्यवस्थित गर्नुहोस्।',
    unconfiguredTitle: 'प्रत्यक्ष शैक्षिक डाटाबेस कन्फिगर गरिएको छैन',
    unconfiguredBody:
      'प्रत्यक्ष रेकर्डहरू बचत गर्न VITE_SUPABASE_URL र VITE_SUPABASE_ANON_KEY जडान गरी सुपाबेस SQL माइग्रेसन चलाउनुहोस्। स्थानीय वि.सं./इ.सं. पात्रो उपकरण तल उपलब्ध छ।',
    noInstitutionTitle: 'कुनै सक्रिय संस्था छानिएको छैन',
    noInstitutionBody:
      'कक्षा, विषय, भर्ना, हाजिरी वा तालिका व्यवस्थापन गर्नुअघि संस्था छान्नुहोस् वा दर्ता गर्नुहोस्।',
    openInstitutions: 'संस्थाहरू खोल्नुहोस्',
    bsDateLabel: 'दोहोरो वि.सं. / इ.सं. मिति',
    tabsLabel: 'शैक्षिक व्यवस्थापन खण्डहरू',
    tabs: {
      classes: 'कक्षा र सेक्सन',
      subjects: 'विषयहरू',
      enrollments: 'भर्ना र विद्यार्थी',
      attendance: 'हाजिरी',
      timetable: 'समय तालिका',
      reports: 'प्रतिवेदन',
    },
  },
  // Common localized section.
  common: {
    selectClass: 'कक्षा / तह',
    selectSection: 'सेक्सन',
    allSections: 'सबै सेक्सन',
    selectSubject: 'विषय',
    allSubjectsDaily: 'दैनिक हाजिरी (विषय बिना)',
    selectTeacher: 'शिक्षक',
    selectSession: 'शैक्षिक सत्र',
    unassigned: 'तोकिएको छैन',
    room: 'कोठा',
    capacity: 'क्षमता',
    actions: 'कार्य',
    save: 'बचत गर्नुहोस्',
    saving: 'बचत हुँदैछ...',
    cancel: 'रद्द गर्नुहोस्',
    delete: 'हटाउनुहोस्',
    edit: 'सम्पादन',
    refresh: 'ताजा गर्नुहोस्',
    active: 'सक्रिय',
    inactive: 'निष्क्रिय',
    status: 'अवस्था',
    notes: 'कैफियत',
    date: 'मिति',
    loading: 'शैक्षिक विवरण लोड हुँदैछ...',
    exportCsv: 'CSV डाउनलोड',
    noRecords: 'कुनै रेकर्ड फेला परेन।',
    requiredField: 'यो विवरण अनिवार्य छ।',
    savedSuccess: 'परिवर्तन सफलतापूर्वक बचत भयो।',
    deletedSuccess: 'रेकर्ड हटाइयो।',
    errorGeneric: 'अनुरोध पूरा गर्न सकिएन। कृपया अनुमति जाँच गरी पुनः प्रयास गर्नुहोस्।',
    previewBanner: 'लाइभ Supabase बिनाको पठन-मात्र पूर्वावलोकन। नक्कली संस्थागत रेकर्ड देखाइएको छैन।',
    bsDateConverterTitle: 'नेपाल दोहोरो पात्रो रूपान्तरक (वि.सं. / इ.सं.)',
    bsDateConverterSubtitle: 'हाजिरी मिति र शैक्षिक सत्रका लागि विक्रम संवत् मिति जाँच गर्नुहोस् (२०७८–२०८६ वि.सं.)।',
    adDateInputLabel: 'अंग्रेजी मिति (AD)',
    convertedLabel: 'विक्रम संवत् र इ.सं.',
    nepaliWeekdayLabel: 'बार',
  },
  // Education levels localized section.
  educationLevels: {
    early_childhood: 'प्रारम्भिक बालविकास (ECD / पूर्व-प्राथमिक)',
    basic: 'आधारभूत शिक्षा (कक्षा १–८)',
    secondary: 'माध्यमिक शिक्षा (कक्षा ९–१०)',
    higher_secondary: 'उच्च माध्यमिक (+२ / कक्षा ११–१२)',
    college_university: 'कलेज / विश्वविद्यालय कार्यक्रम',
  },
  // Subject types localized section.
  subjectTypes: {
    compulsory: 'अनिवार्य',
    optional: 'ऐच्छिक',
  },
  // Admission statuses localized section.
  admissionStatuses: {
    submitted: 'दर्ता भएको',
    under_review: 'छानबिनमा',
    accepted: 'स्वीकृत',
    rejected: 'अस्वीकृत',
    enrolled: 'भर्ना भएको',
  },
  // Enrollment statuses localized section.
  enrollmentStatuses: {
    active: 'सक्रिय',
    promoted: 'उत्तीर्ण / पदोन्नति',
    transferred: 'स्थानान्तरण',
    withdrawn: 'विदा / रद्द',
  },
  // Attendance statuses localized section.
  attendanceStatuses: {
    present: 'उपस्थित',
    absent: 'अनुपस्थित',
    late: 'ढिलो',
    excused: 'विदा स्वीकृत',
  },
  // Classes localized section.
  classes: {
    title: 'कक्षा र सेक्सनहरू',
    subtitle: 'संस्था अनुसार लचिलो शिक्षा तह, कोठा, क्षमता र कक्षा शिक्षक व्यवस्थापन गर्नुहोस्।',
    createClassTitle: 'कक्षा वा कार्यक्रम थप्नुहोस्',
    classNameLabel: 'कक्षाको नाम',
    classNamePlaceholder: 'जस्तै: कक्षा १० वा बि.बि.एस. प्रथम वर्ष',
    levelLabel: 'शिक्षा तह',
    roomLabel: 'मुख्य कोठा',
    roomPlaceholder: 'जस्तै: ब्लक A-204',
    capacityLabel: 'विद्यार्थी क्षमता',
    addClassButton: 'कक्षा सिर्जना गर्नुहोस्',
    createSectionTitle: 'कक्षामा सेक्सन थप्नुहोस्',
    sectionNameLabel: 'सेक्सनको नाम',
    sectionNamePlaceholder: 'जस्तै: क, A, बिहानी',
    classTeacherLabel: 'कक्षा शिक्षक',
    addSectionButton: 'सेक्सन थप्नुहोस्',
    enrolledCountLabel: 'भर्ना संख्या',
    sectionsHeading: 'तोकिएका सेक्सनहरू',
    noClasses: 'यस संस्थाका लागि हालसम्म कुनै कक्षा थपिएको छैन।',
    noSections: 'यस कक्षामा कुनै सेक्सन थपिएको छैन।',
    classCreated: 'कक्षा सफलतापूर्वक सिर्जना भयो।',
    sectionCreated: 'सेक्सन सफलतापूर्वक थपियो।',
    capacityBadge: 'सिट',
    editClassLevel: 'तह / कोठा परिमार्जन',
    updateClassButton: 'कक्षा अद्यावधिक',
  },
  // Subjects localized section.
  subjects: {
    title: 'विषय र शिक्षक जिम्मेवारी',
    subtitle: 'विषय कोड, क्रेडिट घण्टा, अनिवार्य वा ऐच्छिक वर्गीकरण र कक्षा अनुसार शिक्षक तोक्नुहोस्।',
    createSubjectTitle: 'नयाँ विषय थप्नुहोस्',
    nameLabel: 'विषयको नाम',
    namePlaceholder: 'जस्तै: अनिवार्य गणित',
    codeLabel: 'विषय कोड',
    codePlaceholder: 'जस्तै: MATH-101',
    creditHoursLabel: 'क्रेडिट घण्टा',
    typeLabel: 'वर्गीकरण',
    descriptionLabel: 'संक्षिप्त विवरण',
    addSubjectButton: 'विषय बचत गर्नुहोस्',
    assignTitle: 'कक्षामा विषय र शिक्षक तोक्नुहोस्',
    weeklyPeriodsLabel: 'साप्ताहिक घण्टी',
    assignButton: 'कक्षामा जोड्नुहोस्',
    subjectListTitle: 'संस्थाका विषयहरू',
    assignmentsListTitle: 'कक्षा विषय जिम्मेवारीहरू',
    noSubjects: 'हालसम्म कुनै विषय थपिएको छैन।',
    noAssignments: 'यस कक्षामा कुनै विषय तोकिएको छैन।',
    codeInvalid: '१–२० अक्षर, अंक, ड्यास वा अन्डरस्कोर प्रयोग गर्नुहोस्।',
    creditInvalid: 'क्रेडिट घण्टा ०.१ देखि २० भित्र हुनुपर्छ।',
    subjectCreated: 'विषय बचत भयो।',
    assignmentCreated: 'कक्षामा विषय तोकियो।',
    assignmentRemoved: 'विषय जिम्मेवारी हटाइयो।',
  },
  // Enrollments localized section.
  enrollments: {
    title: 'भर्ना र विद्यार्थी नामांकन',
    subtitle: 'भर्ना आवेदन, विद्यार्थी परिचय नम्बर, कक्षा पदोन्नति र सेक्सन स्थानान्तरण व्यवस्थापन गर्नुहोस्।',
    admissionsHeading: 'भर्ना आवेदनहरू',
    enrollmentsHeading: 'सक्रिय तथा ऐतिहासिक नामांकन',
    newAdmissionTitle: 'नयाँ भर्ना आवेदन दर्ता',
    applicantName: 'आवेदकको पूरा नाम',
    dateOfBirth: 'जन्म मिति (AD)',
    gender: 'लिङ्ग (ऐच्छिक)',
    genderFemale: 'महिला',
    genderMale: 'पुरुष',
    genderOther: 'अन्य',
    genderPreferNot: 'उल्लेख नगर्ने',
    guardianName: 'अभिभावकको नाम',
    guardianPhone: 'अभिभावकको फोन',
    guardianEmail: 'अभिभावकको इमेल (ऐच्छिक)',
    targetClass: 'आवेदित कक्षा',
    previousSchool: 'अघिल्लो विद्यालय / कलेज',
    address: 'ठेगाना',
    submitAdmission: 'आवेदन पेश गर्नुहोस्',
    phoneInvalid: 'मान्य फोन नम्बर राख्नुहोस् (७–२० अंक)।',
    emailInvalid: 'मान्य इमेल ठेगाना राख्नुहोस्।',
    admissionCreated: 'भर्ना आवेदन दर्ता भयो।',
    statusUpdated: 'आवेदनको अवस्था अद्यावधिक भयो।',
    noAdmissions: 'कुनै भर्ना आवेदन फेला परेन।',
    enrollStudentTitle: 'विद्यार्थी खाता नामांकन',
    studentSelectLabel: 'विद्यार्थी प्रोफाइल',
    studentIdLabel: 'विद्यार्थी परिचय नम्बर',
    studentIdPlaceholder: 'जस्तै: SN-2082-001',
    rollNumberLabel: 'रोल नम्बर',
    enrollmentDateLabel: 'भर्ना मिति (AD)',
    enrollButton: 'विद्यार्थी भर्ना गर्नुहोस्',
    enrollmentCreated: 'विद्यार्थी सफलतापूर्वक भर्ना भयो।',
    noEnrollments: 'फिल्टर अनुसार कुनै विद्यार्थी फेला परेन।',
    filterStatusLabel: 'भर्ना अवस्था',
    allStatuses: 'सबै अवस्था',
    promoteAction: 'पदोन्नति',
    transferAction: 'सेक्सन सार्नुहोस्',
    withdrawAction: 'रद्द / विदा',
    promoteModalTitle: 'विद्यार्थीलाई नयाँ कक्षामा पदोन्नति',
    transferModalTitle: 'विद्यार्थीको सेक्सन स्थानान्तरण',
    targetSessionLabel: 'लक्षित शैक्षिक सत्र',
    confirmPromote: 'पदोन्नति पुष्टि गर्नुहोस्',
    confirmTransfer: 'स्थानान्तरण पुष्टि गर्नुहोस्',
    confirmWithdraw: 'विदा भएको पुष्टि गर्नुहोस्',
    promotedSuccess: 'विद्यार्थी पदोन्नति सफलतापूर्वक सम्पन्न भयो।',
    transferredSuccess: 'विद्यार्थीको सेक्सन अद्यावधिक भयो।',
    withdrawnSuccess: 'विद्यार्थी अवस्था विदामा परिवर्तन भयो।',
    rosterSearchPlaceholder: 'नाम वा परिचय नम्बर खोज्नुहोस्...',
    idColumn: 'परिचय नं.',
    rollColumn: 'रोल',
    studentColumn: 'विद्यार्थी',
  },
  // Attendance localized section.
  attendance: {
    title: 'हाजिरी व्यवस्थापन',
    subtitle: 'दोहोरो वि.सं./इ.सं. मिति र डुप्लिकेट सुरक्षा सहित दैनिक वा विषयगत हाजिरी लिनुहोस्।',
    modeDaily: 'दैनिक कक्षा',
    modeSubject: 'विषयगत',
    markAllPresent: 'सबै उपस्थित',
    saveAttendance: 'हाजिरी बचत गर्नुहोस्',
    attendanceSaved: 'छानिएको मितिको हाजिरी बचत भयो।',
    remarksPlaceholder: 'ऐच्छिक कैफियत',
    calendarTitle: 'मासिक हाजिरी पात्रो',
    calendarSubtitle: 'हाजिरी हेर्न वा लिन कुनै दिन छान्नुहोस्।',
    prevMonth: 'अघिल्लो महिना',
    nextMonth: 'अर्को महिना',
    historyTitle: 'हाजिरी इतिहास',
    filterStudentPlaceholder: 'विद्यार्थीको नामले खोज्नुहोस्...',
    noEnrolledForAttendance: 'छानिएको कक्षा/सेक्सनमा सक्रिय विद्यार्थी छैनन्।',
    noHistoryRecords: 'छानिएका फिल्टरमा हाजिरी विवरण छैन।',
    summaryTotal: 'जम्मा हाजिरी',
    summaryPresent: 'उपस्थित',
    summaryAbsent: 'अनुपस्थित',
    summaryLate: 'ढिलो',
    summaryExcused: 'विदा स्वीकृत',
    summaryRate: 'उपस्थिति दर',
    readOnlyNotice: 'तपाईंसँग हाजिरी विवरण हेर्ने मात्र अनुमति छ।',
    markedCountLabel: 'रेकर्ड',
    legendLabel: 'अवस्था संकेत',
    noDateSelected: 'हाजिरी लिन मिति छान्नुहोस्।',
    futureWarning: 'छानिएको मिति भविष्यको हो। बचत गर्नुअघि पुष्टि गर्नुहोस्।',
  },
  // Timetable localized section.
  timetable: {
    title: 'समय तालिका व्यवस्थापन',
    subtitle: 'घण्टी र विश्राम समय तोक्नुहोस्, आइतबार–शनिबारको तालिका बनाउनुहोस् र शिक्षक/कोठा टकराव रोक्नुहोस्।',
    periodsTitle: 'घण्टी र विश्राम समय सेटिङ',
    periodNameLabel: 'घण्टी / विश्रामको नाम',
    periodNamePlaceholder: 'जस्तै: पहिलो घण्टी वा खाजा समय',
    periodNumberLabel: 'क्रम',
    startTimeLabel: 'सुरु समय',
    endTimeLabel: 'अन्त्य समय',
    isBreakLabel: 'खाजा / विश्राम समयको रूपमा चिन्ह लगाउनुहोस्',
    addPeriodButton: 'घण्टी थप्नुहोस्',
    periodCreated: 'घण्टी बचत भयो।',
    periodInvalid: 'क्रम १ देखि २० भित्रको पूर्णांक हुनुपर्छ।',
    timeOrderInvalid: 'अन्त्य समय सुरु समयभन्दा पछि हुनुपर्छ।',
    breakTag: 'विश्राम',
    weeklyGridTitle: 'साप्ताहिक कक्षा समय तालिका (आइत–शनि)',
    assignSlotTitle: 'समय तालिका स्लट तोक्नुहोस्',
    dayLabel: 'बार',
    periodLabel: 'घण्टी',
    saveSlotButton: 'स्लट बचत गर्नुहोस्',
    slotSaved: 'समय तालिका स्लट बचत भयो।',
    slotRemoved: 'समय तालिका स्लट हटाइयो।',
    conflictClassSlot: 'यस कक्षा/सेक्सनमा यही बार र घण्टीमा पहिले नै कक्षा तोकिएको छ।',
    conflictTeacher: 'छानिएका शिक्षक यस समयमा अर्को कक्षामा व्यस्त हुनुहुन्छ।',
    conflictRoom: 'छानिएको कोठा यस समयमा पहिले नै प्रयोगमा छ।',
    conflictHeading: 'समय तालिका टकराव फेला पर्यो',
    noPeriods: 'साप्ताहिक तालिका बनाउनुअघि माथि घण्टीहरू थप्नुहोस्।',
    noEntries: 'यस छनोटका लागि तालिका तोकिएको छैन।',
    emptySlot: 'खाली',
    clickToEdit: 'सम्पादन गर्न छान्नुहोस्',
    nepalWorkweekNote: 'नेपालका विद्यालय र कलेजको कार्यसप्ताह अनुसार आइतबारदेखि शनिबारसम्म क्रमबद्ध गरिएको।',
  },
  // Reports localized section.
  reports: {
    title: 'हाजिरी प्रतिवेदन र निर्यात',
    subtitle: 'फिल्टर गरिएको उपस्थिति दर, अवस्था वितरण र सुरक्षित CSV प्रतिवेदन डाउनलोड गर्नुहोस्।',
    distributionTitle: 'हाजिरी अवस्था वितरण',
    distributionSubtitle: 'उपस्थित, ढिलो, विदा स्वीकृत र अनुपस्थित संख्याको तुलनात्मक विवरण।',
    studentBreakdownTitle: 'विस्तृत हाजिरी लग',
    dateFromLabel: 'देखि मिति (AD)',
    dateToLabel: 'सम्म मिति (AD)',
    applyFilter: 'फिल्टर लागू गर्नुहोस्',
    noData: 'छानिएको मिति दायरामा कुनै हाजिरी विवरण छैन।',
    csvFilename: 'siksha-nepal-attendance-report.csv',
    rateLabel: 'उपस्थिति %',
    sessionsRecorded: 'प्रविष्टि',
  },
};

/**
 * Helper to get academics translations.
 */
export function getAcademicsTranslations(language: Language): AcademicsDictionary {
  return language === 'ne' ? academicsNe : academicsEn;
}
