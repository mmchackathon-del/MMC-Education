// Module imports and dependencies.
import type { Language } from '../types';

/**
 * Structured localization dictionary for the Learning Management System (LMS).
 */
export interface LmsDictionary {
  // Page localized section.
  page: {
    title: string;
    subtitle: string;
    backToCatalogue: string;
    noInstitutionTitle: string;
    noInstitutionBody: string;
    openInstitutions: string;
    tabsLabel: string;
    tabs: {
      lessons: string;
      assignments: string;
      discussions: string;
      manage: string;
    };
  };
  // Common localized section.
  common: {
    loading: string;
    saving: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    refresh: string;
    download: string;
    openLink: string;
    requiredField: string;
    savedSuccess: string;
    errorGeneric: string;
    noRecords: string;
    all: string;
    optional: string;
    unassigned: string;
    searchPlaceholder: string;
  };
  // Course statuses localized section.
  courseStatuses: {
    draft: string;
    published: string;
    archived: string;
  };
  // Content types localized section.
  contentTypes: {
    video: string;
    text: string;
    pdf: string;
    image: string;
    presentation: string;
    resource: string;
    embed: string;
  };
  // Resource types localized section.
  resourceTypes: {
    pdf: string;
    image: string;
    presentation: string;
    document: string;
    external_link: string;
    video_embed: string;
  };
  // Submission statuses localized section.
  submissionStatuses: {
    draft: string;
    submitted: string;
    late: string;
    returned: string;
    graded: string;
  };
  // Catalogue localized section.
  catalogue: {
    title: string;
    subtitle: string;
    createCourseTitle: string;
    courseTitleLabel: string;
    courseTitlePlaceholder: string;
    courseCodeLabel: string;
    courseCodePlaceholder: string;
    descriptionLabel: string;
    classLabel: string;
    sectionLabel: string;
    subjectLabel: string;
    instructorLabel: string;
    availableFromLabel: string;
    availableUntilLabel: string;
    discussionsToggleLabel: string;
    createButton: string;
    publishButton: string;
    unpublishButton: string;
    openCourseButton: string;
    continueLearning: string;
    noCourses: string;
    noCoursesPreviewHint: string;
    codeInvalid: string;
    dateOrderInvalid: string;
    courseCreated: string;
    statusUpdated: string;
    filterStatusLabel: string;
    searchLabel: string;
    progressLabel: string;
    lessonsCountLabel: string;
    assignmentsCountLabel: string;
    availabilityLabel: string;
    alwaysOpen: string;
  };
  // Lessons localized section.
  lessons: {
    curriculumTitle: string;
    addModuleTitle: string;
    moduleTitleLabel: string;
    addModuleButton: string;
    addChapterTitle: string;
    selectModuleLabel: string;
    chapterTitleLabel: string;
    addChapterButton: string;
    addLessonTitle: string;
    selectChapterLabel: string;
    lessonTitleLabel: string;
    contentTypeLabel: string;
    bodyTextLabel: string;
    videoUrlLabel: string;
    videoUrlHelper: string;
    transcriptLabel: string;
    durationLabel: string;
    publishLessonLabel: string;
    addLessonButton: string;
    selectLessonPrompt: string;
    noCurriculum: string;
    markComplete: string;
    completedLabel: string;
    previousLesson: string;
    nextLesson: string;
    minutesUnit: string;
    invalidVideoUrl: string;
    transcriptHeading: string;
    resourcesHeading: string;
    uploadResourceTitle: string;
    resourceTitleLabel: string;
    resourceTypeLabel: string;
    resourceFileLabel: string;
    resourceExternalUrlLabel: string;
    resourceAltLabel: string;
    allowDownloadLabel: string;
    uploadButton: string;
    noResources: string;
    resourceUploaded: string;
    downloadUnavailable: string;
    fileLimitHint: string;
    invalidFileEmpty: string;
    invalidFileSize: string;
    invalidFileBlocked: string;
    invalidFileType: string;
    invalidExternalUrl: string;
    moduleCreated: string;
    chapterCreated: string;
    lessonCreated: string;
  };
  // Assignments localized section.
  assignments: {
    title: string;
    subtitle: string;
    createTitle: string;
    assignmentTitleLabel: string;
    descriptionLabel: string;
    dueDateLabel: string;
    maxMarksLabel: string;
    allowResubmissionLabel: string;
    referenceFileLabel: string;
    createButton: string;
    noAssignments: string;
    dueLabel: string;
    noDeadline: string;
    marksLabel: string;
    resubmissionAllowed: string;
    submitHeading: string;
    answerTextLabel: string;
    uploadWorkLabel: string;
    submitButton: string;
    resubmitButton: string;
    submissionSaved: string;
    submissionFileLimitHint: string;
    yourSubmissionTitle: string;
    attemptLabel: string;
    scoreLabel: string;
    feedbackHeading: string;
    teacherReviewHeading: string;
    noSubmissions: string;
    gradeScoreLabel: string;
    gradeFeedbackLabel: string;
    saveGradeButton: string;
    returnWorkButton: string;
    gradeSaved: string;
    scoreOutOfRange: string;
    scoreInvalid: string;
    referenceAttachment: string;
    studentAttachment: string;
    submittedAtLabel: string;
    lateBadge: string;
    assignmentCreated: string;
  };
  // Discussions localized section.
  discussions: {
    title: string;
    subtitle: string;
    disabledTitle: string;
    disabledBody: string;
    newTopicTitle: string;
    topicTitleLabel: string;
    messageLabel: string;
    postButton: string;
    replyPlaceholder: string;
    replyButton: string;
    noPosts: string;
    postCreated: string;
    pinnedLabel: string;
  };
  // Storage notice localized section.
  storageNotice: {
    title: string;
    body: string;
  };
}

