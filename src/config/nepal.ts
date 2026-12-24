// Module imports and dependencies.
import type { InstitutionType } from '../types';

/**
 * Nepal federal province options with English and Nepali labels and common districts.
 */
export interface ProvinceOption {
  value: string;
  labelEn: string;
  labelNe: string;
  districts: string[];
}

/**
 * Module constant for nepal provinces.
 */
export const NEPAL_PROVINCES: ProvinceOption[] = [
  {
    value: 'Koshi',
    labelEn: 'Koshi Province',
    labelNe: 'कोशी प्रदेश',
    districts: ['Morang', 'Sunsari', 'Jhapa', 'Ilam', 'Dhankuta', 'Udayapur', 'Bhojpur', 'Terhathum', 'Khotang', 'Okhaldhunga', 'Panchthar', 'Sankhuwasabha', 'Solukhumbu', 'Taplejung'],
  },
  {
    value: 'Madhesh',
    labelEn: 'Madhesh Province',
    labelNe: 'मधेश प्रदेश',
    districts: ['Dhanusha', 'Parsa', 'Bara', 'Rautahat', 'Sarlahi', 'Mahottari', 'Siraha', 'Saptari'],
  },
  {
    value: 'Bagmati',
    labelEn: 'Bagmati Province',
    labelNe: 'बागमती प्रदेश',
    districts: ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Chitwan', 'Makwanpur', 'Kavrepalanchok', 'Nuwakot', 'Dhading', 'Sindhupalchok', 'Dolakha', 'Ramechhap', 'Sindhuli', 'Rasuwa'],
  },
  {
    value: 'Gandaki',
    labelEn: 'Gandaki Province',
    labelNe: 'गण्डकी प्रदेश',
    districts: ['Kaski', 'Tanahun', 'Syangja', 'Gorkha', 'Lamjung', 'Nawalpur', 'Baglung', 'Parbat', 'Myagdi', 'Mustang', 'Manang'],
  },
  {
    value: 'Lumbini',
    labelEn: 'Lumbini Province',
    labelNe: 'लुम्बिनी प्रदेश',
    districts: ['Rupandehi', 'Dang', 'Banke', 'Bardiya', 'Kapilvastu', 'Palpa', 'Nawalparasi West', 'Gulmi', 'Arghakhanchi', 'Pyuthan', 'Rolpa', 'Eastern Rukum'],
  },
  {
    value: 'Karnali',
    labelEn: 'Karnali Province',
    labelNe: 'कर्णाली प्रदेश',
    districts: ['Surkhet', 'Dailekh', 'Jumla', 'Kalikot', 'Jajarkot', 'Salyan', 'Western Rukum', 'Dolpa', 'Mugu', 'Humla'],
  },
  {
    value: 'Sudurpashchim',
    labelEn: 'Sudurpashchim Province',
    labelNe: 'सुदूरपश्चिम प्रदेश',
    districts: ['Kailali', 'Kanchanpur', 'Dadeldhura', 'Doti', 'Achham', 'Baitadi', 'Bajhang', 'Bajura', 'Darchula'],
  },
];

/**
 * Canonical educational institution types in Nepal.
 */
export const INSTITUTION_TYPE_OPTIONS: {
  value: InstitutionType;
  labelEn: string;
  labelNe: string;
}[] = [
  { value: 'school', labelEn: 'Basic / Secondary School', labelNe: 'आधारभूत / माध्यमिक विद्यालय' },
  { value: 'higher_secondary', labelEn: 'Higher Secondary (+2)', labelNe: 'उच्च माध्यमिक (+२)' },
  { value: 'college', labelEn: 'College', labelNe: 'कलेज' },
  { value: 'campus', labelEn: 'Community Campus', labelNe: 'सामुदायिक क्याम्पस' },
  { value: 'technical', labelEn: 'Technical / Vocational Institute', labelNe: 'प्राविधिक / व्यावसायिक शिक्षालय' },
  { value: 'university', labelEn: 'University Faculty', labelNe: 'विश्वविद्यालय संकाय' },
];

/**
 * Returns districts associated with a given province value.
 */
export function getDistrictsForProvince(province: string): string[] {
  const match = NEPAL_PROVINCES.find((p) => p.value === province);
  return match ? match.districts : NEPAL_PROVINCES[2].districts;
}

/**
 * Returns localized label for a Nepal province value.
 */
export function getProvinceLabel(province: string, language: 'en' | 'ne'): string {
  const match = NEPAL_PROVINCES.find((p) => p.value === province);
  if (!match) return province;
  return language === 'ne' ? match.labelNe : match.labelEn;
}

/**
 * Returns localized label for an institution type key.
 */
export function getInstitutionTypeLabel(type: string, language: 'en' | 'ne'): string {
  const match = INSTITUTION_TYPE_OPTIONS.find((item) => item.value === type);
  if (!match) return type;
  return language === 'ne' ? match.labelNe : match.labelEn;
}
