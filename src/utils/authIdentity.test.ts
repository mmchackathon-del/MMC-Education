/**
 * Unit tests covering Supabase Auth identity resolution, Google metadata sync,
 * non-overwriting display merge, and null-safe RBAC helpers.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyProfileError,
  classifyProfileSyncError,
  deriveDisplayIdentity,
  extractAuthUserIdentity,
  normalizeHttpsAvatarUrl,
  resolveProfileErrorFeedback,
} from './authIdentity';
import { isPublicSupabaseClientKey, normalizeSupabaseEndpoint } from '../config/env';
import { getAuthTranslations } from '../locales/auth';
import { canAssignRole, getRoleLabel } from './rbac';
import type { UserProfile } from '../types';

test('extracts Google OAuth full name, email, and HTTPS avatar cleanly without demo fallbacks', () => {
  const identity = extractAuthUserIdentity({
    id: 'user-google-1',
    email: 'deepakkarki691@gmail.com',
    email_confirmed_at: '2026-01-01T00:00:00Z',
    user_metadata: {
      full_name: 'Deepak Karki',
      picture: 'https://lh3.googleusercontent.com/a/photo-123',
      role: 'super_admin', // Unprivileged client metadata must never influence authorization.
    },
  });

  assert.deepEqual(identity, {
    id: 'user-google-1',
    email: 'deepakkarki691@gmail.com',
    fullName: 'Deepak Karki',
    avatarUrl: 'https://lh3.googleusercontent.com/a/photo-123',
    emailVerified: true,
  });

  // Fallback chain: given_name + family_name -> email prefix, rejecting non-HTTPS avatars.
  const givenFamilyIdentity = extractAuthUserIdentity({
    id: 'user-google-2',
    email: 'sita@example.edu.np',
    user_metadata: {
      given_name: 'Sita',
      family_name: 'Sharma',
      avatar_url: 'http://insecure.example.com/avatar.png',
    },
  });
  assert.equal(givenFamilyIdentity?.fullName, 'Sita Sharma');
  assert.equal(givenFamilyIdentity?.avatarUrl, null);
  assert.equal(normalizeHttpsAvatarUrl('javascript:alert(1)'), null);
});

test('deriveDisplayIdentity preserves user profile edits and repairs missing or placeholder data', () => {
  const googleUser = {
    id: 'uuid-1',
    email: 'deepakkarki691@gmail.com',
    email_confirmed_at: '2026-01-01T00:00:00Z',
    user_metadata: {
      name: 'Deepak Karki',
      picture: 'https://lh3.googleusercontent.com/a/google-pic',
    },
  };

  // Missing DB profile still surfaces verified Google identity (never name@institution.edu.np).
  const withoutProfile = deriveDisplayIdentity(null, googleUser);
  assert.equal(withoutProfile?.fullName, 'Deepak Karki');
  assert.equal(withoutProfile?.email, 'deepakkarki691@gmail.com');
  assert.equal(withoutProfile?.avatarUrl, 'https://lh3.googleusercontent.com/a/google-pic');
  assert.equal(withoutProfile?.role, null);

  // User-edited DB profile fields take priority over Google metadata.
  const editedProfile: UserProfile = {
    id: 'uuid-1',
    email: 'deepakkarki691@gmail.com',
    full_name: 'Deepak K. Edited',
    phone: '+9779800000000',
    avatar_url: 'https://cdn.example.edu.np/custom.jpg',
    address: 'Kathmandu',
    date_of_birth: null,
    gender: null,
    primary_role: 'teacher',
    account_status: 'active',
    bio: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
  };
  const merged = deriveDisplayIdentity(editedProfile, googleUser);
  assert.equal(merged?.fullName, 'Deepak K. Edited');
  assert.equal(merged?.avatarUrl, 'https://cdn.example.edu.np/custom.jpg');
  assert.equal(merged?.role, 'teacher');
  assert.equal(merged?.accountStatus, 'active');

  // Placeholder DB name falls back to Google name cleanly.
  const placeholderProfile: UserProfile = {
    ...editedProfile,
    full_name: 'User',
    avatar_url: null,
  };
  const repaired = deriveDisplayIdentity(placeholderProfile, googleUser);
  assert.equal(repaired?.fullName, 'Deepak Karki');
  assert.equal(repaired?.avatarUrl, 'https://lh3.googleusercontent.com/a/google-pic');
});

test('classifies profile RPC errors and handles unknown roles safely without throwing', () => {
  assert.equal(classifyProfileSyncError({ code: 'PGRST202', message: 'Could not find the function' }), 'missing_rpc');
  assert.equal(classifyProfileSyncError({ code: '42883', message: 'function does not exist' }), 'missing_rpc');
  assert.equal(classifyProfileSyncError({ code: '42501', message: 'permission denied' }), 'permission_denied');
  assert.equal(classifyProfileSyncError(new Error('network timeout')), 'failed');

  assert.equal(getRoleLabel(null, 'en'), 'Unassigned');
  assert.equal(getRoleLabel(undefined, 'ne'), 'तोकिएको छैन');
  assert.equal(getRoleLabel('custom_unknown_role', 'en'), 'custom_unknown_role');
  assert.equal(canAssignRole('student', 'unknown' as never), false);
});

test('distinguishes RLS, schema, connection, config, session, and missing profile failures cleanly', () => {
  const en = getAuthTranslations('en');

  assert.equal(classifyProfileError({ code: '42501', message: 'permission denied for table profiles', status: 403 }).kind, 'permission_denied');
  assert.equal(classifyProfileError({ code: '42P17', message: 'infinite recursion detected in policy' }).kind, 'permission_denied');
  assert.equal(classifyProfileError({ code: 'PGRST205', message: "Could not find the table 'public.profiles' in the schema cache" }).kind, 'schema_mismatch');
  assert.equal(classifyProfileError({ code: '42703', message: 'column profiles.bio does not exist' }).kind, 'schema_mismatch');
  assert.equal(classifyProfileError({ code: 'PGRST301', message: 'JWT expired', status: 401 }).kind, 'auth_session');
  assert.equal(classifyProfileError({ message: 'Invalid API key', status: 401 }).kind, 'invalid_config');
  assert.equal(classifyProfileError(Object.assign(new TypeError('Failed to fetch'), { name: 'TypeError' })).kind, 'connection_failed');
  assert.equal(classifyProfileError({ code: '23505', message: 'duplicate key value' }).kind, 'email_conflict');

  const rlsFeedback = resolveProfileErrorFeedback({ kind: 'permission_denied', code: '42501', status: 403 }, en);
  assert.equal(rlsFeedback.title, en.guards.profilePermissionTitle);
  assert.equal(rlsFeedback.refCode, 'Code 42501 · HTTP 403');
  assert.equal(rlsFeedback.requiresReauth, false);

  const sessionFeedback = resolveProfileErrorFeedback({ kind: 'auth_session', code: 'PGRST301', status: 401 }, en);
  assert.equal(sessionFeedback.requiresReauth, true);
  assert.equal(sessionFeedback.title, en.guards.profileSessionTitle);
});

test('validates Supabase endpoint URLs and rejects service_role secrets in client configuration', () => {
  assert.equal(normalizeSupabaseEndpoint('https://abcxyz.supabase.co/', false), 'https://abcxyz.supabase.co');
  assert.equal(normalizeSupabaseEndpoint('http://localhost:54321', false), '');
  assert.equal(normalizeSupabaseEndpoint('http://localhost:54321', true), 'http://localhost:54321');
  assert.equal(normalizeSupabaseEndpoint('not-a-url', true), '');

  // Base64url header/payload for {"role":"service_role"} must be rejected client-side.
  const fakeServiceRoleJwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from('{"role":"service_role"}').toString('base64url')}.sig`;
  const fakeAnonJwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from('{"role":"anon"}').toString('base64url')}.sig`;
  assert.equal(isPublicSupabaseClientKey(fakeServiceRoleJwt), false);
  assert.equal(isPublicSupabaseClientKey('sb_secret_12345'), false);
  assert.equal(isPublicSupabaseClientKey(fakeAnonJwt), true);
  assert.equal(isPublicSupabaseClientKey('sb_publishable_12345'), true);
});
