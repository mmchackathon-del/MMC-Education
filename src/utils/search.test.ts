/**
 * Unit tests covering search behavior and edge cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterPreviewSearchResults,
  getAllowedSearchCategories,
  sanitizeSearchQuery,
} from './search';

// Verify: enforces strict RBAC search category scopes across roles.
test('enforces strict RBAC search category scopes across roles', () => {
  const adminCats = getAllowedSearchCategories('institution_admin');
  assert.equal(adminCats.includes('students'), true);
  assert.equal(adminCats.includes('teachers'), true);
  assert.equal(adminCats.includes('examinations'), true);

  const studentCats = getAllowedSearchCategories('student');
  assert.equal(studentCats.includes('students'), false);
  assert.equal(studentCats.includes('teachers'), false);
  assert.equal(studentCats.includes('courses'), true);
  assert.equal(studentCats.includes('assignments'), true);

  const parentCats = getAllowedSearchCategories('parent');
  assert.equal(parentCats.includes('students'), false);
  assert.equal(parentCats.includes('teachers'), false);
  assert.equal(parentCats.includes('notices'), true);

  const accountantCats = getAllowedSearchCategories('accountant');
  assert.equal(accountantCats.includes('students'), true);
  assert.equal(accountantCats.includes('assignments'), false);
});

// Verify: sanitizes SQL LIKE wildcards and backslashes safely.
test('sanitizes SQL LIKE wildcards and backslashes safely', () => {
  assert.equal(sanitizeSearchQuery('  100% _admin\\test  '), '100 admin test');
});

// Verify: preview search filters strictly by role permissions and query substring.
test('preview search filters strictly by role permissions and query substring', () => {
  const studentSearch = filterPreviewSearchResults({
    query: 'Aarav',
    category: 'all',
    role: 'student',
  });
  assert.equal(studentSearch.length, 0);

  const teacherSearch = filterPreviewSearchResults({
    query: 'Aarav',
    category: 'all',
    role: 'teacher',
  });
  assert.equal(teacherSearch.length, 1);
  assert.equal(teacherSearch[0]?.category, 'students');
});
