// Module imports and dependencies.
import type { Language } from '../types';

/**
 * Structured translation dictionary covering authentication, profile, and RBAC strings.
 */
export interface AuthTranslations {
  // Nav localized section.
  nav: {
    signIn: string;
    register: string;
    signOut: string;
  };
  // Auth localized section.
  auth: {
    unconfiguredTitle: string;
    unconfiguredBody: string;
    setupStepsHint: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    showPassword: string;
    hidePassword: string;
    loginTitle: string;
    loginSubtitle: string;
    loginButton: string;
    loggingIn: string;
    orDivider: string;
    googleContinue: string;
    googleConnecting: string;
    callbackTitle: string;
    callbackSubtitle: string;
    callbackProcessing: string;
    callbackErrorTitle: string;
    retryLogin: string;
    noAccountPrompt: string;
    forgotPasswordLink: string;
    registerTitle: string;
    registerSubtitle: string;
    registerRoleNotice: string;
    registerButton: string;
    registering: string;
    hasAccountPrompt: string;
    registerSuccessTitle: string;
    registerSuccessBody: string;
    forgotTitle: string;
    forgotSubtitle: string;
    forgotButton: string;
    sending: string;
    forgotSuccessTitle: string;
    forgotSuccessBody: string;
    resetTitle: string;
    resetSubtitle: string;
    resetButton: string;
    resetting: string;
    resetSuccessTitle: string;
    resetSuccessBody: string;
    resetMissingSession: string;
    verifyTitle: string;
    verifySubtitle: string;
    verifyBody: string;
    resendVerification: string;
    resendSuccess: string;
    backToLogin: string;
    passwordRulesTitle: string;
    ruleMinLength: string;
    ruleUpper: string;
    ruleLower: string;
    ruleNumber: string;
    errors: {
      emailInvalid: string;
      passwordRequired: string;
      passwordWeak: string;
      passwordMismatch: string;
      nameRequired: string;
      genericAuthError: string;
      notConfiguredError: string;
      invalidCredentials: string;
      emailNotConfirmed: string;
      alreadyRegistered: string;
      rateLimited: string;
      oauthDenied: string;
      oauthProviderDisabled: string;
      oauthPkceMissing: string;
      oauthCodeExchangeFailed: string;
      sessionMissing: string;
    };
  };
  // Guards localized section.
  guards: {
    loadingSession: string;
    loadingProfile: string;
    unauthorizedTitle: string;
    unauthorizedBody: string;
    profileMissingTitle: string;
    profileMissingBody: string;
    profileMissingRpcHint: string;
    profileErrorTitle: string;
    profileErrorBody: string;
    profilePermissionTitle: string;
    profilePermissionBody: string;
    profilePermissionHint: string;
    profileSchemaTitle: string;
    profileSchemaBody: string;
    profileSchemaHint: string;
    profileConnectionTitle: string;
    profileConnectionBody: string;
    profileConfigTitle: string;
    profileConfigBody: string;
    profileSessionTitle: string;
    profileSessionBody: string;
    profileConflictTitle: string;
    profileConflictBody: string;
    syncProfileButton: string;
    retryButton: string;
    disabledTitle: string;
    disabledBody: string;
    suspendedBody: string;
    signOutButton: string;
    goToProfile: string;
    goToOverview: string;
    goToLogin: string;
    previewModeTitle: string;
    previewModeBody: string;
  };
  // Profile localized section.
  profile: {
    title: string;
    subtitle: string;
    accountSectionTitle: string;
    roleLabel: string;
    statusLabel: string;
    emailLabel: string;
    verifiedLabel: string;
    verifiedYes: string;
    verifiedNo: string;
    immutableHint: string;
    editableSectionTitle: string;
    fullNameLabel: string;
    phoneLabel: string;
    avatarUrlLabel: string;
    avatarHelper: string;
    addressLabel: string;
    dobLabel: string;
    genderLabel: string;
    genderOptions: {
      unspecified: string;
      female: string;
      male: string;
      other: string;
      prefer_not_to_say: string;
    };
    bioLabel: string;
    saveButton: string;
    saving: string;
    savedSuccess: string;
    saveError: string;
    membershipsTitle: string;
    membershipsEmpty: string;
    institutionLabel: string;
    studentIdLabel: string;
    classSectionLabel: string;
    employeeIdLabel: string;
    qualificationsLabel: string;
    subjectsLabel: string;
    employmentLabel: string;
    linkedStudentsTitle: string;
    linkedStudentsEmpty: string;
    relationshipLabel: string;
    errors: {
      nameRequired: string;
      phoneInvalid: string;
      avatarInvalid: string;
      dobInvalid: string;
      bioTooLong: string;
    };
  };
  // Users localized section.
  users: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allRoles: string;
    allStatuses: string;
    emptyTitle: string;
    emptyBody: string;
    tableHeaders: {
      user: string;
      role: string;
      institution: string;
      status: string;
      actions: string;
    };
    assignRoleLabel: string;
    updateStatusLabel: string;
    actionSuccess: string;
    actionError: string;
    escalationBlocked: string;
    linksSectionTitle: string;
    linksSectionSubtitle: string;
    studentEmailLabel: string;
    parentEmailLabel: string;
    relationshipLabel: string;
    relationships: {
      mother: string;
      father: string;
      guardian: string;
      other: string;
    };
    linkButton: string;
    linkSuccess: string;
    linksEmpty: string;
  };
  // Roles localized section.
  roles: {
    title: string;
    subtitle: string;
    hierarchyLabel: string;
    matrixTitle: string;
    matrixSubtitle: string;
    permissionColumn: string;
    granted: string;
    denied: string;
    escalationRuleTitle: string;
    escalationRuleBody: string;
  };
  // Account security localized section.
  accountSecurity: {
    title: string;
    description: string;
    sessionStatusLabel: string;
    activeSession: string;
    noSession: string;
    emailVerifiedLabel: string;
    changePasswordButton: string;
    signOutButton: string;
    supabaseConnected: string;
    supabaseNotConnected: string;
  };
  // Status labels localized section.
  statusLabels: {
    active: string;
    pending: string;
    suspended: string;
    disabled: string;
    invited: string;
    inactive: string;
  };
}

