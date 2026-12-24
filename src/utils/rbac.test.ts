/**
 * Unit tests covering rbac behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canApproveExamResults,
  canAssignRole,
  canEnterExamMarks,
  canManageAcademicStructure,
  canManageExams,
  canManageFinance,
  canManageGradingConfig,
  canManageInstitutionProfile,
  canManageInstitutionUsers,
  canPublishNotices,
  canViewInstitutionFinance,
  getRoleRedirectPath,
  hasAnyRole,
  hasPermission,
  isAccountAccessible,
  sanitizeRedirectPath,
} from './rbac';

// Verify: enforces least-privilege permissions across roles.
test('enforces least-privilege permissions across roles', () => {
  assert.equal(hasPermission('super_admin', 'institutions:manage'), true);
  assert.equal(hasPermission('institution_admin', 'institutions:manage'), false);
  assert.equal(hasPermission('institution_admin', 'institutions:update_own'), true);
  assert.equal(hasPermission('principal', 'institutions:update_own'), false);
  assert.equal(hasPermission('institution_admin', 'users:manage_roles'), true);
  assert.equal(hasPermission('parent', 'students:read_linked'), true);
  assert.equal(hasPermission('student', 'users:manage_roles'), false);
  assert.equal(hasAnyRole('teacher', ['teacher', 'principal']), true);
  assert.equal(hasAnyRole('student', ['super_admin', 'institution_admin']), false);
});

// Verify: prevents privilege escalation when assigning roles.
test('prevents privilege escalation when assigning roles', () => {
  assert.equal(canAssignRole('super_admin', 'institution_admin'), true);
  assert.equal(canAssignRole('super_admin', 'super_admin'), true);
  assert.equal(canAssignRole('institution_admin', 'super_admin'), false);
  assert.equal(canAssignRole('institution_admin', 'institution_admin'), false);
  assert.equal(canAssignRole('institution_admin', 'teacher'), true);
  assert.equal(canAssignRole('principal', 'institution_admin'), false);
  assert.equal(canAssignRole('principal', 'student'), true);
  assert.equal(canAssignRole('teacher', 'student'), false);
  assert.equal(canAssignRole('student', 'student'), false);
});

// Verify: validates account accessibility and safe post-login redirects.
test('validates account accessibility and safe post-login redirects', () => {
  assert.equal(isAccountAccessible('active'), true);
  assert.equal(isAccountAccessible('pending'), true);
  assert.equal(isAccountAccessible('suspended'), false);
  assert.equal(isAccountAccessible('disabled'), false);

  assert.equal(getRoleRedirectPath('super_admin'), '/dashboard');
  assert.equal(getRoleRedirectPath('institution_admin'), '/dashboard');
  assert.equal(getRoleRedirectPath('student'), '/dashboard/profile');

  assert.equal(sanitizeRedirectPath('/dashboard/profile', '/dashboard'), '/dashboard/profile');
  assert.equal(
    sanitizeRedirectPath('/dashboard/institutions/detail?id=inst-1', '/dashboard'),
    '/dashboard/institutions/detail?id=inst-1'
  );
  assert.equal(
    sanitizeRedirectPath('/dashboard/communication?tab=notifications', '/dashboard'),
    '/dashboard/communication?tab=notifications'
  );
  assert.equal(sanitizeRedirectPath('https://evil.example/phish', '/dashboard'), '/dashboard');
  assert.equal(sanitizeRedirectPath('//evil.example', '/dashboard'), '/dashboard');
  assert.equal(sanitizeRedirectPath('javascript:alert(1)', '/dashboard'), '/dashboard');
  assert.equal(canManageInstitutionUsers('principal'), true);
  assert.equal(canManageInstitutionUsers('parent'), false);
  assert.equal(canManageInstitutionProfile('institution_admin'), true);
  assert.equal(canManageInstitutionProfile('teacher'), false);
  assert.equal(canManageAcademicStructure('academic_staff'), true);
  assert.equal(canManageAcademicStructure('accountant'), false);
  assert.equal(canManageExams('academic_staff'), true);
  assert.equal(canManageExams('teacher'), false);
  assert.equal(canEnterExamMarks('teacher'), true);
  assert.equal(canEnterExamMarks('student'), false);
  assert.equal(canApproveExamResults('principal'), true);
  assert.equal(canApproveExamResults('teacher'), false);
  assert.equal(canManageGradingConfig('institution_admin'), true);
  assert.equal(canManageGradingConfig('academic_staff'), false);
  assert.equal(canManageFinance('accountant'), true);
  assert.equal(canManageFinance('principal'), false);
  assert.equal(canManageFinance('student'), false);
  assert.equal(canViewInstitutionFinance('principal'), true);
  assert.equal(canViewInstitutionFinance('parent'), false);
  assert.equal(canPublishNotices('teacher'), true);
  assert.equal(canPublishNotices('student'), false);
});
