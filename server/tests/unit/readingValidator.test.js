const { validateReadingInput } = require('../../src/validators/readingValidator');

const TODAY = '2026-10-15';
const valid = { date: '2026-10-15', slot: 'morning', value: 100 };

describe('validateReadingInput', () => {
  test('accepts a valid reading', () => {
    expect(validateReadingInput(valid, TODAY)).toEqual({
      data: { date: '2026-10-15', slot: 'morning', value: 100 },
    });
  });

  test.each([40, 600])('accepts the boundary value %p', (value) => {
    expect(validateReadingInput({ ...valid, value }, TODAY).error).toBeUndefined();
  });

  test('accepts a whole number sent as a string and converts it', () => {
    expect(validateReadingInput({ ...valid, value: '120' }, TODAY).data.value).toBe(120);
  });

  test.each([undefined, null, '', '   '])('requires a value (%p)', (value) => {
    expect(validateReadingInput({ ...valid, value }, TODAY).error).toBe(
      'Please enter a glucose value.'
    );
  });

  test.each([39, 601, 12.5, 'abc', '1e2', -5])('rejects invalid value %p', (value) => {
    expect(validateReadingInput({ ...valid, value }, TODAY).error).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
  });

  test('rejects a future date', () => {
    expect(validateReadingInput({ ...valid, date: '2026-10-16' }, TODAY).error).toBe(
      'Date cannot be in the future.'
    );
  });

  test('accepts today and past dates', () => {
    expect(validateReadingInput({ ...valid, date: '2026-10-15' }, TODAY).error).toBeUndefined();
    expect(validateReadingInput({ ...valid, date: '2020-01-01' }, TODAY).error).toBeUndefined();
  });

  test.each(['2026-02-30', '15-10-2026', '', undefined])('rejects invalid date %p', (date) => {
    expect(validateReadingInput({ ...valid, date }, TODAY).error).toBe(
      'Please select a valid date.'
    );
  });

  test('rejects an unknown slot', () => {
    expect(validateReadingInput({ ...valid, slot: 'midnight' }, TODAY).error).toBe(
      'Please select a time slot.'
    );
  });
});