/**
 * Localized copy dictionary for auth en.
 */
const authEn: AuthTranslations = {
  // Nav localized section.
  nav: {
    signIn: 'Sign In',
    register: 'Register',
    signOut: 'Sign Out',
  },
  // Auth localized section.
  auth: {
    unconfiguredTitle: 'Supabase connection required',
    unconfiguredBody:
      'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment secrets and apply the Supabase SQL migrations to activate live sign-in and PostgreSQL access.',
    setupStepsHint: 'See DEPLOYMENT.md for migration, redirect URLs, and first-admin setup instructions.',
    emailLabel: 'Email address',
    emailPlaceholder: 'name@institution.edu.np',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    confirmPasswordLabel: 'Confirm password',
    confirmPasswordPlaceholder: 'Re-enter your password',
    fullNameLabel: 'Full name',
    fullNamePlaceholder: 'e.g., Sita Sharma',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    loginTitle: 'Sign in to Siksha Nepal',
    loginSubtitle: 'Access your institution profile, workspace, and role-permitted tools.',
    loginButton: 'Sign In',
    loggingIn: 'Signing in...',
    orDivider: 'or',
    googleContinue: 'Continue with Google',
    googleConnecting: 'Connecting to Google...',
    callbackTitle: 'Completing sign in',
    callbackSubtitle: 'Verifying your account session securely.',
    callbackProcessing: 'Please wait while we restore your account and permissions...',
    callbackErrorTitle: 'Sign in could not be completed',
    retryLogin: 'Return to Sign In',
    noAccountPrompt: 'Need an account?',
    forgotPasswordLink: 'Forgot password?',
    registerTitle: 'Create an account',
    registerSubtitle: 'Register with your email address to join the ecosystem.',
    registerRoleNotice:
      'New accounts start with the standard Student role and Pending status. Institution administrators assign privileged roles after verification.',
    registerButton: 'Create Account',
    registering: 'Creating account...',
    hasAccountPrompt: 'Already have an account?',
    registerSuccessTitle: 'Check your email',
    registerSuccessBody:
      'Your registration request was received. If email confirmation is enabled in Supabase, open the verification link sent to your inbox before signing in.',
    forgotTitle: 'Recover your password',
    forgotSubtitle: 'Enter your account email and we will send a secure password reset link.',
    forgotButton: 'Send Reset Link',
    sending: 'Sending link...',
    forgotSuccessTitle: 'Recovery instructions sent',
    forgotSuccessBody:
      'If an account matches that email address, a password reset link has been dispatched.',
    resetTitle: 'Set a new password',
    resetSubtitle: 'Choose a strong password to complete account recovery.',
    resetButton: 'Update Password',
    resetting: 'Updating password...',
    resetSuccessTitle: 'Password updated',
    resetSuccessBody: 'Your password has been updated securely. You can now return to your workspace.',
    resetMissingSession:
      'Open this page directly from a valid password reset email link to update your password.',
    verifyTitle: 'Verify your email address',
    verifySubtitle: 'Email verification protects your account and linked institutional records.',
    verifyBody:
      'Check your inbox for a confirmation link from Supabase Authentication. Once verified, sign in to access your profile.',
    resendVerification: 'Resend Verification Email',
    resendSuccess: 'If your account awaits verification, a new confirmation email has been sent.',
    backToLogin: 'Back to Sign In',
    passwordRulesTitle: 'Password requirements',
    ruleMinLength: 'At least 8 characters',
    ruleUpper: 'At least one uppercase letter',
    ruleLower: 'At least one lowercase letter',
    ruleNumber: 'At least one number',
    errors: {
      emailInvalid: 'Please enter a valid email address.',
      passwordRequired: 'Please enter your password.',
      passwordWeak: 'Please satisfy all password complexity requirements.',
      passwordMismatch: 'Password confirmation does not match.',
      nameRequired: 'Please enter your full name (at least 2 characters).',
      genericAuthError: 'Authentication could not be completed. Check your credentials and try again.',
      notConfiguredError: 'Supabase is not configured in this environment yet.',
      invalidCredentials: 'Incorrect email address or password.',
      emailNotConfirmed: 'Please verify your email address before signing in.',
      alreadyRegistered: 'An account with this email address already exists.',
      rateLimited: 'Too many attempts. Please wait a moment and try again.',
      oauthDenied: 'Google sign-in was canceled or denied.',
      oauthProviderDisabled:
        'Google sign-in is not enabled yet in the Supabase Authentication provider settings.',
      oauthPkceMissing:
        'Your browser could not verify the Google sign-in request (missing PKCE verifier). Ensure you start and finish sign-in on the same site URL and allow browser storage, then try again.',
      oauthCodeExchangeFailed:
        'The Google authorization code could not be exchanged for a session (it may have expired or already been used). Please try signing in again.',
      sessionMissing: 'No active sign-in session was returned. Please try signing in again.',
    },
  },
  // Guards localized section.
  guards: {
    loadingSession: 'Checking authentication session...',
    loadingProfile: 'Loading your account profile and role permissions...',
    unauthorizedTitle: 'Access restricted',
    unauthorizedBody: 'Your current account role does not have permission to view this page.',
    profileMissingTitle: 'Profile setup incomplete',
    profileMissingBody:
      'Your Google/email sign-in is active, but your database profile record has not been created yet. Use Sync Profile below to initialize it.',
    profileMissingRpcHint:
      'Apply migrations 0010 and 0012 in Supabase SQL Editor to enable automatic profile initialization and self-read permissions.',
    profileErrorTitle: 'Could not load account profile',
    profileErrorBody:
      'Your sign-in session is active, but reading your profile from the database encountered an unexpected error. Retry or check your Supabase setup.',
    profilePermissionTitle: 'Database profile access denied',
    profilePermissionBody:
      'Your sign-in session is active, but PostgreSQL rejected reading or initializing your profile due to table grants or Row Level Security policies.',
    profilePermissionHint:
      'Apply migration 0012_phase12_profile_rls_grants_repair.sql in Supabase SQL Editor to restore authenticated profile privileges and self-read RLS.',
    profileSchemaTitle: 'Database profile schema incomplete',
    profileSchemaBody:
      'The Supabase project connected to this app is missing the profiles table or required columns expected by the workspace.',
    profileSchemaHint:
      'Verify migrations 0001 through 0012 have been executed in exact order against the connected Supabase project.',
    profileConnectionTitle: 'Database connection interrupted',
    profileConnectionBody:
      'Your sign-in session is active locally, but the browser could not reach the Supabase database API. Check your network connection and retry.',
    profileConfigTitle: 'Invalid Supabase configuration',
    profileConfigBody:
      'The configured Supabase project URL or public API key was rejected. Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your deployment settings.',
    profileSessionTitle: 'Session verification required',
    profileSessionBody:
      'Your authentication token expired or could not be verified by the database API. Sign out and sign in again to refresh your session.',
    profileConflictTitle: 'Profile email conflict detected',
    profileConflictBody:
      'A database profile with this email address already exists under a different user ID. Contact an administrator to reconcile the account.',
    syncProfileButton: 'Sync Profile',
    retryButton: 'Retry',
    disabledTitle: 'Account unavailable',
    disabledBody: 'This account has been disabled by an administrator. Contact your institution for assistance.',
    suspendedBody: 'This account is currently suspended. Contact your institution administrator to restore access.',
    signOutButton: 'Sign Out',
    goToProfile: 'Open My Profile',
    goToOverview: 'Return to Dashboard',
    goToLogin: 'Sign In',
    previewModeTitle: 'Supabase not connected yet',
    previewModeBody:
      'Sign-in, profile updates, and live user management require VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Below you can review the enforced role rules and security blueprint.',
  },
  // Profile localized section.
  profile: {
    title: 'My Profile',
    subtitle: 'Review your account status, role assignments, and personal information.',
    accountSectionTitle: 'Account & Authorization',
    roleLabel: 'Assigned primary role',
    statusLabel: 'Account status',
    emailLabel: 'Registered email',
    verifiedLabel: 'Email verification',
    verifiedYes: 'Verified',
    verifiedNo: 'Pending verification',
    immutableHint:
      'Role, account status, and email changes are protected on the database server and cannot be modified here.',
    editableSectionTitle: 'Personal Information',
    fullNameLabel: 'Full name',
    phoneLabel: 'Phone number',
    avatarUrlLabel: 'Profile image URL (HTTPS only)',
    avatarHelper: 'Optional secure https:// link to your portrait photo.',
    addressLabel: 'Address',
    dobLabel: 'Date of birth',
    genderLabel: 'Gender (optional)',
    genderOptions: {
      unspecified: 'Not specified',
      female: 'Female',
      male: 'Male',
      other: 'Other',
      prefer_not_to_say: 'Prefer not to say',
    },
    bioLabel: 'Short bio or notes',
    saveButton: 'Save Profile',
    saving: 'Saving changes...',
    savedSuccess: 'Profile details updated successfully.',
    saveError: 'Could not save profile changes. Please try again.',
    membershipsTitle: 'Institution Memberships',
    membershipsEmpty: 'No institution memberships are currently assigned to your account.',
    institutionLabel: 'Institution',
    studentIdLabel: 'Student ID',
    classSectionLabel: 'Class / Section',
    employeeIdLabel: 'Employee ID',
    qualificationsLabel: 'Qualifications',
    subjectsLabel: 'Assigned subjects',
    employmentLabel: 'Employment information',
    linkedStudentsTitle: 'Linked Student Accounts',
    linkedStudentsEmpty: 'No verified student accounts are linked to this guardian profile.',
    relationshipLabel: 'Relationship',
    errors: {
      nameRequired: 'Full name must be at least 2 characters.',
      phoneInvalid: 'Enter a valid phone number using digits, spaces, or + / -.',
      avatarInvalid: 'Profile image URL must start with https://',
      dobInvalid: 'Enter a valid date of birth in the past.',
      bioTooLong: 'Bio must be 500 characters or fewer.',
    },
  },
  // Users localized section.
  users: {
    title: 'User & Access Management',
    subtitle: 'Manage institution-scoped members, roles, statuses, and student-parent relationships.',
    searchPlaceholder: 'Search by name or email...',
    allRoles: 'All roles',
    allStatuses: 'All statuses',
    emptyTitle: 'No matching members',
    emptyBody: 'Adjust your search or filters, or invite members after connecting Supabase.',
    tableHeaders: {
      user: 'User',
      role: 'Role',
      institution: 'Institution',
      status: 'Status',
      actions: 'Actions',
    },
    assignRoleLabel: 'Change role',
    updateStatusLabel: 'Account status',
    actionSuccess: 'Member record updated.',
    actionError: 'Unable to update member. Verify your role permissions and try again.',
    escalationBlocked: 'You cannot assign a role equal to or higher than your own.',
    linksSectionTitle: 'Student–Parent Relationships',
    linksSectionSubtitle: 'Verified links grant guardians scoped read access to their own child’s profile only.',
    studentEmailLabel: 'Student email',
    parentEmailLabel: 'Parent / guardian email',
    relationshipLabel: 'Relationship',
    relationships: {
      mother: 'Mother',
      father: 'Father',
      guardian: 'Guardian',
      other: 'Other',
    },
    linkButton: 'Create Verified Link',
    linkSuccess: 'Student–parent link created.',
    linksEmpty: 'No student–parent relationships recorded for your scope yet.',
  },
  // Roles localized section.
  roles: {
    title: 'Roles & Permission Matrix',
    subtitle: 'Least-privilege authorization blueprint enforced across frontend guards and PostgreSQL RLS policies.',
    hierarchyLabel: 'Hierarchy level',
    matrixTitle: 'Permission Assignments Across Eight Roles',
    matrixSubtitle: 'Mirrors public.roles and public.role_permissions in the PostgreSQL RBAC schema.',
    permissionColumn: 'Permission',
    granted: 'Allowed',
    denied: 'Restricted',
    escalationRuleTitle: 'Privilege Escalation Safeguard',
    escalationRuleBody:
      'Self-registration strictly assigns the unprivileged Student role with Pending status. Database triggers and RLS policies block users from promoting themselves or assigning Super Administrator privileges.',
  },
  // Account security localized section.
  accountSecurity: {
    title: 'Account & Session Security',
    description: 'Inspect live authentication session state, email verification, and password recovery controls.',
    sessionStatusLabel: 'Session state',
    activeSession: 'Signed in',
    noSession: 'Signed out',
    emailVerifiedLabel: 'Email verification',
    changePasswordButton: 'Reset Password',
    signOutButton: 'Sign Out',
    supabaseConnected: 'Connected',
    supabaseNotConnected: 'Not configured',
  },
  // Status labels localized section.
  statusLabels: {
    active: 'Active',
    pending: 'Pending',
    suspended: 'Suspended',
    disabled: 'Disabled',
    invited: 'Invited',
    inactive: 'Inactive',
  },
};

