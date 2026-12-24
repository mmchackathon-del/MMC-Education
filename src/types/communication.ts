/**
 * Target audience scopes supported for institutional notices and announcements.
 */
export type NoticeAudience =
  | 'institution_all'
  | 'teachers'
  | 'students'
  | 'parents'
  | 'class_specific';

/**
 * Type alias defining NoticeStatus.
 */
export type NoticeStatus = 'draft' | 'scheduled' | 'published' | 'archived';

/**
 * Type alias defining NoticePriority.
 */
export type NoticePriority = 'low' | 'normal' | 'high' | 'urgent';

/**
 * Type alias defining ConversationType.
 */
export type ConversationType =
  | 'direct_teacher_student'
  | 'direct_parent_teacher'
  | 'admin_announcement'
  | 'staff_group';

/**
 * Type alias defining NotificationCategory.
 */
export type NotificationCategory =
  | 'assignment'
  | 'examination'
  | 'result'
  | 'attendance'
  | 'fee'
  | 'announcement'
  | 'message'
  | 'system';

/**
 * Interface defining NoticeRecord.
 */
export interface NoticeRecord {
  id: string;
  institution_id: string;
  title: string;
  body: string;
  audience: NoticeAudience;
  target_class_id: string | null;
  status: NoticeStatus;
  priority: NoticePriority;
  scheduled_for: string | null;
  published_at: string | null;
  expires_at: string | null;
  attachment_name: string | null;
  attachment_path: string | null;
  attachment_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Interface defining ConversationRecord.
 */
export interface ConversationRecord {
  id: string;
  institution_id: string;
  subject: string;
  conversation_type: ConversationType;
  created_by: string | null;
  last_message_at: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Interface defining ConversationParticipantRecord.
 */
export interface ConversationParticipantRecord {
  id: string;
  conversation_id: string;
  user_id: string;
  last_read_at: string | null;
  joined_at: string;
}

/**
 * Interface defining MessageRecord.
 */
export interface MessageRecord {
  id: string;
  institution_id: string;
  conversation_id: string;
  sender_user_id: string;
  body: string;
  created_at: string;
}

/**
 * Interface defining NotificationRecord.
 */
export interface NotificationRecord {
  id: string;
  institution_id: string | null;
  recipient_user_id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  action_url: string | null;
  dedupe_key: string | null;
  read_at: string | null;
  created_at: string;
}
