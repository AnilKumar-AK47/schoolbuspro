import { formatClassName } from '../lib/utils';

describe('formatClassName', () => {
  test('should format junior inter correctly', () => {
    expect(formatClassName('junior inter')).toBe('Jr. Inter');
  });

  test('should format senior inter correctly', () => {
    expect(formatClassName('senior inter')).toBe('Sr. Inter');
  });

  test('should format other classes correctly', () => {
    expect(formatClassName('class 1')).toBe('Class 1');
    expect(formatClassName('class 2')).toBe('Class 2');
    expect(formatClassName('lkg')).toBe('Lkg');
    expect(formatClassName('ukg')).toBe('Ukg');
    expect(formatClassName('play class')).toBe('Play class');
  });

  test('should handle empty string', () => {
    expect(formatClassName('')).toBe('');
  });
});
