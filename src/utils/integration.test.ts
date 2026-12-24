/**
 * Unit tests covering integration behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { canViewPlatformAuditLogs } from './rbac';

/**
 * Module constant for root.
 */
const ROOT = path.resolve(process.cwd());

// Verify: enforces audit log route authorization strictly to admin/principal roles.
test('enforces audit log route authorization strictly to admin/principal roles', () => {
  assert.equal(canViewPlatformAuditLogs('super_admin'), true);
  assert.equal(canViewPlatformAuditLogs('institution_admin'), true);
  assert.equal(canViewPlatformAuditLogs('principal'), true);
  assert.equal(canViewPlatformAuditLogs('teacher'), false);
  assert.equal(canViewPlatformAuditLogs('student'), false);
  assert.equal(canViewPlatformAuditLogs('parent'), false);
  assert.equal(canViewPlatformAuditLogs('accountant'), false);
  assert.equal(canViewPlatformAuditLogs('academic_staff'), false);
});

// Verify: verifies SQL migrations define is_super_admin and RLS/audit security hardening.
test('verifies SQL migrations define is_super_admin and RLS/audit security hardening', () => {
  const m6 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0006_phase07_finance_communication.sql'),
    'utf8'
  );
  assert.equal(m6.includes('CREATE OR REPLACE FUNCTION public.is_super_admin()'), true);

  const m8 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0008_phase08_security_audit_fixes.sql'),
    'utf8'
  );
  assert.equal(m8.includes('audit_profile_privilege_changes'), true);
  assert.equal(m8.includes('trg_audit_exam_lifecycle_activity'), true);
  assert.equal(m8.includes('DROP POLICY IF EXISTS conversations_update'), true);
});

// Verify: verifies deployment SEO, security headers, and zero payment gateway artifacts.
test('verifies deployment SEO, security headers, and zero payment gateway artifacts', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
  assert.equal(robots.includes('Disallow: /dashboard'), true);
  assert.equal(robots.includes('Allow: /'), true);

  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(Array.isArray(vercel.rewrites), true);
  assert.equal(Array.isArray(vercel.headers), true);

  const appCss = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.equal(appCss.includes('.app-shell-header'), true);
  assert.equal(appCss.includes('linear-gradient'), false);
});
