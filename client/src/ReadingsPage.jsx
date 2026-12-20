import { useEffect, useState } from 'react';
import { api } from './api';
import { MAX_READINGS_PER_DAY, SLOTS, SLOT_LABELS } from './constants';
import ReadingForm from './ReadingForm';
import { formatDate, todayString } from './utils';

export default function ReadingsPage() {
  const [date, setDate] = useState(todayString());
  const [editing, setEditing] = useState(null); // the reading being edited, or null
  const [banner, setBanner] = useState(null); // { kind: 'success' | 'error', text }
  const [reloadCount, setReloadCount] = useState(0);
  // Remember which date the loaded readings belong to, so "loading" can be derived
  const [result, setResult] = useState({ date: null, readings: [], error: '' });

  const dateIsAllowed = Boolean(date) && date <= todayString();
  const loading = dateIsAllowed && result.date !== date;

  useEffect(() => {
    if (!dateIsAllowed) return;
    let ignore = false;

    api(`/readings?date=${date}`)
      .then((data) => {
        if (!ignore) setResult({ date, readings: data.readings, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ date, readings: [], error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [date, dateIsAllowed, reloadCount]);

  function handleDateChange(newDate) {
    setBanner(null);
    setDate(newDate);
  }

  function handleSaved(message) {
    setBanner({ kind: 'success', text: message });
    setEditing(null);
    setReloadCount((n) => n + 1);
  }

  function handleEdit(reading) {
    setBanner(null);
    setEditing(reading);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(reading) {
    const label = SLOT_LABELS[reading.slot];
    if (!window.confirm(`Delete the ${label} reading (${reading.value} mg/dl)?`)) return;

    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      if (editing && editing.id === reading.id) setEditing(null);
      setBanner({ kind: 'success', text: 'Reading deleted.' });
      setReloadCount((n) => n + 1);
    } catch (err) {
      setBanner({ kind: 'error', text: err.message });
    }
  }

  return (
    <>
      <section className="card section">
        <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
        <ReadingForm
          key={editing ? editing.id : 'new'}
          date={date}
          onDateChange={handleDateChange}
          editingReading={editing}
          onSaved={handleSaved}
          onCancelEdit={() => setEditing(null)}
        />
      </section>

      <section className="card section">
        <h2>{dateIsAllowed ? `Readings for ${formatDate(date)}` : 'Readings'}</h2>

        {banner && (
          <div className={banner.kind === 'success' ? 'success' : 'error'} role="status">
            {banner.text}
          </div>
        )}

        {!dateIsAllowed ? (
          <p className="muted">Pick today or an earlier date to see readings.</p>
        ) : loading ? (
          <p className="muted">Loading readings...</p>
        ) : result.error ? (
          <div className="error" role="alert">
            {result.error}
          </div>
        ) : (
          <>
            <p className="muted">
              {result.readings.length} of {MAX_READINGS_PER_DAY} readings recorded
            </p>
            <ul className="slot-list">
              {SLOTS.map((slot) => {
                const reading = result.readings.find((r) => r.slot === slot.value);
                const isEditing = editing && reading && editing.id === reading.id;
                return (
                  <li key={slot.value} className={`slot-row${isEditing ? ' editing' : ''}`}>
                    <span className="slot-name">{slot.label}</span>
                    {reading ? (
                      <>
                        <span className="slot-value">
                          {reading.value} <small>mg/dl</small>
                        </span>
                        <span className="row-actions">
                          <button type="button" className="btn btn-small" onClick={() => handleEdit(reading)}>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleDelete(reading)}
                          >
                            Delete
                          </button>
                        </span>
                      </>
                    ) : (
                      <span className="muted">Not recorded</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </>
  );
}