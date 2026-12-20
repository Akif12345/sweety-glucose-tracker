import { useEffect, useState } from 'react';
import MonthChart from './MonthChart';
import { api } from './api';
import { formatRange, todayString } from './utils';

function Stat({ label, value, unit }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {unit && <small className="muted">{unit}</small>}
    </div>
  );
}

function ReportCard({ title, report, children }) {
  return (
    <section className="card section">
      <div className="report-header">
        <h2>{title}</h2>
        <span className="muted">{formatRange(report.from, report.to)}</span>
      </div>

      {report.count === 0 ? (
        <div className="empty-state">
          <p>
            <strong>No readings for this period yet.</strong>
          </p>
          <p className="muted">Add readings on the Readings tab and they will show up here.</p>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <Stat label="Highest" value={report.highest} unit="mg/dl" />
            <Stat label="Lowest" value={report.lowest} unit="mg/dl" />
            <Stat label="Average" value={report.average.toFixed(1)} unit="mg/dl" />
            <Stat label="Readings" value={report.count} />
          </div>
          {children}
        </>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const [date, setDate] = useState(todayString());
  // Remember which date the loaded reports belong to, so "loading" can be derived
  const [result, setResult] = useState({ date: null, reports: null, error: '' });

  const today = todayString();
  let dateError = '';
  if (!date) dateError = 'Please select a valid date.';
  else if (date > today) dateError = 'Date cannot be in the future.';

  const dateIsAllowed = !dateError;
  const loading = dateIsAllowed && result.date !== date;

  useEffect(() => {
    if (!dateIsAllowed) return;
    let ignore = false;

    Promise.all([
      api(`/reports/daily?date=${date}`),
      api(`/reports/month-to-date?date=${date}`),
      api(`/reports/monthly?date=${date}`),
    ])
      .then(([daily, monthToDate, monthly]) => {
        if (ignore) return;
        setResult({
          date,
          reports: {
            daily: daily.report,
            monthToDate: monthToDate.report,
            monthly: monthly.report,
          },
          error: '',
        });
      })
      .catch((err) => {
        if (!ignore) setResult({ date, reports: null, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [date, dateIsAllowed]);

  const { reports } = result;

  return (
    <>
      <section className="card section">
        <h2>Reports</h2>
        <div className="field report-date">
          <label htmlFor="report-date">Report date</label>
          <input
            id="report-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <p className="muted">
          Daily covers this date, month-to-date runs from the 1st of the month up to this date,
          and monthly covers the whole previous month.
        </p>
        {dateError && (
          <div className="error" role="alert">
            {dateError}
          </div>
        )}
      </section>

      {dateIsAllowed && loading && <p className="center-message">Loading reports...</p>}

      {dateIsAllowed && !loading && result.error && (
        <div className="error" role="alert">
          {result.error}
        </div>
      )}

      {dateIsAllowed && !loading && !result.error && reports && (
        <>
          <ReportCard title="Daily report" report={reports.daily}>
            <h3 className="subheading">Readings</h3>
            <ul className="slot-list">
              {reports.daily.readings.map((r) => (
                <li key={r.id} className="slot-row">
                  <span className="slot-name">{r.label}</span>
                  <span className="slot-value">
                    {r.value} <small>mg/dl</small>
                  </span>
                </li>
              ))}
            </ul>
          </ReportCard>

          <ReportCard title="Month-to-date report" report={reports.monthToDate}>
          <h3 className="subheading">Readings this month</h3>
          <MonthChart from={reports.monthToDate.from} to={reports.monthToDate.to} />
          </ReportCard>
          <ReportCard title="Monthly report (previous month)" report={reports.monthly} />
        </>
      )}
    </>
  );
}