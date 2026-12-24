/**
 * Unit tests covering locales behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { en } from './en';
import { ne } from './ne';
import { authEn, authNe } from './auth';
import { workspaceEn, workspaceNe } from './workspace';
import { academicsEn, academicsNe } from './academics';
import { lmsEn, lmsNe } from './lms';
import { examsEn, examsNe } from './exams';
import { financeCommEn, financeCommNe } from './financeComm';
import { platformEn, platformNe } from './platform';

/**
 * Recursively collects all leaf translation key paths and checks for empty strings.
 */
function collectLeaves(node: unknown, prefix = ''): Map<string, string> {
  const leaves = new Map<string, string>();
  if (typeof node === 'string') {
    leaves.set(prefix, node);
    return leaves;
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const child = collectLeaves(item, `${prefix}[${index}]`);
      child.forEach((val, key) => leaves.set(key, val));
    });
    return leaves;
  }
  if (node && typeof node === 'object') {
    Object.entries(node as Record<string, unknown>).forEach(([key, value]) => {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      const child = collectLeaves(value, nextPrefix);
      child.forEach((val, k) => leaves.set(k, val));
    });
  }
  return leaves;
}

/**
 * Helper function for assert parity.
 */
function assertParity(label: string, left: unknown, right: unknown): void {
  const enLeaves = collectLeaves(left);
  const neLeaves = collectLeaves(right);
  const missingInNe: string[] = [];
  const missingInEn: string[] = [];
  const emptyValues: string[] = [];

  enLeaves.forEach((val, key) => {
    if (!neLeaves.has(key)) missingInNe.push(key);
    if (val.trim().length === 0) emptyValues.push(`en:${key}`);
  });
  neLeaves.forEach((val, key) => {
    if (!enLeaves.has(key)) missingInEn.push(key);
    if (val.trim().length === 0) emptyValues.push(`ne:${key}`);
  });

  assert.deepEqual(missingInNe, [], `${label} missing in ne: ${missingInNe.join(', ')}`);
  assert.deepEqual(missingInEn, [], `${label} extra in ne: ${missingInEn.join(', ')}`);
  assert.deepEqual(emptyValues, [], `${label} empty values: ${emptyValues.join(', ')}`);
}

// Verify: English and Nepali dictionaries maintain full structural key parity with non-empty values.
test('English and Nepali dictionaries maintain full structural key parity with non-empty values', () => {
  assertParity('core', en, ne);
  assertParity('auth', authEn, authNe);
  assertParity('workspace', workspaceEn, workspaceNe);
  assertParity('academics', academicsEn, academicsNe);
  assertParity('lms', lmsEn, lmsNe);
  assertParity('exams', examsEn, examsNe);
  assertParity('financeComm', financeCommEn, financeCommNe);
  assertParity('platform', platformEn, platformNe);
});


