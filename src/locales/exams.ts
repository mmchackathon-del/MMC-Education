// Module imports and dependencies.
import type { Language } from '../types';

/**
 * Structured localization dictionary for Examination and Results Management.
 */
export interface ExamsDictionary {
  // Page localized section.
  page: {
    title: string;
    subtitle: string;
    noInstitutionTitle: string;
    noInstitutionBody: string;
    openInstitutions: string;
    tabsLabel: string;
    tabs: {
      exams: string;
      marks: string;
      grading: string;
      results: string;
      reportCards: string;
      performance: string;
    };
  };
  // Common localized section.
  common: {
    loading: string;
    saving: string;
    save: string;
    cancel: string;
    refresh: string;
    all: string;
    optional: string;
    unassigned: string;
    requiredField: string;
    errorGeneric: string;
    savedSuccess: string;
    noRecords: string;
    previousPage: string;
    nextPage: string;
    pageLabel: string;
    exportCsv: string;
    downloadPdf: string;
    selectExamPrompt: string;
  };
  // Exam types localized section.
  examTypes: {
    class_test: string;
    unit_test: string;
    first_term: string;
    second_term: string;
    terminal: string;
    pre_board: string;
    final: string;
    practical: string;
    custom: string;
  };
  // Exam statuses localized section.
  examStatuses: {
    draft: string;
    scheduled: string;
    marks_entry: string;
    submitted: string;
    approved: string;
    published: string;
    archived: string;
  };
  // Grading modes localized section.
  gradingModes: {
    percentage: string;
    letter_grade: string;
    gpa: string;
    cgpa: string;
    pass_fail: string;
  };
  // Marks statuses localized section.
  marksStatuses: {
    draft: string;
    submitted: string;
    approved: string;
    locked: string;
  };
  // Result statuses localized section.
  resultStatuses: {
    pass: string;
    fail: string;
    absent: string;
    incomplete: string;
    withheld: string;
  };
  // Exams localized section.
  exams: {
    createTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    typeLabel: string;
    customTypeLabel: string;
    sessionLabel: string;
    gradingLabel: string;
    startDateLabel: string;
    endDateLabel: string;
    descriptionLabel: string;
    enableRankingLabel: string;
    createButton: string;
    examCreated: string;
    dateOrderError: string;
    listTitle: string;
    noExams: string;
    noExamsPreviewHint: string;
    scheduleTitle: string;
    assignClassLabel: string;
    sectionLabel: string;
    subjectLabel: string;
    examDateLabel: string;
    startTimeLabel: string;
    endTimeLabel: string;
    roomLabel: string;
    theoryFullLabel: string;
    theoryPassLabel: string;
    practicalFullLabel: string;
    practicalPassLabel: string;
    creditHoursLabel: string;
    addScheduleButton: string;
    scheduleCreated: string;
    noSchedules: string;
    noticeTitle: string;
    noticeTitleLabel: string;
    noticeBodyLabel: string;
    publishNoticeButton: string;
    noticePublished: string;
    fullPassSummary: string;
    publishedBadge: string;
    selectExamLabel: string;
  };
  // Marks localized section.
  marks: {
    title: string;
    subtitle: string;
    selectScheduleLabel: string;
    noSchedulesHint: string;
    lockedNotice: string;
    readOnlyNotice: string;
    studentHeader: string;
    theoryHeader: string;
    practicalHeader: string;
    totalHeader: string;
    absentHeader: string;
    statusHeader: string;
    remarksHeader: string;
    saveDraftButton: string;
    submitMarksButton: string;
    draftSaved: string;
    submittedSuccess: string;
    invalidMarksError: string;
    noStudents: string;
    keyboardHint: string;
  };
  // Grading localized section.
  grading: {
    title: string;
    subtitle: string;
    policyNoteTitle: string;
    policyNoteBody: string;
    templatesTitle: string;
    applyTemplateButton: string;
    createConfigTitle: string;
    configNameLabel: string;
    configNamePlaceholder: string;
    modeLabel: string;
    gpaScaleLabel: string;
    passPercentageLabel: string;
    componentPassLabel: string;
    creditWeightedLabel: string;
    rankingDefaultLabel: string;
    isDefaultLabel: string;
    saveConfigButton: string;
    configSaved: string;
    savedConfigsTitle: string;
    noConfigs: string;
    boundariesTitle: string;
    addBoundaryButton: string;
    removeBoundaryLabel: string;
    gradeLabelCol: string;
    minPctCol: string;
    maxPctCol: string;
    gpaCol: string;
    passingCol: string;
    calculatorTitle: string;
    calculatorSubtitle: string;
    calcTheoryObtLabel: string;
    calcTheoryFullLabel: string;
    calcPracticalObtLabel: string;
    calcPracticalFullLabel: string;
    calcResultLabel: string;
    calcPassText: string;
    calcFailText: string;
    defaultBadge: string;
  };
  // Results localized section.
  results: {
    title: string;
    subtitle: string;
    processButton: string;
    approveButton: string;
    publishButton: string;
    processedMessage: string;
    approvedMessage: string;
    publishedMessage: string;
    alreadyPublishedNotice: string;
    noResults: string;
    rankHeader: string;
    studentHeader: string;
    obtainedHeader: string;
    percentageHeader: string;
    gradeHeader: string;
    gpaHeader: string;
    statusHeader: string;
    publishedLabel: string;
    draftLabel: string;
    teacherRemarksLabel: string;
    principalRemarksLabel: string;
    saveRemarksButton: string;
    remarksSaved: string;
    auditTitle: string;
    noAuditLogs: string;
    auditActionHeader: string;
    auditEntityHeader: string;
    auditTimeHeader: string;
    filterClassLabel: string;
    filterStatusLabel: string;
    workflowLabel: string;
  };
  // Report cards localized section.
  reportCards: {
    title: string;
    subtitle: string;
    selectStudentLabel: string;
    noPublishedResults: string;
    officialHeading: string;
    studentInfoHeading: string;
    examInfoHeading: string;
    subjectCol: string;
    fullMarksCol: string;
    passMarksCol: string;
    theoryCol: string;
    practicalCol: string;
    obtainedCol: string;
    gradeCol: string;
    gradePointCol: string;
    statusCol: string;
    summaryTotal: string;
    summaryPercentage: string;
    summaryGpa: string;
    summaryGrade: string;
    summaryRank: string;
    summaryAttendance: string;
    summaryPublishedDate: string;
    teacherRemarksTitle: string;
    principalRemarksTitle: string;
    classTeacherSign: string;
    principalSign: string;
    examControllerSign: string;
    printPdfHint: string;
    notAvailable: string;
  };
  // Performance localized section.
  performance: {
    title: string;
    subtitle: string;
    totalStudents: string;
    passCount: string;
    failCount: string;
    passRate: string;
    averagePct: string;
    highestPct: string;
    lowestPct: string;
    averageGpa: string;
    gradeDistributionTitle: string;
    noPerformanceData: string;
    studentsUnit: string;
  };
}

