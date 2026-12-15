export interface RegistrationData {
  lastName: string;
  firstName: string;
  patronymic: string;
  grade: string;
  region: string;
  district: string;
  school: string;
  email: string;
  phone: string;
  mentor: string;
  parentName: string;
  parentPhone: string;
  consent: boolean;
  consentPublish: boolean;
  consentPhoto: boolean;
  website: string;
  lang: string;
}

export type ErrorCode = 'required' | 'email' | 'phone' | 'choice';
export type FieldErrors = Partial<Record<keyof RegistrationData, ErrorCode>>;

export const GRADES: readonly string[] = ['7', '8', '9', '10', '11'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(v: string): string {
  return v.trim().toLowerCase();
}

export function normalizePhone(v: string): string | null {
  const compact = v.replace(/[\s()-]/g, '');
  const m = /^(?:\+?996|0)?(\d{9})$/.exec(compact);
  return m ? `+996${m[1]}` : null;
}

export function validateRegistration(d: RegistrationData, regionIds: string[]): FieldErrors {
  const e: FieldErrors = {};
  const blank = (v: string) => v.trim() === '';

  if (blank(d.lastName)) e.lastName = 'required';
  if (blank(d.firstName)) e.firstName = 'required';
  if (blank(d.grade)) e.grade = 'required';
  else if (!GRADES.includes(d.grade)) e.grade = 'choice';
  if (blank(d.region)) e.region = 'required';
  else if (!regionIds.includes(d.region)) e.region = 'choice';
  if (blank(d.district)) e.district = 'required';
  if (blank(d.school)) e.school = 'required';
  if (blank(d.email)) e.email = 'required';
  else if (!EMAIL_RE.test(normalizeEmail(d.email))) e.email = 'email';
  if (blank(d.phone)) e.phone = 'required';
  else if (normalizePhone(d.phone) === null) e.phone = 'phone';
  if (blank(d.parentName)) e.parentName = 'required';
  if (blank(d.parentPhone)) e.parentPhone = 'required';
  else if (normalizePhone(d.parentPhone) === null) e.parentPhone = 'phone';
  if (!d.consent) e.consent = 'required';

  return e;
}
