import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from './api';
import { SLOTS } from './constants';
import { formatDate } from './utils';

const SLOT_COLORS = {
  morning: '#2563eb',
  after_breakfast: '#dc2626',
  after_lunch: '#16a34a',
  after_dinner: '#9333ea',
};

// A month can have up to 124 readings and the API returns at most 100 per page,
// so keep asking for pages until we have them all.
async function fetchAllReadings(from, to) {
  const all = [];
  let page = 1;
  let totalPages = 1;
  do {
    const data = await api(`/readings?from=${from}&to=${to}&page=${page}&limit=100`);
    all.push(...data.readings);
    totalPages = data.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);
  return all;
}

// One row per day from the 1st to the end date, with a column per slot
function buildChartData(readings, to) {
  const prefix = to.slice(0, 7); // 'YYYY-MM'
  const lastDay = Number(to.slice(8, 10));

  const rows = [];
  for (let day = 1; day <= lastDay; day += 1) {
    rows.push({ date: `${prefix}-${String(day).padStart(2, '0')}` });
  }
  const byDate = new Map(rows.map((row) => [row.date, row]));

  for (const reading of readings) {
    const row = byDate.get(reading.date);
    if (row) row[reading.slot] = reading.value;
  }
  return rows;
}

export default function MonthChart({ from, to }) {
  const key = `${from}|${to}`;
  // Remember which range the loaded data belongs to, so "loading" can be derived
  const [result, setResult] = useState({ key: null, data: [], error: '' });
  const loading = result.key !== key;

  useEffect(() => {
    let ignore = false;

    fetchAllReadings(from, to)
      .then((readings) => {
        if (!ignore) setResult({ key, data: buildChartData(readings, to), error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ key, data: [], error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [from, to, key]);

  if (loading) return <p className="muted">Loading chart...</p>;
  if (result.error) {
    return (
      <div className="error" role="alert">
        {result.error}
      </div>
    );
  }

  return (
    <div
      className="chart-box"
      role="img"
      aria-label="Line chart of glucose readings by day for the month, one line per time slot"
    >
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={result.data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => Number(d.slice(8))}
            minTickGap={8}
          />
          <YAxis
            allowDecimals={false}
            label={{ value: 'mg/dl', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            labelFormatter={(d) => formatDate(d)}
            formatter={(value) => `${value} mg/dl`}
          />
          <Legend />
          {SLOTS.map((slot) => (
            <Line
              key={slot.value}
              type="monotone"
              dataKey={slot.value}
              name={slot.label}
              stroke={SLOT_COLORS[slot.value]}
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}