/**
 * Localized copy dictionary for lms en.
 */
export const lmsEn: LmsDictionary = {
  // Page localized section.
  page: {
    title: 'Learning Management System',
    subtitle:
      'Organize courses, modules, chapters, multimedia lessons, private learning materials, assignments, grading, progress, and discussions.',
    backToCatalogue: 'All Courses',
    noInstitutionTitle: 'No active institution selected',
    noInstitutionBody: 'Select or register an institution before opening courses and assignments.',
    openInstitutions: 'Open Institutions',
    tabsLabel: 'Course workspace sections',
    tabs: {
      lessons: 'Curriculum & Lessons',
      assignments: 'Assignments',
      discussions: 'Discussions',
      manage: 'Course Settings',
    },
  },
  // Common localized section.
  common: {
    loading: 'Loading learning content...',
    saving: 'Saving...',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    refresh: 'Refresh',
    download: 'Download',
    openLink: 'Open resource',
    requiredField: 'This field is required.',
    savedSuccess: 'Changes saved.',
    errorGeneric: 'Unable to complete the request. Check permissions and try again.',
    noRecords: 'No records available.',
    all: 'All',
    optional: 'Optional',
    unassigned: 'Unassigned',
    searchPlaceholder: 'Title or course code...',
  },
  // Course statuses localized section.
  courseStatuses: {
    draft: 'Draft',
    published: 'Published',
    archived: 'Archived',
  },
  // Content types localized section.
  contentTypes: {
    video: 'Video Lesson',
    text: 'Text Lesson',
    pdf: 'PDF Document',
    image: 'Image / Diagram',
    presentation: 'Presentation',
    resource: 'Downloadable Material',
    embed: 'Embedded Video',
  },
  // Resource types localized section.
  resourceTypes: {
    pdf: 'PDF Document',
    image: 'Image',
    presentation: 'Presentation (PPT/PPTX)',
    document: 'Document (DOC/TXT/CSV)',
    external_link: 'External Resource Link',
    video_embed: 'Embedded Video Link',
  },
  // Submission statuses localized section.
  submissionStatuses: {
    draft: 'Draft',
    submitted: 'Submitted',
    late: 'Late',
    returned: 'Returned for Revision',
    graded: 'Graded',
  },
  // Catalogue localized section.
  catalogue: {
    title: 'Course Catalogue',
    subtitle: 'Browse assigned classes, resume previous lessons, or publish new courses.',
    createCourseTitle: 'Create New Course',
    courseTitleLabel: 'Course Title',
    courseTitlePlaceholder: 'e.g., Grade 10 Compulsory Mathematics',
    courseCodeLabel: 'Course Code',
    courseCodePlaceholder: 'e.g., MATH-10',
    descriptionLabel: 'Course Description',
    classLabel: 'Assigned Class',
    sectionLabel: 'Section (optional)',
    subjectLabel: 'Subject (optional)',
    instructorLabel: 'Instructor',
    availableFromLabel: 'Available From',
    availableUntilLabel: 'Available Until',
    discussionsToggleLabel: 'Enable course-level discussions',
    createButton: 'Create Course',
    publishButton: 'Publish',
    unpublishButton: 'Unpublish',
    openCourseButton: 'Open Course',
    continueLearning: 'Continue Learning',
    noCourses: 'No courses have been created or assigned yet.',
    noCoursesPreviewHint:
      'Connect Supabase and apply the database SQL migrations to create courses, upload private materials, and track student progress.',
    codeInvalid: 'Use 2–24 letters, numbers, hyphens, or underscores.',
    dateOrderInvalid: 'End date must be on or after start date.',
    courseCreated: 'Course created as draft.',
    statusUpdated: 'Course publication status updated.',
    filterStatusLabel: 'Status',
    searchLabel: 'Search Courses',
    progressLabel: 'Progress',
    lessonsCountLabel: 'lessons',
    assignmentsCountLabel: 'assignments',
    availabilityLabel: 'Availability',
    alwaysOpen: 'Open anytime',
  },
  // Lessons localized section.
  lessons: {
    curriculumTitle: 'Course Curriculum',
    addModuleTitle: 'Add Module',
    moduleTitleLabel: 'Module Title',
    addModuleButton: 'Add Module',
    addChapterTitle: 'Add Chapter',
    selectModuleLabel: 'Module',
    chapterTitleLabel: 'Chapter Title',
    addChapterButton: 'Add Chapter',
    addLessonTitle: 'Add Lesson',
    selectChapterLabel: 'Chapter',
    lessonTitleLabel: 'Lesson Title',
    contentTypeLabel: 'Content Format',
    bodyTextLabel: 'Lesson Content / Notes',
    videoUrlLabel: 'Trusted Video URL (YouTube / Vimeo HTTPS)',
    videoUrlHelper: 'Only HTTPS YouTube or Vimeo links are embedded.',
    transcriptLabel: 'Captions / Transcript (optional)',
    durationLabel: 'Duration (minutes)',
    publishLessonLabel: 'Visible to enrolled students',
    addLessonButton: 'Save Lesson',
    selectLessonPrompt: 'Select a lesson from the curriculum to start reading or watching.',
    noCurriculum: 'No modules, chapters, or lessons added to this course yet.',
    markComplete: 'Mark Complete',
    completedLabel: 'Completed',
    previousLesson: 'Previous Lesson',
    nextLesson: 'Next Lesson',
    minutesUnit: 'min',
    invalidVideoUrl: 'Enter a valid HTTPS YouTube or Vimeo video URL.',
    transcriptHeading: 'Transcript & Captions',
    resourcesHeading: 'Learning Materials & Links',
    uploadResourceTitle: 'Attach Material or Resource',
    resourceTitleLabel: 'Resource Title',
    resourceTypeLabel: 'Resource Type',
    resourceFileLabel: 'Select File',
    resourceExternalUrlLabel: 'External HTTPS URL',
    resourceAltLabel: 'Image Alt Text / Accessibility Description',
    allowDownloadLabel: 'Allow students to download this file',
    uploadButton: 'Attach Resource',
    noResources: 'No downloadable materials attached to this lesson yet.',
    resourceUploaded: 'Resource added to lesson.',
    downloadUnavailable: 'Unable to generate secure download link.',
    fileLimitHint: 'Max 25 MB. Allowed: PDF, PNG, JPG, WEBP, GIF, PPT/PPTX, DOC/DOCX, XLSX, TXT, CSV.',
    invalidFileEmpty: 'Selected file is empty.',
    invalidFileSize: 'File exceeds the allowed size limit.',
    invalidFileBlocked: 'This file type is blocked for security.',
    invalidFileType: 'Unsupported file format.',
    invalidExternalUrl: 'Enter a valid http:// or https:// URL.',
    moduleCreated: 'Module added.',
    chapterCreated: 'Chapter added.',
    lessonCreated: 'Lesson saved.',
  },
  // Assignments localized section.
  assignments: {
    title: 'Assignments & Grading',
    subtitle: 'Create tasks with deadlines and reference files, submit work securely, and record grades with feedback.',
    createTitle: 'Create Assignment',
    assignmentTitleLabel: 'Assignment Title',
    descriptionLabel: 'Instructions & Rubric',
    dueDateLabel: 'Deadline (optional)',
    maxMarksLabel: 'Maximum Marks',
    allowResubmissionLabel: 'Allow students to resubmit after submission',
    referenceFileLabel: 'Reference Material (optional)',
    createButton: 'Publish Assignment',
    noAssignments: 'No assignments posted for this course yet.',
    dueLabel: 'Due',
    noDeadline: 'No deadline',
    marksLabel: 'Max marks',
    resubmissionAllowed: 'Resubmission enabled',
    submitHeading: 'Submit Your Work',
    answerTextLabel: 'Written Response',
    uploadWorkLabel: 'Upload File (optional)',
    submitButton: 'Submit Assignment',
    resubmitButton: 'Update Submission',
    submissionSaved: 'Submission recorded securely.',
    submissionFileLimitHint: 'Max 10 MB. Allowed: PDF, PNG, JPG, WEBP, DOC/DOCX, PPTX, TXT.',
    yourSubmissionTitle: 'Your Submission',
    attemptLabel: 'Attempt',
    scoreLabel: 'Score',
    feedbackHeading: 'Teacher Feedback',
    teacherReviewHeading: 'Student Submissions',
    noSubmissions: 'No student submissions yet.',
    gradeScoreLabel: 'Marks',
    gradeFeedbackLabel: 'Feedback',
    saveGradeButton: 'Save Grade',
    returnWorkButton: 'Return for Revision',
    gradeSaved: 'Grade and feedback saved.',
    scoreOutOfRange: 'Score must be between 0 and max marks.',
    scoreInvalid: 'Enter a valid numeric score.',
    referenceAttachment: 'Reference file',
    studentAttachment: 'Submitted file',
    submittedAtLabel: 'Submitted',
    lateBadge: 'Late',
    assignmentCreated: 'Assignment created.',
  },
  // Discussions localized section.
  discussions: {
    title: 'Course Discussions',
    subtitle: 'Ask questions and collaborate with classmates and instructors.',
    disabledTitle: 'Discussions disabled',
    disabledBody: 'An instructor or administrator has disabled discussions for this course.',
    newTopicTitle: 'Start a Discussion',
    topicTitleLabel: 'Topic Title (optional)',
    messageLabel: 'Message',
    postButton: 'Post Message',
    replyPlaceholder: 'Write a reply...',
    replyButton: 'Reply',
    noPosts: 'No discussion messages yet. Start the first conversation.',
    postCreated: 'Message posted.',
    pinnedLabel: 'Pinned',
  },
  // Storage notice localized section.
  storageNotice: {
    title: 'Private Storage Protection',
    body: 'Uploaded materials and student submissions are stored in private Supabase Storage buckets (25 MB materials / 10 MB submissions) with short-lived signed downloads.',
  },
};

