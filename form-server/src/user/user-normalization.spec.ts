import {
  matchesUserSearch,
  normalizePassportNumber,
  normalizeUserPayload,
} from './user-normalization';

describe('user normalization helpers', () => {
  it('formats passport number as XXXX XXXXXX', () => {
    expect(normalizePassportNumber('12 34 567890')).toBe('1234 567890');
    expect(normalizePassportNumber('1234567890')).toBe('1234 567890');
  });

  it('normalizes optional empty values to null', () => {
    expect(
      normalizeUserPayload({
        fullname: ' Иванов Иван ',
        address: '',
        passportNumber: '1234567890',
      }),
    ).toEqual({
      fullname: 'Иванов Иван',
      address: null,
      passportNumber: '1234 567890',
    });
  });

  it('matches phone search regardless of +7 or 8 prefix', () => {
    const user = {
      fullname: 'Иванов Иван Иванович',
      birthday: '1999-01-10',
      phone: '+7 (999) 123-45-67',
      passportNumber: '1234 567890',
      inn: '123456789012',
      snils: '123-456-789 00',
      sps: '7777-1111',
      email: 'ivanov@example.com',
    };

    expect(matchesUserSearch(user, 'phone', '8999123')).toBe(true);
    expect(matchesUserSearch(user, 'phone', '+7999')).toBe(true);
    expect(matchesUserSearch(user, 'passportNumber', '4567')).toBe(true);
    expect(matchesUserSearch(user, 'fullname', 'иванов')).toBe(true);
  });
});
