import { describe, expect, it } from 'vitest';
import { initials } from '../src/lib/text';

describe('initials', () => {
  it('takes the first letters of the first two words', () => {
    expect(initials('Абдирашитов Адилет Омурбекович')).toBe('АА');
    expect(initials('  жолдошева   гульнур ')).toBe('ЖГ');
  });
  it('handles a single word', () => {
    expect(initials('Барсбек')).toBe('Б');
  });
});
