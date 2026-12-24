/**
 * Visual variant options for reusable buttons.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';

/**
 * Size options honoring touch-target ergonomics.
 */
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Semantic tone values for alerts and inline status labels.
 */
export type SemanticTone = 'info' | 'success' | 'warning' | 'error' | 'neutral';

/**
 * Validated fields for the public institution inquiry form.
 */
export interface InquiryFormValues {
  name: string;
  institution: string;
  email: string;
  phone: string;
  role: 'administrator' | 'teacher' | 'student' | 'parent';
  message: string;
}

/**
 * Field-level validation error key map for the inquiry form.
 */
export type InquiryFormErrors = Partial<Record<keyof InquiryFormValues, string>>;

/**
 * Centralized public environment configuration read safely from Vite.
 */
export interface AppEnvironmentConfig {
  appName: string;
  appEnv: string;
  isProduction: boolean;
  supabaseUrl: string;
  supabaseAnonKeyPresent: boolean;
  supabaseConfigured: boolean;
  allowDemoMode: boolean;
}