/**
 * Localized copy dictionary for lms ne.
 */
export const lmsNe: LmsDictionary = {
  // Page localized section.
  page: {
    title: 'सिकाइ व्यवस्थापन प्रणाली (LMS)',
    subtitle:
      'पाठ्यक्रम, मोड्युल, अध्याय, पाठ, निजी अध्ययन सामग्री, गृहकार्य, मूल्याङ्कन, प्रगति र छलफल व्यवस्थित गर्नुहोस्।',
    backToCatalogue: 'सबै पाठ्यक्रमहरू',
    noInstitutionTitle: 'कुनै सक्रिय संस्था छानिएको छैन',
    noInstitutionBody: 'पाठ्यक्रम र गृहकार्य खोल्नुअघि संस्था छान्नुहोस् वा दर्ता गर्नुहोस्।',
    openInstitutions: 'संस्थाहरू खोल्नुहोस्',
    tabsLabel: 'पाठ्यक्रम कार्यस्थल खण्डहरू',
    tabs: {
      lessons: 'पाठ्यक्रम र पाठहरू',
      assignments: 'गृहकार्य',
      discussions: 'छलफल',
      manage: 'पाठ्यक्रम सेटिङ',
    },
  },
  // Common localized section.
  common: {
    loading: 'सिकाइ सामग्री लोड हुँदैछ...',
    saving: 'बचत हुँदैछ...',
    save: 'बचत गर्नुहोस्',
    cancel: 'रद्द गर्नुहोस्',
    delete: 'हटाउनुहोस्',
    edit: 'सम्पादन',
    refresh: 'ताजा गर्नुहोस्',
    download: 'डाउनलोड',
    openLink: 'स्रोत खोल्नुहोस्',
    requiredField: 'यो विवरण अनिवार्य छ।',
    savedSuccess: 'परिवर्तन बचत भयो।',
    errorGeneric: 'अनुरोध पूरा गर्न सकिएन। अनुमति जाँच गरी पुनः प्रयास गर्नुहोस्।',
    noRecords: 'कुनै विवरण उपलब्ध छैन।',
    all: 'सबै',
    optional: 'ऐच्छिक',
    unassigned: 'तोकिएको छैन',
    searchPlaceholder: 'शीर्षक वा कोड...',
  },
  // Course statuses localized section.
  courseStatuses: {
    draft: 'मस्यौदा',
    published: 'प्रकाशित',
    archived: 'संग्रहित',
  },
  // Content types localized section.
  contentTypes: {
    video: 'भिडियो पाठ',
    text: 'लिखित पाठ',
    pdf: 'PDF कागजात',
    image: 'चित्र / आरेख',
    presentation: 'प्रस्तुतीकरण',
    resource: 'डाउनलोड सामग्री',
    embed: 'इम्बेड गरिएको भिडियो',
  },
  // Resource types localized section.
  resourceTypes: {
    pdf: 'PDF कागजात',
    image: 'चित्र',
    presentation: 'प्रस्तुतीकरण (PPT/PPTX)',
    document: 'कागजात (DOC/TXT/CSV)',
    external_link: 'बाह्य स्रोत लिङ्क',
    video_embed: 'इम्बेड भिडियो लिङ्क',
  },
  // Submission statuses localized section.
  submissionStatuses: {
    draft: 'मस्यौदा',
    submitted: 'पेश भएको',
    late: 'ढिलो पेश',
    returned: 'संशोधनका लागि फिर्ता',
    graded: 'मूल्याङ्कन सम्पन्न',
  },
  // Catalogue localized section.
  catalogue: {
    title: 'पाठ्यक्रम सूची',
    subtitle: 'तोकिएका पाठ्यक्रमहरू हेर्नुहोस्, अघिल्लो पाठबाट निरन्तरता दिनुहोस् वा नयाँ पाठ्यक्रम बनाउनुहोस्।',
    createCourseTitle: 'नयाँ पाठ्यक्रम सिर्जना',
    courseTitleLabel: 'पाठ्यक्रमको नाम',
    courseTitlePlaceholder: 'जस्तै: कक्षा १० अनिवार्य गणित',
    courseCodeLabel: 'पाठ्यक्रम कोड',
    courseCodePlaceholder: 'जस्तै: MATH-10',
    descriptionLabel: 'पाठ्यक्रम विवरण',
    classLabel: 'तोकिएको कक्षा',
    sectionLabel: 'सेक्सन (ऐच्छिक)',
    subjectLabel: 'विषय (ऐच्छिक)',
    instructorLabel: 'शिक्षक / प्रशिक्षक',
    availableFromLabel: 'उपलब्ध सुरु मिति',
    availableUntilLabel: 'उपलब्ध अन्त्य मिति',
    discussionsToggleLabel: 'पाठ्यक्रम छलफल सक्रिय गर्नुहोस्',
    createButton: 'पाठ्यक्रम बनाउनुहोस्',
    publishButton: 'प्रकाशित गर्नुहोस्',
    unpublishButton: 'अप्रकाशित गर्नुहोस्',
    openCourseButton: 'पाठ्यक्रम खोल्नुहोस्',
    continueLearning: 'सिकाइ जारी राख्नुहोस्',
    noCourses: 'हालसम्म कुनै पाठ्यक्रम बनाइएको वा तोकिएको छैन।',
    noCoursesPreviewHint:
      'पाठ्यक्रम सिर्जना, निजी सामग्री अपलोड र प्रगति ट्र्याक गर्न Supabase जडान गरी डेटाबेस माइग्रेसन लागू गर्नुहोस्।',
    codeInvalid: '२–२४ अक्षर, अंक, ड्यास वा अन्डरस्कोर प्रयोग गर्नुहोस्।',
    dateOrderInvalid: 'अन्त्य मिति सुरु मिति वा पछि हुनुपर्छ।',
    courseCreated: 'पाठ्यक्रम मस्यौदाको रूपमा बचत भयो।',
    statusUpdated: 'पाठ्यक्रमको अवस्था अद्यावधिक भयो।',
    filterStatusLabel: 'अवस्था',
    searchLabel: 'पाठ्यक्रम खोज्नुहोस्',
    progressLabel: 'प्रगति',
    lessonsCountLabel: 'पाठ',
    assignmentsCountLabel: 'गृहकार्य',
    availabilityLabel: 'उपलब्धता',
    alwaysOpen: 'सधैं खुला',
  },
  // Lessons localized section.
  lessons: {
    curriculumTitle: 'पाठ्यक्रम संरचना',
    addModuleTitle: 'मोड्युल थप्नुहोस्',
    moduleTitleLabel: 'मोड्युलको नाम',
    addModuleButton: 'मोड्युल थप्नुहोस्',
    addChapterTitle: 'अध्याय थप्नुहोस्',
    selectModuleLabel: 'मोड्युल',
    chapterTitleLabel: 'अध्यायको नाम',
    addChapterButton: 'अध्याय थप्नुहोस्',
    addLessonTitle: 'पाठ थप्नुहोस्',
    selectChapterLabel: 'अध्याय',
    lessonTitleLabel: 'पाठको शीर्षक',
    contentTypeLabel: 'सामग्री प्रकार',
    bodyTextLabel: 'पाठ विवरण / नोट्स',
    videoUrlLabel: 'विश्वसनीय भिडियो URL (YouTube / Vimeo HTTPS)',
    videoUrlHelper: 'HTTPS YouTube वा Vimeo लिङ्क मात्र इम्बेड हुन्छ।',
    transcriptLabel: 'उपशीर्षक / ट्रान्सक्रिप्ट (ऐच्छिक)',
    durationLabel: 'अवधि (मिनेट)',
    publishLessonLabel: 'भर्ना विद्यार्थीहरूलाई देखाउने',
    addLessonButton: 'पाठ बचत गर्नुहोस्',
    selectLessonPrompt: 'पढ्न वा हेर्न बायाँतर्फबाट कुनै पाठ छान्नुहोस्।',
    noCurriculum: 'यस पाठ्यक्रममा मोड्युल, अध्याय वा पाठ थपिएको छैन।',
    markComplete: 'पूरा भयो भनी चिन्ह लगाउनुहोस्',
    completedLabel: 'सम्पन्न',
    previousLesson: 'अघिल्लो पाठ',
    nextLesson: 'अर्को पाठ',
    minutesUnit: 'मिनेट',
    invalidVideoUrl: 'मान्य HTTPS YouTube वा Vimeo लिङ्क राख्नुहोस्।',
    transcriptHeading: 'ट्रान्सक्रिप्ट र उपशीर्षक',
    resourcesHeading: 'अध्ययन सामग्री र लिङ्कहरू',
    uploadResourceTitle: 'सामग्री वा स्रोत जोड्नुहोस्',
    resourceTitleLabel: 'स्रोतको शीर्षक',
    resourceTypeLabel: 'स्रोत प्रकार',
    resourceFileLabel: 'फाइल छान्नुहोस्',
    resourceExternalUrlLabel: 'बाह्य HTTPS लिङ्क',
    resourceAltLabel: 'चित्र विवरण (Alt Text)',
    allowDownloadLabel: 'विद्यार्थीहरूलाई डाउनलोड अनुमति दिनुहोस्',
    uploadButton: 'स्रोत जोड्नुहोस्',
    noResources: 'यस पाठमा हालसम्म कुनै सामग्री जोडिएको छैन।',
    resourceUploaded: 'स्रोत पाठमा जोडियो।',
    downloadUnavailable: 'सुरक्षित डाउनलोड लिङ्क तयार गर्न सकिएन।',
    fileLimitHint: 'अधिकतम २५ MB। अनुमत: PDF, PNG, JPG, WEBP, GIF, PPT/PPTX, DOC/DOCX, XLSX, TXT, CSV।',
    invalidFileEmpty: 'छानिएको फाइल खाली छ।',
    invalidFileSize: 'फाइलको आकार अनुमति भन्दा ठूलो छ।',
    invalidFileBlocked: 'सुरक्षा कारणले यो फाइल प्रकार निषेधित छ।',
    invalidFileType: 'असमर्थित फाइल ढाँचा।',
    invalidExternalUrl: 'मान्य http:// वा https:// लिङ्क राख्नुहोस्।',
    moduleCreated: 'मोड्युल थपियो।',
    chapterCreated: 'अध्याय थपियो।',
    lessonCreated: 'पाठ बचत भयो।',
  },
  // Assignments localized section.
  assignments: {
    title: 'गृहकार्य र मूल्याङ्कन',
    subtitle: 'अन्तिम मिति सहित गृहकार्य बनाउनुहोस्, सुरक्षित फाइल पेश गर्नुहोस् र अंक तथा प्रतिक्रिया दिनुहोस्।',
    createTitle: 'नयाँ गृहकार्य थप्नुहोस्',
    assignmentTitleLabel: 'गृहकार्यको शीर्षक',
    descriptionLabel: 'निर्देशन र मापदण्ड',
    dueDateLabel: 'अन्तिम मिति (ऐच्छिक)',
    maxMarksLabel: 'पूर्णाङ्क',
    allowResubmissionLabel: 'पुनः पेश गर्ने अनुमति दिनुहोस्',
    referenceFileLabel: 'सन्दर्भ सामग्री (ऐच्छिक)',
    createButton: 'गृहकार्य प्रकाशित गर्नुहोस्',
    noAssignments: 'यस पाठ्यक्रममा कुनै गृहकार्य राखिएको छैन।',
    dueLabel: 'अन्तिम मिति',
    noDeadline: 'समय सीमा छैन',
    marksLabel: 'पूर्णाङ्क',
    resubmissionAllowed: 'पुनः पेश खुला',
    submitHeading: 'आफ्नो उत्तर पेश गर्नुहोस्',
    answerTextLabel: 'लिखित उत्तर',
    uploadWorkLabel: 'फाइल अपलोड (ऐच्छिक)',
    submitButton: 'गृहकार्य पेश गर्नुहोस्',
    resubmitButton: 'पेश अद्यावधिक गर्नुहोस्',
    submissionSaved: 'गृहकार्य सुरक्षित रूपमा पेश भयो।',
    submissionFileLimitHint: 'अधिकतम १० MB। अनुमत: PDF, PNG, JPG, WEBP, DOC/DOCX, PPTX, TXT।',
    yourSubmissionTitle: 'तपाईंको पेश विवरण',
    attemptLabel: 'प्रयास',
    scoreLabel: 'प्राप्ताङ्क',
    feedbackHeading: 'शिक्षकको प्रतिक्रिया',
    teacherReviewHeading: 'विद्यार्थीहरूले पेश गरेका कार्यहरू',
    noSubmissions: 'हालसम्म कुनै गृहकार्य पेश भएको छैन।',
    gradeScoreLabel: 'अंक',
    gradeFeedbackLabel: 'प्रतिक्रिया',
    saveGradeButton: 'अंक बचत गर्नुहोस्',
    returnWorkButton: 'संशोधनका लागि फिर्ता',
    gradeSaved: 'अंक र प्रतिक्रिया बचत भयो।',
    scoreOutOfRange: 'अंक ० देखि पूर्णाङ्क भित्र हुनुपर्छ।',
    scoreInvalid: 'मान्य संख्यात्मक अंक राख्नुहोस्।',
    referenceAttachment: 'सन्दर्भ फाइल',
    studentAttachment: 'पेश गरिएको फाइल',
    submittedAtLabel: 'पेश समय',
    lateBadge: 'ढिलो',
    assignmentCreated: 'गृहकार्य सिर्जना भयो।',
  },
  // Discussions localized section.
  discussions: {
    title: 'पाठ्यक्रम छलफल',
    subtitle: 'प्रश्न सोध्नुहोस् र सहपाठी तथा शिक्षकहरूसँग संवाद गर्नुहोस्।',
    disabledTitle: 'छलफल बन्द छ',
    disabledBody: 'शिक्षक वा प्रशासकले यस पाठ्यक्रमका लागि छलफल बन्द गर्नुभएको छ।',
    newTopicTitle: 'नयाँ छलफल सुरु गर्नुहोस्',
    topicTitleLabel: 'विषय शीर्षक (ऐच्छिक)',
    messageLabel: 'सन्देश',
    postButton: 'पोस्ट गर्नुहोस्',
    replyPlaceholder: 'जवाफ लेख्नुहोस्...',
    replyButton: 'जवाफ',
    noPosts: 'हालसम्म कुनै छलफल सन्देश छैन।',
    postCreated: 'सन्देश पोस्ट भयो।',
    pinnedLabel: 'पिन गरिएको',
  },
  // Storage notice localized section.
  storageNotice: {
    title: 'निजी भण्डारण सुरक्षा',
    body: 'अपलोड गरिएका सामग्री र विद्यार्थीका कार्यहरू निजी Supabase Storage मा (२५ MB सामग्री / १० MB पेश) अल्पकालीन सुरक्षित डाउनलोड लिङ्कसहित राखिन्छन्।',
  },
};

/**
 * Helper to get lms translations.
 */
export function getLmsTranslations(language: Language): LmsDictionary {
  return language === 'ne' ? lmsNe : lmsEn;
}
