import { useState } from 'react';
import { api } from './api';
import { SLOTS } from './constants';
import { todayString } from './utils';
import { validateReading } from './validation';

// The parent gives this component a `key`, so it starts fresh
// whenever we switch between "add" and "edit a specific reading".
export default function ReadingForm({
  date,
  onDateChange,
  editingReading,
  onSaved,
  onCancelEdit,
}) {
  const [slot, setSlot] = useState(editingReading ? editingReading.slot : '');
  const [value, setValue] = useState(editingReading ? String(editingReading.value) : '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    const message = validateReading({ date, slot, value });
    if (message) {
      setError(message);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const body = { date, slot, value: Number(value.trim()) };
      if (editingReading) {
        await api(`/readings/${editingReading.id}`, { method: 'PUT', body });
      } else {
        await api('/readings', { method: 'POST', body });
        setSlot('');
        setValue('');
      }
      onSaved(editingReading ? 'Reading updated.' : 'Reading added.');
    } catch (err) {
      setError(err.message); // e.g. "You already have a Morning reading for this date."
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            type="date"
            value={date}
            max={todayString()}
            onChange={(e) => onDateChange(e.target.value)}
            disabled={Boolean(editingReading)}
          />
        </div>

        <div className="field">
          <label htmlFor="reading-slot">Time slot</label>
          <select id="reading-slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
            <option value="">Select a slot</option>
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="reading-value">Glucose (mg/dl)</label>
          <input
            id="reading-value"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 105"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : editingReading ? 'Save changes' : 'Add reading'}
        </button>
        {editingReading && (
          <button type="button" className="btn" onClick={onCancelEdit}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}