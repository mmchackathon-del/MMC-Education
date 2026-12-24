/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { UserProfile, InstitutionMembership } from '../types';

export const DEMO_PROFILES: Record<string, { profile: UserProfile; membership: InstitutionMembership }> = {
  'admin@siksha.np': {
    profile: {
      id: 'demo-user-admin',
      email: 'admin@siksha.np',
      full_name: 'Siksha Super Admin',
      phone: '+977-9800000001',
      avatar_url: null,
      address: 'Kathmandu, Nepal',
      date_of_birth: '1985-01-01',
      gender: 'male',
      primary_role: 'super_admin',
      account_status: 'active',
      bio: 'Platform System Administrator (Preview Mode)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    membership: {
      id: 'demo-mem-admin',
      user_id: 'demo-user-admin',
      institution_id: 'demo-inst-1',
      role_key: 'super_admin',
      status: 'active',
      student_id_number: null,
      class_name: null,
      section_name: null,
      employee_id: 'EMP-001',
      qualifications: 'M.Tech Computer Science',
      subjects: ['Administration'],
      employment_info: 'Full-time system admin',
      joined_at: new Date().toISOString(),
      institution: {
        id: 'demo-inst-1',
        name: 'Shree National Model Secondary School',
        code: 'SNMSS-01',
        province: 'Bagmati Province',
        district: 'Kathmandu',
        address: 'Thamel Marg, Kathmandu',
        email: 'info@shreenational.edu.np',
        phone: '+977-1-4200000',
        is_active: true,
      },
    },
  },
  'principal@siksha.np': {
    profile: {
      id: 'demo-user-principal',
      email: 'principal@siksha.np',
      full_name: 'Dr. Narayan Prasad Devkota',
      phone: '+977-9800000002',
      avatar_url: null,
      address: 'Lalitpur, Nepal',
      date_of_birth: '1978-05-12',
      gender: 'male',
      primary_role: 'principal',
      account_status: 'active',
      bio: 'Principal & Academic Director (Preview Mode)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    membership: {
      id: 'demo-mem-principal',
      user_id: 'demo-user-principal',
      institution_id: 'demo-inst-1',
      role_key: 'principal',
      status: 'active',
      student_id_number: null,
      class_name: null,
      section_name: null,
      employee_id: 'EMP-002',
      qualifications: 'Ph.D in Education Leadership',
      subjects: ['Educational Management'],
      employment_info: 'Principal',
      joined_at: new Date().toISOString(),
      institution: {
        id: 'demo-inst-1',
        name: 'Shree National Model Secondary School',
        code: 'SNMSS-01',
        province: 'Bagmati Province',
        district: 'Kathmandu',
        address: 'Thamel Marg, Kathmandu',
        email: 'info@shreenational.edu.np',
        phone: '+977-1-4200000',
        is_active: true,
      },
    },
  },
  'teacher@siksha.np': {
    profile: {
      id: 'demo-user-teacher',
      email: 'teacher@siksha.np',
      full_name: 'Ramesh Prasad Koirala',
      phone: '+977-9800000003',
      avatar_url: null,
      address: 'Bhaktapur, Nepal',
      date_of_birth: '1982-08-20',
      gender: 'male',
      primary_role: 'teacher',
      account_status: 'active',
      bio: 'Senior Mathematics & Science Faculty (Preview Mode)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    membership: {
      id: 'demo-mem-teacher',
      user_id: 'demo-user-teacher',
      institution_id: 'demo-inst-1',
      role_key: 'teacher',
      status: 'active',
      student_id_number: null,
      class_name: null,
      section_name: null,
      employee_id: 'EMP-105',
      qualifications: 'M.Sc Mathematics',
      subjects: ['Mathematics', 'Science'],
      employment_info: 'Senior Teacher',
      joined_at: new Date().toISOString(),
      institution: {
        id: 'demo-inst-1',
        name: 'Shree National Model Secondary School',
        code: 'SNMSS-01',
        province: 'Bagmati Province',
        district: 'Kathmandu',
        address: 'Thamel Marg, Kathmandu',
        email: 'info@shreenational.edu.np',
        phone: '+977-1-4200000',
        is_active: true,
      },
    },
  },
  'student@siksha.np': {
    profile: {
      id: 'demo-user-student',
      email: 'student@siksha.np',
      full_name: 'Aarav Shrestha',
      phone: '+977-9800000004',
      avatar_url: null,
      address: 'Kathmandu, Nepal',
      date_of_birth: '2010-03-15',
      gender: 'male',
      primary_role: 'student',
      account_status: 'active',
      bio: 'Grade 10 Secondary Student (Preview Mode)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    membership: {
      id: 'demo-mem-student',
      user_id: 'demo-user-student',
      institution_id: 'demo-inst-1',
      role_key: 'student',
      status: 'active',
      student_id_number: 'STD-2083-001',
      class_name: 'Grade 10',
      section_name: 'A',
      employee_id: null,
      qualifications: null,
      subjects: ['Mathematics', 'Science', 'English', 'Nepali'],
      employment_info: null,
      joined_at: new Date().toISOString(),
      institution: {
        id: 'demo-inst-1',
        name: 'Shree National Model Secondary School',
        code: 'SNMSS-01',
        province: 'Bagmati Province',
        district: 'Kathmandu',
        address: 'Thamel Marg, Kathmandu',
        email: 'info@shreenational.edu.np',
        phone: '+977-1-4200000',
        is_active: true,
      },
    },
  },
  'parent@siksha.np': {
    profile: {
      id: 'demo-user-parent',
      email: 'parent@siksha.np',
      full_name: 'Sunita Shrestha',
      phone: '+977-9800000005',
      avatar_url: null,
      address: 'Kathmandu, Nepal',
      date_of_birth: '1983-11-05',
      gender: 'female',
      primary_role: 'parent',
      account_status: 'active',
      bio: 'Parent / Guardian (Preview Mode)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    membership: {
      id: 'demo-mem-parent',
      user_id: 'demo-user-parent',
      institution_id: 'demo-inst-1',
      role_key: 'parent',
      status: 'active',
      student_id_number: null,
      class_name: null,
      section_name: null,
      employee_id: null,
      qualifications: null,
      subjects: [],
      employment_info: null,
      joined_at: new Date().toISOString(),
      institution: {
        id: 'demo-inst-1',
        name: 'Shree National Model Secondary School',
        code: 'SNMSS-01',
        province: 'Bagmati Province',
        district: 'Kathmandu',
        address: 'Thamel Marg, Kathmandu',
        email: 'info@shreenational.edu.np',
        phone: '+977-1-4200000',
        is_active: true,
      },
    },
  },
  'accountant@siksha.np': {
    profile: {
      id: 'demo-user-accountant',
      email: 'accountant@siksha.np',
      full_name: 'Bimal Kumar Thapa',
      phone: '+977-9800000006',
      avatar_url: null,
      address: 'Lalitpur, Nepal',
      date_of_birth: '1980-07-22',
      gender: 'male',
      primary_role: 'accountant',
      account_status: 'active',
      bio: 'Institutional Accountant (Preview Mode)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    membership: {
      id: 'demo-mem-accountant',
      user_id: 'demo-user-accountant',
      institution_id: 'demo-inst-1',
      role_key: 'accountant',
      status: 'active',
      student_id_number: null,
      class_name: null,
      section_name: null,
      employee_id: 'EMP-ACC-01',
      qualifications: 'BBS / CA Inter',
      subjects: ['Finance'],
      employment_info: 'Chief Accountant',
      joined_at: new Date().toISOString(),
      institution: {
        id: 'demo-inst-1',
        name: 'Shree National Model Secondary School',
        code: 'SNMSS-01',
        province: 'Bagmati Province',
        district: 'Kathmandu',
        address: 'Thamel Marg, Kathmandu',
        email: 'info@shreenational.edu.np',
        phone: '+977-1-4200000',
        is_active: true,
      },
    },
  },
};

const MOCK_STORAGE_KEY = 'siksha_preview_posts_v1';

export function getMockStoredItems<T>(key: string, defaultItems: T[]): T[] {
  if (typeof window === 'undefined') return defaultItems;
  try {
    const raw = localStorage.getItem(`${MOCK_STORAGE_KEY}_${key}`);
    if (!raw) return defaultItems;
    return JSON.parse(raw) as T[];
  } catch {
    return defaultItems;
  }
}

export function saveMockStoredItem<T>(key: string, item: T, defaultItems: T[]): T[] {
  if (typeof window === 'undefined') return defaultItems;
  try {
    const existing = getMockStoredItems(key, defaultItems);
    const updated = [item, ...existing];
    localStorage.setItem(`${MOCK_STORAGE_KEY}_${key}`, JSON.stringify(updated));
    return updated;
  } catch {
    return defaultItems;
  }
}
