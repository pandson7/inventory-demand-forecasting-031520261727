import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

export default function SalesChart({ sales, forecasts }) {
  // Merge sales and forecast into one dataset
  const salesMap = {};
  (sales || []).forEach(s => {
    salesMap[s.salesDate] = { date: s.salesDate, actual: s.quantitySold };
  });

  const forecastMap = {};
  (forecasts || []).forEach(f => {
    forecastMap[f.forecastDate] = { date: f.forecastDate, forecast: f.predictedDemand, seasonalFactor: f.seasonalFactor };
  });

  // Combine and sort
  const allDates = [...new Set([...Object.keys(salesMap), ...Object.keys(forecastMap)])].sort();
  const data = allDates.map(d => ({
    date: d,
    actual: salesMap[d]?.actual || null,
    forecast: forecastMap[d]?.forecast || null,
    seasonalFactor: forecastMap[d]?.seasonalFactor || null,
  }));

  // Find today's date for reference line
  const today = new Date().toISOString().split('T')[0];

  // Seasonal annotations
  const seasonalDates = data.filter(d => d.seasonalFactor && d.seasonalFactor !== 'normal');

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: '#1a1f4e', border: '1px solid #2a3070', borderRadius: 8, padding: 10, color: '#e0e0e0', fontSize: 13 }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color }}>
            {p.name}: {p.value} units
          </div>
        ))}
        {seasonalDates.find(s => s.date === label) && (
          <div style={{ color: '#ffd740', marginTop: 4, fontSize: 11 }}>
            🏷️ {seasonalDates.find(s => s.date === label).seasonalFactor}
          </div>
        )}
      </div>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1a1f4e" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#6b7394', fontSize: 11 }}
          tickFormatter={v => v.slice(5)}
          interval={Math.floor(data.length / 10)}
        />
        <YAxis tick={{ fill: '#6b7394', fontSize: 11 }} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ color: '#8892b0', fontSize: 13 }} />
        <ReferenceLine x={today} stroke="#ffd740" strokeDasharray="5 5" label={{ value: 'Today', fill: '#ffd740', fontSize: 11 }} />
        <Line type="monotone" dataKey="actual" stroke="#00d4ff" strokeWidth={2} dot={{ r: 3 }} name="Actual Sales" connectNulls={false} />
        <Line type="monotone" dataKey="forecast" stroke="#ff6b6b" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} name="Forecast" connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
