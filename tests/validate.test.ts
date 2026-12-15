import { describe, expect, it } from 'vitest';
import {
  normalizeEmail, normalizePhone, validateRegistration, type RegistrationData,
} from '../src/lib/validate';

const regions = ['chui', 'bishkek'];
const valid: RegistrationData = {
  lastName: 'Асанов', firstName: 'Бакыт', patronymic: '', grade: '9', region: 'chui',
  district: 'Сокулукский район', school: 'Школа №1', email: ' Bakyt@Mail.kg ', phone: '+996 555 123 456',
  mentor: '', parentName: 'Асанова Айгуль', parentPhone: '0700 111 222',
  consent: true, consentPublish: false, consentPhoto: false, website: '', lang: 'ru',
};

describe('normalizePhone', () => {
  it.each([
    ['+996 555 123 456', '+996555123456'],
    ['996555123456', '+996555123456'],
    ['0555 12-34-56', '+996555123456'],
    ['555123456', '+996555123456'],
    ['(0555) 123 456', '+996555123456'],
  ])('%s → %s', (input, out) => {
    expect(normalizePhone(input)).toBe(out);
  });
  it.each(['+99655512345', '+7 999 123 45 67', 'abc', ''])('rejects %s', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Bakyt@Mail.KG ')).toBe('bakyt@mail.kg');
  });
});

describe('validateRegistration', () => {
  it('accepts a valid form (patronymic and mentor optional)', () => {
    expect(validateRegistration(valid, regions)).toEqual({});
  });
  it('requires names, district and school', () => {
    const e = validateRegistration({ ...valid, lastName: ' ', firstName: '', district: '', school: '' }, regions);
    expect(e).toEqual({ lastName: 'required', firstName: 'required', district: 'required', school: 'required' });
  });
  it('requires grade and rejects grades outside 7–11', () => {
    expect(validateRegistration({ ...valid, grade: '' }, regions).grade).toBe('required');
    expect(validateRegistration({ ...valid, grade: '6' }, regions).grade).toBe('choice');
    expect(validateRegistration({ ...valid, grade: '11' }, regions).grade).toBeUndefined();
  });
  it('requires a known region', () => {
    expect(validateRegistration({ ...valid, region: '' }, regions).region).toBe('required');
    expect(validateRegistration({ ...valid, region: 'moscow' }, regions).region).toBe('choice');
  });
  it('checks email format', () => {
    expect(validateRegistration({ ...valid, email: '' }, regions).email).toBe('required');
    expect(validateRegistration({ ...valid, email: 'bakyt@mail' }, regions).email).toBe('email');
  });
  it('checks phone format', () => {
    expect(validateRegistration({ ...valid, phone: '' }, regions).phone).toBe('required');
    expect(validateRegistration({ ...valid, phone: '12345' }, regions).phone).toBe('phone');
  });
  it('requires a parent name and a valid parent phone', () => {
    const e = validateRegistration({ ...valid, parentName: ' ', parentPhone: '' }, regions);
    expect(e).toEqual({ parentName: 'required', parentPhone: 'required' });
    expect(validateRegistration({ ...valid, parentPhone: '123' }, regions).parentPhone).toBe('phone');
  });
  it('treats publication and photo consent as optional', () => {
    expect(validateRegistration({ ...valid, consentPublish: false, consentPhoto: false }, regions)).toEqual({});
  });
  it('requires consent', () => {
    expect(validateRegistration({ ...valid, consent: false }, regions).consent).toBe('required');
  });
  it('lists errors in form field order', () => {
    const e = validateRegistration({ ...valid, consent: false, lastName: '', email: 'x' }, regions);
    expect(Object.keys(e)).toEqual(['lastName', 'email', 'consent']);
  });
});