/**
 * Localized copy dictionary for exams en.
 */
export const examsEn: ExamsDictionary = {
  // Page localized section.
  page: {
    title: 'Examinations & Results Management',
    subtitle:
      'Configure institution-specific grading rules, schedule examinations, enter marks with audit trails, approve and publish results, and download PDF report cards.',
    noInstitutionTitle: 'No active institution selected',
    noInstitutionBody: 'Select or register an institution before configuring examinations or viewing results.',
    openInstitutions: 'Open Institutions',
    tabsLabel: 'Examination management sections',
    tabs: {
      exams: 'Exams & Schedule',
      marks: 'Marks Entry',
      grading: 'Grading Scales',
      results: 'Results & Approval',
      reportCards: 'Report Cards',
      performance: 'Performance',
    },
  },
  // Common localized section.
  common: {
    loading: 'Loading examination data...',
    saving: 'Saving...',
    save: 'Save',
    cancel: 'Cancel',
    refresh: 'Refresh',
    all: 'All',
    optional: 'Optional',
    unassigned: 'Unassigned',
    requiredField: 'This field is required.',
    errorGeneric: 'Unable to complete the request. Verify permissions and try again.',
    savedSuccess: 'Changes saved.',
    noRecords: 'No records found.',
    previousPage: 'Previous',
    nextPage: 'Next',
    pageLabel: 'Page',
    exportCsv: 'Export CSV',
    downloadPdf: 'Download / Print PDF',
    selectExamPrompt: 'Select an examination to continue.',
  },
  // Exam types localized section.
  examTypes: {
    class_test: 'Class Test',
    unit_test: 'Unit Test',
    first_term: 'First Terminal',
    second_term: 'Second Terminal',
    terminal: 'Terminal Examination',
    pre_board: 'Pre-Board Examination',
    final: 'Final Examination',
    practical: 'Practical Examination',
    custom: 'Custom Examination',
  },
  // Exam statuses localized section.
  examStatuses: {
    draft: 'Draft',
    scheduled: 'Scheduled',
    marks_entry: 'Marks Entry',
    submitted: 'Submitted',
    approved: 'Approved',
    published: 'Published',
    archived: 'Archived',
  },
  // Grading modes localized section.
  gradingModes: {
    percentage: 'Percentage / Division',
    letter_grade: 'Letter Grade',
    gpa: 'GPA (Term)',
    cgpa: 'CGPA (Cumulative)',
    pass_fail: 'Pass / Fail Only',
  },
  // Marks statuses localized section.
  marksStatuses: {
    draft: 'Draft',
    submitted: 'Submitted',
    approved: 'Approved',
    locked: 'Locked',
  },
  // Result statuses localized section.
  resultStatuses: {
    pass: 'Pass',
    fail: 'Fail',
    absent: 'Absent',
    incomplete: 'Incomplete',
    withheld: 'Withheld',
  },
  // Exams localized section.
  exams: {
    createTitle: 'Create Examination',
    nameLabel: 'Examination Name',
    namePlaceholder: 'e.g., First Terminal Examination 2083',
    typeLabel: 'Examination Type',
    customTypeLabel: 'Custom Type Label',
    sessionLabel: 'Academic Session',
    gradingLabel: 'Grading Configuration',
    startDateLabel: 'Start Date',
    endDateLabel: 'End Date',
    descriptionLabel: 'Description / Instructions',
    enableRankingLabel: 'Enable class position / ranking in published results',
    createButton: 'Create Examination',
    examCreated: 'Examination created.',
    dateOrderError: 'End date must be on or after start date.',
    listTitle: 'Examinations Directory',
    noExams: 'No examinations have been created yet.',
    noExamsPreviewHint:
      'Connect Supabase and apply the database SQL migrations to create exams, enter marks, approve results, and issue report cards.',
    scheduleTitle: 'Subject Schedule & Marks Scheme',
    assignClassLabel: 'Class',
    sectionLabel: 'Section (optional)',
    subjectLabel: 'Subject',
    examDateLabel: 'Exam Date',
    startTimeLabel: 'Start Time',
    endTimeLabel: 'End Time',
    roomLabel: 'Room / Hall',
    theoryFullLabel: 'Theory Full Marks',
    theoryPassLabel: 'Theory Pass Marks',
    practicalFullLabel: 'Practical Full Marks',
    practicalPassLabel: 'Practical Pass Marks',
    creditHoursLabel: 'Credit Hours',
    addScheduleButton: 'Add Subject Schedule',
    scheduleCreated: 'Subject schedule added.',
    noSchedules: 'No subject schedules added for this examination yet.',
    noticeTitle: 'Examination Notice',
    noticeTitleLabel: 'Notice Heading',
    noticeBodyLabel: 'Notice Details / Routine Summary',
    publishNoticeButton: 'Publish Notice',
    noticePublished: 'Examination notice published.',
    fullPassSummary: 'Full / Pass',
    publishedBadge: 'Published',
    selectExamLabel: 'Active Examination',
  },
  // Marks localized section.
  marks: {
    title: 'Teacher Marks Entry',
    subtitle: 'Enter theory and practical marks, save drafts, or submit for administrative approval.',
    selectScheduleLabel: 'Class & Subject Schedule',
    noSchedulesHint: 'Add at least one subject schedule in Exams & Schedule before entering marks.',
    lockedNotice: 'Marks are locked because this examination has been approved or published.',
    readOnlyNotice: 'Read-only access. Only assigned teachers and authorized academic staff can edit marks.',
    studentHeader: 'Student',
    theoryHeader: 'Theory',
    practicalHeader: 'Practical',
    totalHeader: 'Total',
    absentHeader: 'Absent',
    statusHeader: 'Status',
    remarksHeader: 'Remarks',
    saveDraftButton: 'Save Drafts',
    submitMarksButton: 'Submit for Approval',
    draftSaved: 'Draft marks saved and logged.',
    submittedSuccess: 'Marks submitted for approval.',
    invalidMarksError: 'One or more entries exceed full marks or contain invalid values.',
    noStudents: 'No enrolled students found for the selected class.',
    keyboardHint: 'Use Tab and Enter to move quickly between student rows.',
  },
  // Grading localized section.
  grading: {
    title: 'Institution Grading Rules',
    subtitle:
      'Configure grading modes, GPA scales, pass thresholds, and boundaries tailored to each institution.',
    policyNoteTitle: 'Flexible Institution Policy',
    policyNoteBody:
      'No single grading system is hardcoded globally. Choose a reference template below, adjust boundaries, and save institution-specific schemes.',
    templatesTitle: 'Reference Templates',
    applyTemplateButton: 'Load Template',
    createConfigTitle: 'Grading Scheme Configuration',
    configNameLabel: 'Scheme Name',
    configNamePlaceholder: 'e.g., Secondary NEB 4.0 Scale',
    modeLabel: 'Evaluation Mode',
    gpaScaleLabel: 'GPA Scale (e.g., 4.0)',
    passPercentageLabel: 'Minimum Pass (%)',
    componentPassLabel: 'Require separate pass in theory and practical',
    creditWeightedLabel: 'Calculate GPA weighted by subject credit hours',
    rankingDefaultLabel: 'Enable ranking by default',
    isDefaultLabel: 'Set as institution default scheme',
    saveConfigButton: 'Save Grading Scheme',
    configSaved: 'Grading scheme saved.',
    savedConfigsTitle: 'Saved Institution Schemes',
    noConfigs: 'No custom grading schemes saved yet.',
    boundariesTitle: 'Grade Boundaries',
    addBoundaryButton: 'Add Band',
    removeBoundaryLabel: 'Remove band',
    gradeLabelCol: 'Label',
    minPctCol: 'Min %',
    maxPctCol: 'Max %',
    gpaCol: 'GP',
    passingCol: 'Pass',
    calculatorTitle: 'Live Grade Calculator',
    calculatorSubtitle: 'Preview how the active grading scheme evaluates theory and practical marks.',
    calcTheoryObtLabel: 'Theory Obtained',
    calcTheoryFullLabel: 'Theory Full',
    calcPracticalObtLabel: 'Practical Obtained',
    calcPracticalFullLabel: 'Practical Full',
    calcResultLabel: 'Evaluated Result',
    calcPassText: 'PASS',
    calcFailText: 'FAIL',
    defaultBadge: 'Default',
  },
  // Results localized section.
  results: {
    title: 'Result Processing & Publication',
    subtitle: 'Run transactional result calculations, approve marks, publish once, and review audit logs.',
    processButton: 'Process Results',
    approveButton: 'Approve Results',
    publishButton: 'Publish Results',
    processedMessage: 'Results processed successfully.',
    approvedMessage: 'Examination results approved and marks locked.',
    publishedMessage: 'Results published. Students and linked parents can now view report cards.',
    alreadyPublishedNotice: 'Results are published and protected from duplicate publication or unauthorized edits.',
    noResults: 'No processed results yet. Save marks and select Process Results.',
    rankHeader: 'Rank',
    studentHeader: 'Student',
    obtainedHeader: 'Obtained / Full',
    percentageHeader: 'Percentage',
    gradeHeader: 'Grade',
    gpaHeader: 'GPA',
    statusHeader: 'Status',
    publishedLabel: 'Published',
    draftLabel: 'Unpublished',
    teacherRemarksLabel: 'Teacher Remarks',
    principalRemarksLabel: 'Principal Remarks',
    saveRemarksButton: 'Save Remarks',
    remarksSaved: 'Remarks updated.',
    auditTitle: 'Audit Trail',
    noAuditLogs: 'No audit log entries recorded for this examination yet.',
    auditActionHeader: 'Action',
    auditEntityHeader: 'Entity',
    auditTimeHeader: 'Timestamp',
    filterClassLabel: 'Filter by Class',
    filterStatusLabel: 'Filter by Status',
    workflowLabel: 'Result Workflow',
  },
  // Report cards localized section.
  reportCards: {
    title: 'Official Report Cards',
    subtitle: 'View and download printable A4 PDF report cards with full English and Nepali Unicode clarity.',
    selectStudentLabel: 'Select Student Result',
    noPublishedResults: 'No published report cards are available yet for this examination.',
    officialHeading: 'Official Academic Report Card',
    studentInfoHeading: 'Student Details',
    examInfoHeading: 'Examination Details',
    subjectCol: 'Subject',
    fullMarksCol: 'FM',
    passMarksCol: 'PM',
    theoryCol: 'TH',
    practicalCol: 'PR',
    obtainedCol: 'Total',
    gradeCol: 'Grade',
    gradePointCol: 'GP',
    statusCol: 'Status',
    summaryTotal: 'Grand Total',
    summaryPercentage: 'Percentage',
    summaryGpa: 'GPA',
    summaryGrade: 'Final Grade',
    summaryRank: 'Position / Rank',
    summaryAttendance: 'Attendance',
    summaryPublishedDate: 'Published On',
    teacherRemarksTitle: 'Class Teacher Remarks',
    principalRemarksTitle: 'Principal Remarks',
    classTeacherSign: 'Class Teacher',
    principalSign: 'Principal / Head Teacher',
    examControllerSign: 'Examination Controller',
    printPdfHint: 'Choose "Save as PDF" in the print dialog for a crisp A4 vector PDF.',
    notAvailable: 'N/A',
  },
  // Performance localized section.
  performance: {
    title: 'Academic Performance Summary',
    subtitle: 'Pass/fail breakdown, score range, average GPA, and grade distribution.',
    totalStudents: 'Total Students',
    passCount: 'Passed',
    failCount: 'Failed / Absent',
    passRate: 'Pass Rate',
    averagePct: 'Average %',
    highestPct: 'Highest %',
    lowestPct: 'Lowest %',
    averageGpa: 'Average GPA',
    gradeDistributionTitle: 'Grade Distribution',
    noPerformanceData: 'Process results for an examination to view performance analytics.',
    studentsUnit: 'students',
  },
};