/**
 * Localized copy dictionary for auth ne.
 */
const authNe: AuthTranslations = {
  // Nav localized section.
  nav: {
    signIn: 'साइन इन',
    register: 'दर्ता',
    signOut: 'साइन आउट',
  },
  // Auth localized section.
  auth: {
    unconfiguredTitle: 'सुपाबेस जडान आवश्यक छ',
    unconfiguredBody:
      'लाइभ साइन-इन र पोस्टग्रेस डेटाबेस सक्रिय गर्न वातावरण सेक्रेट्समा VITE_SUPABASE_URL र VITE_SUPABASE_ANON_KEY थपी सुपाबेस एसक्यूएल माइग्रेसन लागू गर्नुहोस्।',
    setupStepsHint: 'माइग्रेसन, रिडाइरेक्ट यूआरएल र पहिलो प्रशासक सेटअपका लागि DEPLOYMENT.md हेर्नुहोस्।',
    emailLabel: 'इमेल ठेगाना',
    emailPlaceholder: 'name@institution.edu.np',
    passwordLabel: 'पासवर्ड',
    passwordPlaceholder: 'आफ्नो पासवर्ड लेख्नुहोस्',
    confirmPasswordLabel: 'पासवर्ड पुष्टि गर्नुहोस्',
    confirmPasswordPlaceholder: 'पासवर्ड फेरि लेख्नुहोस्',
    fullNameLabel: 'पूरा नाम',
    fullNamePlaceholder: 'जस्तै: सीता शर्मा',
    showPassword: 'पासवर्ड देखाउनुहोस्',
    hidePassword: 'पासवर्ड लुकाउनुहोस्',
    loginTitle: 'शिक्षा नेपालमा साइन इन गर्नुहोस्',
    loginSubtitle: 'आफ्नो संस्थागत प्रोफाइल, कार्यक्षेत्र र अनुमति प्राप्त उपकरणहरूमा पहुँच पाउनुहोस्।',
    loginButton: 'साइन इन गर्नुहोस्',
    loggingIn: 'साइन इन हुँदैछ...',
    orDivider: 'वा',
    googleContinue: 'गुगलमार्फत जारी राख्नुहोस्',
    googleConnecting: 'गुगलसँग जोडिँदैछ...',
    callbackTitle: 'साइन इन पूरा हुँदैछ',
    callbackSubtitle: 'तपाईंको खाता सत्र सुरक्षित रूपमा प्रमाणीकरण गरिँदैछ।',
    callbackProcessing: 'कृपया प्रतीक्षा गर्नुहोस्, तपाईंको खाता र अनुमति लोड हुँदैछ...',
    callbackErrorTitle: 'साइन इन पूरा हुन सकेन',
    retryLogin: 'साइन इनमा फर्कनुहोस्',
    noAccountPrompt: 'खाता छैन?',
    forgotPasswordLink: 'पासवर्ड बिर्सनुभयो?',
    registerTitle: 'नयाँ खाता दर्ता गर्नुहोस्',
    registerSubtitle: 'प्रणालीमा जोडिन आफ्नो इमेल ठेगाना प्रयोग गरी दर्ता गर्नुहोस्।',
    registerRoleNotice:
      'नयाँ खाताहरू स्वतः सामान्य विद्यार्थी भूमिका र प्रतीक्षारत स्थितिमा सिर्जना हुन्छन्। उच्च भूमिकाहरू प्रमाणीकरणपछि प्रशासकले मात्र तोक्दछन्।',
    registerButton: 'खाता बनाउनुहोस्',
    registering: 'खाता बन्दैछ...',
    hasAccountPrompt: 'पहिले नै खाता छ?',
    registerSuccessTitle: 'आफ्नो इमेल जाँच गर्नुहोस्',
    registerSuccessBody:
      'तपाईंको दर्ता अनुरोध प्राप्त भयो। साइन इन गर्नुअघि तपाईंको इमेलमा पठाइएको प्रमाणीकरण लिङ्क खोल्नुहोस्।',
    forgotTitle: 'पासवर्ड पुनःप्राप्त गर्नुहोस्',
    forgotSubtitle: 'आफ्नो खाताको इमेल लेख्नुहोस्, हामी सुरक्षित रिसेट लिङ्क पठाउनेछौं।',
    forgotButton: 'रिसेट लिङ्क पठाउनुहोस्',
    sending: 'लिङ्क पठाइँदैछ...',
    forgotSuccessTitle: 'निर्देशन पठाइयो',
    forgotSuccessBody:
      'यदि उक्त इमेलमा खाता उपलब्ध छ भने पासवर्ड रिसेट लिङ्क पठाइएको छ।',
    resetTitle: 'नयाँ पासवर्ड राख्नुहोस्',
    resetSubtitle: 'खाता पुनःप्राप्ति पूरा गर्न बलियो पासवर्ड छान्नुहोस्।',
    resetButton: 'पासवर्ड अद्यावधिक गर्नुहोस्',
    resetting: 'अद्यावधिक हुँदैछ...',
    resetSuccessTitle: 'पासवर्ड अद्यावधिक भयो',
    resetSuccessBody: 'तपाईंको पासवर्ड सुरक्षित रूपमा परिवर्तन भयो। अब तपाईं कार्यक्षेत्रमा फर्कन सक्नुहुन्छ।',
    resetMissingSession:
      'पासवर्ड परिवर्तन गर्न कृपया वैध रिसेट इमेल लिङ्कबाट यो पृष्ठ खोल्नुहोस्।',
    verifyTitle: 'इमेल ठेगाना प्रमाणित गर्नुहोस्',
    verifySubtitle: 'इमेल प्रमाणीकरणले तपाईंको खाता र संस्थागत अभिलेख सुरक्षित राख्छ।',
    verifyBody:
      'सुपाबेसबाट प्राप्त पुष्टि लिङ्कका लागि आफ्नो इमेल इनबक्स हेर्नुहोस्। प्रमाणित भएपछि साइन इन गर्नुहोस्।',
    resendVerification: 'प्रमाणीकरण इमेल फेरि पठाउनुहोस्',
    resendSuccess: 'यदि तपाईंको खाता प्रमाणीकरणको प्रतीक्षामा छ भने नयाँ इमेल पठाइएको छ।',
    backToLogin: 'साइन इनमा फर्कनुहोस्',
    passwordRulesTitle: 'पासवर्ड मापदण्डहरू',
    ruleMinLength: 'कम्तीमा ८ अक्षर',
    ruleUpper: 'कम्तीमा एक ठूलो अंग्रेजी अक्षर',
    ruleLower: 'कम्तीमा एक सानो अंग्रेजी अक्षर',
    ruleNumber: 'कम्तीमा एक अंक',
    errors: {
      emailInvalid: 'कृपया सही इमेल ठेगाना लेख्नुहोस्।',
      passwordRequired: 'कृपया आफ्नो पासवर्ड लेख्नुहोस्।',
      passwordWeak: 'कृपया सबै पासवर्ड मापदण्डहरू पूरा गर्नुहोस्।',
      passwordMismatch: 'पासवर्ड पुष्टि मेल खाएन।',
      nameRequired: 'कृपया कम्तीमा २ अक्षरको पूरा नाम लेख्नुहोस्।',
      genericAuthError: 'प्रमाणीकरण पूरा हुन सकेन। विवरण जाँचेर फेरि प्रयास गर्नुहोस्।',
      notConfiguredError: 'यस वातावरणमा सुपाबेस कन्फिगर गरिएको छैन।',
      invalidCredentials: 'इमेल ठेगाना वा पासवर्ड मिलेन।',
      emailNotConfirmed: 'साइन इन गर्नुअघि कृपया आफ्नो इमेल प्रमाणित गर्नुहोस्।',
      alreadyRegistered: 'यो इमेल ठेगानामा पहिले नै खाता दर्ता छ।',
      rateLimited: 'धेरै पटक प्रयास गरियो। कृपया केही समयपछि फेरि प्रयास गर्नुहोस्।',
      oauthDenied: 'गुगल साइन इन रद्द वा अस्वीकार गरियो।',
      oauthProviderDisabled: 'सुपाबेस प्रमाणीकरण सेटिङ्समा गुगल साइन इन सक्रिय गरिएको छैन।',
      oauthPkceMissing:
        'ब्राउजरले गुगल साइन इन अनुरोध प्रमाणित गर्न सकेन। साइन इन एउटै साइट ठेगानाबाट सुरु र पूरा गर्नुहोस् तथा ब्राउजर स्टोरेज खुला राखी फेरि प्रयास गर्नुहोस्।',
      oauthCodeExchangeFailed:
        'गुगल प्रमाणीकरण कोडबाट सत्र सिर्जना गर्न सकिएन (कोड म्याद सकिएको वा प्रयोग भइसकेको हुन सक्छ)। कृपया फेरि साइन इन प्रयास गर्नुहोस्।',
      sessionMissing: 'सक्रिय साइन इन सत्र भेटिएन। कृपया फेरि साइन इन प्रयास गर्नुहोस्।',
    },
  },
  // Guards localized section.
  guards: {
    loadingSession: 'प्रमाणीकरण सत्र जाँच गरिँदैछ...',
    loadingProfile: 'तपाईंको खाता प्रोफाइल र भूमिका अनुमति लोड हुँदैछ...',
    unauthorizedTitle: 'पहुँच निषेधित',
    unauthorizedBody: 'तपाईंको हालको भूमिकालाई यो पृष्ठ हेर्ने अनुमति छैन।',
    profileMissingTitle: 'प्रोफाइल सेटअप पूरा हुन बाँकी छ',
    profileMissingBody:
      'तपाईंको साइन-इन सत्र सक्रिय छ, तर डेटाबेसमा प्रोफाइल अभिलेख अझै बनेको छैन। तलको प्रोफाइल सिङ्क बटन थिचेर अभिलेख सिर्जना गर्नुहोस्।',
    profileMissingRpcHint:
      'स्वतः प्रोफाइल सिर्जना र अनुमति सक्रिय गर्न सुपाबेस एसक्यूएल एडिटरमा माइग्रेसन 0010 र 0012 लागू गर्नुहोस्।',
    profileErrorTitle: 'खाता प्रोफाइल लोड हुन सकेन',
    profileErrorBody:
      'तपाईंको साइन-इन सत्र सक्रिय छ, तर डेटाबेसबाट प्रोफाइल पढ्दा अनपेक्षित त्रुटि आयो। पुनः प्रयास गर्नुहोस् वा सुपाबेस सेटअप जाँच गर्नुहोस्।',
    profilePermissionTitle: 'डेटाबेस प्रोफाइल पहुँच अस्वीकृत भयो',
    profilePermissionBody:
      'तपाईंको साइन-इन सत्र सक्रिय छ, तर तालिका अनुमति वा आरएलएस नीतिका कारण डेटाबेसले प्रोफाइल पढ्न वा बनाउन अस्वीकार गर्‍यो।',
    profilePermissionHint:
      'प्रोफाइल पहुँच र नीति ठीक गर्न सुपाबेस एसक्यूएल एडिटरमा माइग्रेसन 0012 लागू गर्नुहोस्।',
    profileSchemaTitle: 'डेटाबेस प्रोफाइल संरचना अपूर्ण छ',
    profileSchemaBody:
      'जडान गरिएको सुपाबेस परियोजनामा आवश्यक profiles तालिका वा स्तम्भहरू उपलब्ध छैनन्।',
    profileSchemaHint:
      'सही सुपाबेस परियोजनामा माइग्रेसन 0001 देखि 0012 सम्म क्रमशः चलाइएको निश्चित गर्नुहोस्।',
    profileConnectionTitle: 'डेटाबेस जडान अवरुद्ध भयो',
    profileConnectionBody:
      'तपाईंको साइन-इन सत्र सक्रिय छ, तर ब्राउजर सुपाबेस डेटाबेस एपीआईमा पुग्न सकेन। इन्टरनेट जडान जाँचेर पुनः प्रयास गर्नुहोस्।',
    profileConfigTitle: 'सुपाबेस कन्फिगरेसन अमान्य छ',
    profileConfigBody:
      'कन्फिगर गरिएको सुपाबेस यूआरएल वा पब्लिक एपीआई की अस्वीकार भयो। VITE_SUPABASE_URL र VITE_SUPABASE_ANON_KEY जाँच गर्नुहोस्।',
    profileSessionTitle: 'सत्र पुनः प्रमाणीकरण आवश्यक छ',
    profileSessionBody:
      'तपाईंको प्रमाणीकरण टोकनको म्याद सकिएको वा अमान्य भएको छ। कृपया साइन आउट गरी फेरि साइन इन गर्नुहोस्।',
    profileConflictTitle: 'प्रोफाइल इमेल द्वन्द्व भेटियो',
    profileConflictBody:
      'यो इमेल ठेगानामा पहिले नै अर्को प्रयोगकर्ता आईडी अन्तर्गत प्रोफाइल दर्ता छ। खाता मिलाउन प्रशासकसँग सम्पर्क गर्नुहोस्।',
    syncProfileButton: 'प्रोफाइल सिङ्क गर्नुहोस्',
    retryButton: 'पुनः प्रयास गर्नुहोस्',
    disabledTitle: 'खाता उपलब्ध छैन',
    disabledBody: 'यो खाता प्रशासकद्वारा निष्क्रिय पारिएको छ। सहायताका लागि संस्थामा सम्पर्क गर्नुहोस्।',
    suspendedBody: 'यो खाता हाल निलम्बित छ। पहुँच पुनः सुचारु गर्न संस्था प्रशासकसँग सम्पर्क गर्नुहोस्।',
    signOutButton: 'साइन आउट',
    goToProfile: 'मेरो प्रोफाइल खोल्नुहोस्',
    goToOverview: 'ड्यासबोर्डमा फर्कनुहोस्',
    goToLogin: 'साइन इन',
    previewModeTitle: 'सुपाबेस जडान हुन बाँकी',
    previewModeBody:
      'साइन-इन, प्रोफाइल सम्पादन र प्रयोगकर्ता व्यवस्थापनका लागि VITE_SUPABASE_URL र VITE_SUPABASE_ANON_KEY आवश्यक पर्दछ। तल भूमिका नियम र सुरक्षा संरचना हेर्न सक्नुहुन्छ।',
  },
  // Profile localized section.
  profile: {
    title: 'मेरो प्रोफाइल',
    subtitle: 'आफ्नो खाताको स्थिति, भूमिका र व्यक्तिगत विवरण समीक्षा तथा सम्पादन गर्नुहोस्।',
    accountSectionTitle: 'खाता र अधिकार',
    roleLabel: 'तोकिएको मुख्य भूमिका',
    statusLabel: 'खाता स्थिति',
    emailLabel: 'दर्ता इमेल',
    verifiedLabel: 'इमेल प्रमाणीकरण',
    verifiedYes: 'प्रमाणित',
    verifiedNo: 'प्रमाणीकरण बाँकी',
    immutableHint:
      'भूमिका, खाता स्थिति र इमेल डेटाबेस सर्भरमै सुरक्षित छन् र यहाँबाट परिवर्तन गर्न मिल्दैन।',
    editableSectionTitle: 'व्यक्तिगत विवरण',
    fullNameLabel: 'पूरा नाम',
    phoneLabel: 'फोन नम्बर',
    avatarUrlLabel: 'प्रोफाइल तस्बिर लिङ्क (HTTPS मात्र)',
    avatarHelper: 'आफ्नो तस्बिरको लागि वैकल्पिक सुरक्षित https:// लिङ्क।',
    addressLabel: 'ठेगाना',
    dobLabel: 'जन्म मिति',
    genderLabel: 'लिङ्ग (ऐच्छिक)',
    genderOptions: {
      unspecified: 'उल्लेख नगरिएको',
      female: 'महिला',
      male: 'पुरुष',
      other: 'अन्य',
      prefer_not_to_say: 'बताउन नचाहने',
    },
    bioLabel: 'संक्षिप्त परिचय',
    saveButton: 'प्रोफाइल सुरक्षित गर्नुहोस्',
    saving: 'सुरक्षित हुँदैछ...',
    savedSuccess: 'प्रोफाइल विवरण सफलतापूर्वक अद्यावधिक भयो।',
    saveError: 'प्रोफाइल सुरक्षित गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
    membershipsTitle: 'संस्थागत सदस्यताहरू',
    membershipsEmpty: 'हाल तपाईंको खातामा कुनै संस्थागत सदस्यता तोकिएको छैन।',
    institutionLabel: 'संस्था',
    studentIdLabel: 'विद्यार्थी परिचय नम्बर',
    classSectionLabel: 'कक्षा / सेक्सन',
    employeeIdLabel: 'कर्मचारी परिचय नम्बर',
    qualificationsLabel: 'शैक्षिक योग्यता',
    subjectsLabel: 'तोकिएका विषयहरू',
    employmentLabel: 'रोजगारी विवरण',
    linkedStudentsTitle: 'जोडिएका विद्यार्थी खाताहरू',
    linkedStudentsEmpty: 'यस अभिभावक प्रोफाइलमा कुनै प्रमाणित विद्यार्थी जोडिएको छैन।',
    relationshipLabel: 'सम्बन्ध',
    errors: {
      nameRequired: 'पूरा नाम कम्तीमा २ अक्षरको हुनुपर्छ।',
      phoneInvalid: 'अंक, खाली ठाउँ वा + / - प्रयोग गरी सही फोन नम्बर लेख्नुहोस्।',
      avatarInvalid: 'तस्बिरको लिङ्क https:// बाट सुरु हुनुपर्छ।',
      dobInvalid: 'विगतको सही जन्म मिति लेख्नुहोस्।',
      bioTooLong: 'परिचय ५०० अक्षर वा सोभन्दा कम हुनुपर्छ।',
    },
  },
  // Users localized section.
  users: {
    title: 'प्रयोगकर्ता र पहुँच व्यवस्थापन',
    subtitle: 'संस्थाभित्रका सदस्य, भूमिका, स्थिति र विद्यार्थी-अभिभावक सम्बन्ध व्यवस्थापन गर्नुहोस्।',
    searchPlaceholder: 'नाम वा इमेलबाट खोज्नुहोस्...',
    allRoles: 'सबै भूमिकाहरू',
    allStatuses: 'सबै स्थितिहरू',
    emptyTitle: 'कुनै सदस्य भेटिएन',
    emptyBody: 'खोजी वा फिल्टर परिवर्तन गर्नुहोस्, वा सुपाबेस जडानपछि सदस्यहरू थप्नुहोस्।',
    tableHeaders: {
      user: 'प्रयोगकर्ता',
      role: 'भूमिका',
      institution: 'संस्था',
      status: 'स्थिति',
      actions: 'कार्यहरू',
    },
    assignRoleLabel: 'भूमिका बदल्नुहोस्',
    updateStatusLabel: 'खाता स्थिति',
    actionSuccess: 'सदस्य विवरण अद्यावधिक भयो।',
    actionError: 'विवरण अद्यावधिक गर्न सकिएन। आफ्नो अनुमति जाँच गरी फेरि प्रयास गर्नुहोस्।',
    escalationBlocked: 'तपाईंले आफ्नो भन्दा माथिल्लो वा समान भूमिका तोक्न सक्नुहुन्न।',
    linksSectionTitle: 'विद्यार्थी–अभिभावक सम्बन्ध',
    linksSectionSubtitle: 'प्रमाणित सम्बन्धले अभिभावकलाई आफ्नै सन्तानको प्रोफाइल मात्र हेर्ने अनुमति दिन्छ।',
    studentEmailLabel: 'विद्यार्थी इमेल',
    parentEmailLabel: 'अभिभावक इमेल',
    relationshipLabel: 'सम्बन्ध',
    relationships: {
      mother: 'आमा',
      father: 'बुबा',
      guardian: 'अभिभावक',
      other: 'अन्य',
    },
    linkButton: 'प्रमाणित सम्बन्ध जोड्नुहोस्',
    linkSuccess: 'विद्यार्थी–अभिभावक सम्बन्ध सिर्जना भयो।',
    linksEmpty: 'तपाईंको क्षेत्रभित्र हाल कुनै विद्यार्थी–अभिभावक सम्बन्ध छैन।',
  },
  // Roles localized section.
  roles: {
    title: 'भूमिका र अनुमति तालिका',
    subtitle: 'फ्रन्टएन्ड सुरक्षा र पोस्टग्रेस आरएलएस नीतिमा लागू गरिएको न्यूनतम-अधिकार संरचना।',
    hierarchyLabel: 'पदानुक्रम तह',
    matrixTitle: 'आठ भूमिकाबीच अनुमति बाँडफाँड',
    matrixSubtitle: 'पोस्टग्रेस आरएलएस तथा roles र role_permissions तालिकासँग मिल्दोजुल्दो।',
    permissionColumn: 'अनुमति',
    granted: 'अनुमत',
    denied: 'निषेधित',
    escalationRuleTitle: 'अधिकार दुरुपयोग रोकथाम',
    escalationRuleBody:
      'स्वतन्त्र दर्ताले सधैं प्रतीक्षारत विद्यार्थी भूमिका मात्र दिन्छ। डेटाबेस ट्रिगर र आरएलएस नीतिले प्रयोगकर्तालाई आफैं उच्च भूमिका लिनबाट रोक्छ।',
  },
  // Account security localized section.
  accountSecurity: {
    title: 'खाता र सत्र सुरक्षा',
    description: 'सक्रिय सत्र स्थिति, इमेल प्रमाणीकरण र पासवर्ड रिसेट नियन्त्रणहरू हेर्नुहोस्।',
    sessionStatusLabel: 'सत्र स्थिति',
    activeSession: 'साइन इन गरिएको',
    noSession: 'साइन आउट गरिएको',
    emailVerifiedLabel: 'इमेल प्रमाणीकरण',
    changePasswordButton: 'पासवर्ड रिसेट गर्नुहोस्',
    signOutButton: 'साइन आउट',
    supabaseConnected: 'जडान भएको',
    supabaseNotConnected: 'कन्फिगर गरिएको छैन',
  },
  // Status labels localized section.
  statusLabels: {
    active: 'सक्रिय',
    pending: 'प्रतीक्षारत',
    suspended: 'निलम्बित',
    disabled: 'निष्क्रिय',
    invited: 'आमंत्रित',
    inactive: 'निष्क्रिय',
  },
};

/**
 * Returns the localized auth and RBAC dictionary for English or Nepali Unicode.
 */
export function getAuthTranslations(language: Language): AuthTranslations {
  return language === 'ne' ? authNe : authEn;
}

export { authEn, authNe };
