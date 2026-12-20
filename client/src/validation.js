import { MAX_VALUE, MIN_VALUE } from './constants';
import { todayString } from './utils';

// Returns an error message, or '' when the input is valid
export function validateReading({ date, slot, value }, today = todayString()) {
  if (!date) return 'Please select a valid date.';
  if (date > today) return 'Date cannot be in the future.';
  if (!slot) return 'Please select a time slot.';

  const text = String(value).trim();
  if (text === '') return 'Please enter a glucose value.';
  if (!/^\d+$/.test(text) || Number(text) < MIN_VALUE || Number(text) > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }
  return '';
}