/**
 * Localized copy dictionary for exams ne.
 */
export const examsNe: ExamsDictionary = {
  // Page localized section.
  page: {
    title: 'परीक्षा तथा नतिजा व्यवस्थापन',
    subtitle:
      'संस्था अनुकूल ग्रेडिङ नियम, परीक्षा तालिका, सुरक्षित अंक प्रविष्टि, नतिजा स्वीकृति तथा प्रकाशन र PDF मार्कसिट डाउनलोड व्यवस्थित गर्नुहोस्।',
    noInstitutionTitle: 'कुनै सक्रिय संस्था छानिएको छैन',
    noInstitutionBody: 'परीक्षा व्यवस्थापन वा नतिजा हेर्नअघि संस्था छान्नुहोस् वा दर्ता गर्नुहोस्।',
    openInstitutions: 'संस्थाहरू खोल्नुहोस्',
    tabsLabel: 'परीक्षा व्यवस्थापन खण्डहरू',
    tabs: {
      exams: 'परीक्षा र तालिका',
      marks: 'अंक प्रविष्टि',
      grading: 'ग्रेडिङ प्रणाली',
      results: 'नतिजा र स्वीकृति',
      reportCards: 'रिपोर्ट कार्ड',
      performance: 'प्रदर्शन सारांश',
    },
  },
  // Common localized section.
  common: {
    loading: 'परीक्षा विवरण लोड हुँदैछ...',
    saving: 'बचत हुँदैछ...',
    save: 'बचत गर्नुहोस्',
    cancel: 'रद्द गर्नुहोस्',
    refresh: 'ताजा गर्नुहोस्',
    all: 'सबै',
    optional: 'ऐच्छिक',
    unassigned: 'तोकिएको छैन',
    requiredField: 'यो विवरण अनिवार्य छ।',
    errorGeneric: 'अनुरोध पूरा गर्न सकिएन। अनुमति जाँच गरी पुनः प्रयास गर्नुहोस्।',
    savedSuccess: 'परिवर्तन बचत भयो।',
    noRecords: 'कुनै विवरण फेला परेन।',
    previousPage: 'अघिल्लो',
    nextPage: 'अर्को',
    pageLabel: 'पृष्ठ',
    exportCsv: 'CSV निर्यात',
    downloadPdf: 'PDF डाउनलोड / प्रिन्ट गर्नुहोस्',
    selectExamPrompt: 'अगाडि बढ्न कुनै परीक्षा छान्नुहोस्।',
  },
  // Exam types localized section.
  examTypes: {
    class_test: 'कक्षा परीक्षा',
    unit_test: 'एकाइ परीक्षा',
    first_term: 'प्रथम त्रैमासिक',
    second_term: 'द्वितीय त्रैमासिक',
    terminal: 'त्रैमासिक परीक्षा',
    pre_board: 'प्रि-बोर्ड परीक्षा',
    final: 'वार्षिक / अन्तिम परीक्षा',
    practical: 'प्रयोगात्मक परीक्षा',
    custom: 'अन्य / विशेष परीक्षा',
  },
  // Exam statuses localized section.
  examStatuses: {
    draft: 'मस्यौदा',
    scheduled: 'तालिका तयार',
    marks_entry: 'अंक प्रविष्टि',
    submitted: 'पेश भएको',
    approved: 'स्वीकृत',
    published: 'प्रकाशित',
    archived: 'संग्रहित',
  },
  // Grading modes localized section.
  gradingModes: {
    percentage: 'प्रतिशत / श्रेणी',
    letter_grade: 'अक्षर ग्रेड',
    gpa: 'GPA (सत्र)',
    cgpa: 'CGPA (संचित)',
    pass_fail: 'उत्तीर्ण / अनुत्तीर्ण मात्र',
  },
  // Marks statuses localized section.
  marksStatuses: {
    draft: 'मस्यौदा',
    submitted: 'पेश भएको',
    approved: 'स्वीकृत',
    locked: 'लक गरिएको',
  },
  // Result statuses localized section.
  resultStatuses: {
    pass: 'उत्तीर्ण',
    fail: 'अनुत्तीर्ण',
    absent: 'अनुपस्थित',
    incomplete: 'अपूर्ण',
    withheld: 'रोकिएको',
  },
  // Exams localized section.
  exams: {
    createTitle: 'नयाँ परीक्षा सिर्जना',
    nameLabel: 'परीक्षाको नाम',
    namePlaceholder: 'जस्तै: प्रथम त्रैमासिक परीक्षा २०८३',
    typeLabel: 'परीक्षाको प्रकार',
    customTypeLabel: 'विशेष परीक्षाको नाम',
    sessionLabel: 'शैक्षिक सत्र',
    gradingLabel: 'ग्रेडिङ प्रणाली',
    startDateLabel: 'सुरु मिति',
    endDateLabel: 'अन्त्य मिति',
    descriptionLabel: 'विवरण / निर्देशन',
    enableRankingLabel: 'प्रकाशित नतिजामा कक्षा स्थान (Rank) देखाउनुहोस्',
    createButton: 'परीक्षा बनाउनुहोस्',
    examCreated: 'परीक्षा सिर्जना भयो।',
    dateOrderError: 'अन्त्य मिति सुरु मिति वा पछि हुनुपर्छ।',
    listTitle: 'परीक्षा सूची',
    noExams: 'हालसम्म कुनै परीक्षा सिर्जना गरिएको छैन।',
    noExamsPreviewHint:
      'परीक्षा सिर्जना, अंक प्रविष्टि, नतिजा स्वीकृति र रिपोर्ट कार्ड जारी गर्न Supabase जडान गरी डेटाबेस माइग्रेसन लागू गर्नुहोस्।',
    scheduleTitle: 'विषयगत तालिका र पूर्णाङ्क विवरण',
    assignClassLabel: 'कक्षा',
    sectionLabel: 'सेक्सन (ऐच्छिक)',
    subjectLabel: 'विषय',
    examDateLabel: 'परीक्षा मिति',
    startTimeLabel: 'सुरु समय',
    endTimeLabel: 'अन्त्य समय',
    roomLabel: 'कोठा / हल',
    theoryFullLabel: 'सैद्धान्तिक पूर्णाङ्क',
    theoryPassLabel: 'सैद्धान्तिक उत्तीर्णाङ्क',
    practicalFullLabel: 'प्रयोगात्मक पूर्णाङ्क',
    practicalPassLabel: 'प्रयोगात्मक उत्तीर्णाङ्क',
    creditHoursLabel: 'क्रेडिट घण्टा',
    addScheduleButton: 'तालिका थप्नुहोस्',
    scheduleCreated: 'विषय तालिका थपियो।',
    noSchedules: 'यस परीक्षाका लागि कुनै विषय तालिका थपिएको छैन।',
    noticeTitle: 'परीक्षा सूचना',
    noticeTitleLabel: 'सूचना शीर्षक',
    noticeBodyLabel: 'सूचना विवरण / तालिका सारांश',
    publishNoticeButton: 'सूचना प्रकाशित गर्नुहोस्',
    noticePublished: 'परीक्षा सूचना प्रकाशित भयो।',
    fullPassSummary: 'पूर्णाङ्क / उत्तीर्णाङ्क',
    publishedBadge: 'प्रकाशित',
    selectExamLabel: 'सक्रिय परीक्षा',
  },
  // Marks localized section.
  marks: {
    title: 'शिक्षक अंक प्रविष्टि',
    subtitle: 'सैद्धान्तिक र प्रयोगात्मक अंक प्रविष्ट गर्नुहोस्, मस्यौदा राख्नुहोस् वा स्वीकृतिका लागि पेश गर्नुहोस्।',
    selectScheduleLabel: 'कक्षा र विषय तालिका',
    noSchedulesHint: 'अंक प्रविष्टि गर्नुअघि परीक्षा र तालिका खण्डमा कम्तीमा एक विषय थप्नुहोस्।',
    lockedNotice: 'नतिजा स्वीकृत वा प्रकाशित भइसकेकाले अंक लक गरिएको छ।',
    readOnlyNotice: 'हेर्ने मात्र अनुमति। तोकिएका शिक्षक वा प्रशासकले मात्र अंक परिमार्जन गर्न सक्छन्।',
    studentHeader: 'विद्यार्थी',
    theoryHeader: 'सैद्धान्तिक',
    practicalHeader: 'प्रयोगात्मक',
    totalHeader: 'जम्मा',
    absentHeader: 'अनुपस्थित',
    statusHeader: 'अवस्था',
    remarksHeader: 'कैफियत',
    saveDraftButton: 'मस्यौदा बचत',
    submitMarksButton: 'स्वीकृतिका लागि पेश',
    draftSaved: 'अंक मस्यौदा बचत र अभिलेख भयो।',
    submittedSuccess: 'अंक स्वीकृतिका लागि पेश भयो।',
    invalidMarksError: 'केही अंक पूर्णाङ्कभन्दा बढी वा अमान्य छन्।',
    noStudents: 'छानिएको कक्षामा भर्ना भएका विद्यार्थी फेला परेनन्।',
    keyboardHint: 'विद्यार्थीहरूबीच छिटो सार्न Tab र Enter प्रयोग गर्नुहोस्।',
  },
  // Grading localized section.
  grading: {
    title: 'संस्थागत ग्रेडिङ नियम',
    subtitle:
      'हरेक संस्थाको आवश्यकता अनुसार ग्रेडिङ प्रकार, GPA स्केल, उत्तीर्ण सीमा र तहहरू कन्फिगर गर्नुहोस्।',
    policyNoteTitle: 'लचिलो संस्थागत नीति',
    policyNoteBody:
      'कुनै एउटै ग्रेडिङ प्रणाली सबैका लागि बाध्यकारी छैन। तलका नमुनामध्ये छान्नुहोस्, सीमा समायोजन गर्नुहोस् र संस्थागत नियम बचत गर्नुहोस्।',
    templatesTitle: 'सन्दर्भ नमुनाहरू',
    applyTemplateButton: 'नमुना लोड गर्नुहोस्',
    createConfigTitle: 'ग्रेडिङ नियम कन्फिगरेसन',
    configNameLabel: 'प्रणालीको नाम',
    configNamePlaceholder: 'जस्तै: माध्यमिक NEB ४.० स्केल',
    modeLabel: 'मूल्याङ्कन प्रकार',
    gpaScaleLabel: 'GPA स्केल (जस्तै: ४.०)',
    passPercentageLabel: 'न्यूनतम उत्तीर्ण (%)',
    componentPassLabel: 'सैद्धान्तिक र प्रयोगात्मकमा छुट्टाछुट्टै उत्तीर्ण अनिवार्य',
    creditWeightedLabel: 'क्रेडिट घण्टा अनुसार भारित GPA गणना',
    rankingDefaultLabel: 'पूर्वनिर्धारित रूपमा स्थान (Rank) देखाउने',
    isDefaultLabel: 'संस्थाको मुख्य ग्रेडिङ प्रणाली बनाउनुहोस्',
    saveConfigButton: 'ग्रेडिङ नियम बचत',
    configSaved: 'ग्रेडिङ नियम बचत भयो।',
    savedConfigsTitle: 'बचत गरिएका संस्थागत प्रणालीहरू',
    noConfigs: 'हालसम्म कुनै कस्टम ग्रेडिङ प्रणाली बचत गरिएको छैन।',
    boundariesTitle: 'ग्रेड सीमाहरू',
    addBoundaryButton: 'तह थप्नुहोस्',
    removeBoundaryLabel: 'तह हटाउनुहोस्',
    gradeLabelCol: 'ग्रेड',
    minPctCol: 'न्यूनतम %',
    maxPctCol: 'अधिकतम %',
    gpaCol: 'GP',
    passingCol: 'उत्तीर्ण',
    calculatorTitle: 'प्रत्यक्ष ग्रेड क्याल्कुलेटर',
    calculatorSubtitle: 'छानिएको ग्रेडिङ नियमले सैद्धान्तिक र प्रयोगात्मक अंक कसरी मूल्याङ्कन गर्छ जाँच्नुहोस्।',
    calcTheoryObtLabel: 'सैद्धान्तिक प्राप्ताङ्क',
    calcTheoryFullLabel: 'सैद्धान्तिक पूर्णाङ्क',
    calcPracticalObtLabel: 'प्रयोगात्मक प्राप्ताङ्क',
    calcPracticalFullLabel: 'प्रयोगात्मक पूर्णाङ्क',
    calcResultLabel: 'मूल्याङ्कन नतिजा',
    calcPassText: 'उत्तीर्ण',
    calcFailText: 'अनुत्तीर्ण',
    defaultBadge: 'मुख्य',
  },
  // Results localized section.
  results: {
    title: 'नतिजा प्रशोधन र प्रकाशन',
    subtitle: 'लेनदेन-सुरक्षित नतिजा गणना, स्वीकृति, एकपटक मात्र प्रकाशन र अडिट अभिलेख हेर्नुहोस्।',
    processButton: 'नतिजा प्रशोधन',
    approveButton: 'नतिजा स्वीकृत',
    publishButton: 'नतिजा प्रकाशित',
    processedMessage: 'नतिजा सफलतापूर्वक प्रशोधन भयो।',
    approvedMessage: 'नतिजा स्वीकृत भई अंक लक गरिए।',
    publishedMessage: 'नतिजा प्रकाशित भयो। विद्यार्थी र अभिभावकले अब रिपोर्ट कार्ड हेर्न सक्नेछन्।',
    alreadyPublishedNotice: 'नतिजा प्रकाशित भइसकेको छ र दोहोरो प्रकाशन तथा अनधिकृत संशोधनबाट सुरक्षित छ।',
    noResults: 'हालसम्म कुनै प्रशोधित नतिजा छैन। अंक बचत गरी नतिजा प्रशोधन थिच्नुहोस्।',
    rankHeader: 'स्थान',
    studentHeader: 'विद्यार्थी',
    obtainedHeader: 'प्राप्ताङ्क / पूर्णाङ्क',
    percentageHeader: 'प्रतिशत',
    gradeHeader: 'ग्रेड',
    gpaHeader: 'GPA',
    statusHeader: 'अवस्था',
    publishedLabel: 'प्रकाशित',
    draftLabel: 'अप्रकाशित',
    teacherRemarksLabel: 'शिक्षकको कैफियत',
    principalRemarksLabel: 'प्रधानाध्यापकको कैफियत',
    saveRemarksButton: 'कैफियत बचत',
    remarksSaved: 'कैफियत अद्यावधिक भयो।',
    auditTitle: 'अडिट अभिलेख',
    noAuditLogs: 'यस परीक्षाको लागि हालसम्म कुनै अडिट अभिलेख छैन।',
    auditActionHeader: 'कार्य',
    auditEntityHeader: 'विषयवस्तु',
    auditTimeHeader: 'समय',
    filterClassLabel: 'कक्षा अनुसार छान्नुहोस्',
    filterStatusLabel: 'अवस्था अनुसार छान्नुहोस्',
    workflowLabel: 'नतिजा प्रक्रिया',
  },
  // Report cards localized section.
  reportCards: {
    title: 'आधिकारिक रिपोर्ट कार्ड',
    subtitle: 'अंग्रेजी र नेपाली युनिकोड स्पष्टता सहित A4 PDF रिपोर्ट कार्ड हेर्नुहोस् र डाउनलोड गर्नुहोस्।',
    selectStudentLabel: 'विद्यार्थी नतिजा छान्नुहोस्',
    noPublishedResults: 'यस परीक्षाका लागि हालसम्म कुनै प्रकाशित रिपोर्ट कार्ड उपलब्ध छैन।',
    officialHeading: 'आधिकारिक शैक्षिक रिपोर्ट कार्ड',
    studentInfoHeading: 'विद्यार्थी विवरण',
    examInfoHeading: 'परीक्षा विवरण',
    subjectCol: 'विषय',
    fullMarksCol: 'पूर्णाङ्क',
    passMarksCol: 'उत्तीर्णाङ्क',
    theoryCol: 'सैद्धान्तिक',
    practicalCol: 'प्रयोगात्मक',
    obtainedCol: 'जम्मा',
    gradeCol: 'ग्रेड',
    gradePointCol: 'GP',
    statusCol: 'अवस्था',
    summaryTotal: 'कुल प्राप्ताङ्क',
    summaryPercentage: 'प्रतिशत',
    summaryGpa: 'GPA',
    summaryGrade: 'अन्तिम ग्रेड',
    summaryRank: 'कक्षा स्थान',
    summaryAttendance: 'हाजिरी',
    summaryPublishedDate: 'प्रकाशन मिति',
    teacherRemarksTitle: 'कक्षा शिक्षकको कैफियत',
    principalRemarksTitle: 'प्रधानाध्यापकको कैफियत',
    classTeacherSign: 'कक्षा शिक्षक',
    principalSign: 'प्रधानाध्यापक',
    examControllerSign: 'परीक्षा नियन्त्रक',
    printPdfHint: 'स्पष्ट A4 PDF डाउनलोड गर्न प्रिन्ट संवादमा "Save as PDF" छान्नुहोस्।',
    notAvailable: 'उपलब्ध छैन',
  },
  // Performance localized section.
  performance: {
    title: 'शैक्षिक प्रदर्शन सारांश',
    subtitle: 'उत्तीर्ण/अनुत्तीर्ण विवरण, अंक दायरा, औसत GPA र ग्रेड वितरण।',
    totalStudents: 'कुल विद्यार्थी',
    passCount: 'उत्तीर्ण',
    failCount: 'अनुत्तीर्ण / अनुपस्थित',
    passRate: 'उत्तीर्ण दर',
    averagePct: 'औसत %',
    highestPct: 'उच्चतम %',
    lowestPct: 'न्यूनतम %',
    averageGpa: 'औसत GPA',
    gradeDistributionTitle: 'ग्रेड वितरण',
    noPerformanceData: 'प्रदर्शन विश्लेषण हेर्न कुनै परीक्षाको नतिजा प्रशोधन गर्नुहोस्।',
    studentsUnit: 'विद्यार्थी',
  },
};

/**
 * Helper to get exams translations.
 */
export function getExamsTranslations(language: Language): ExamsDictionary {
  return language === 'ne' ? examsNe : examsEn;
}
