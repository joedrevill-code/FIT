'use client';
import { useId, useState } from 'react';
import { Activity, ChartNoAxesColumnIncreasing } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useReducedMotion } from 'framer-motion';
import { Empty, Panel, SectionTitle } from '@/components/ui';
import { dateLabel, localDate, metricKeys, metrics, offsetDate, type Metric } from '@/lib/utils/fitness';
import type { Health } from '@/types';
export function ProgressChart({ records, extended = false }: { records: Health[]; extended?: boolean }) {
  const [metric, setMetric] = useState<Metric>('weight');
  const [range, setRange] = useState(7);
  const [chartType, setChartType] = useState('area');
  const reduce = useReducedMotion();
  const gradient = useId().replaceAll(':', '');
  const now = new Date();
  const points = Array.from({ length: range === 1 ? 1 : range }, (_, index) => {
    const day = offsetDate(now, index - range + 1);
    const date = localDate(day);
    const record = records.find(item => item.date === date);
    return { label: range === 7 ? day.toLocaleDateString('en', { weekday: 'short' }) : dateLabel(date), date: dateLabel(date), value: record?.[metric] ?? null };
  });
  const hasData = points.some(point => point.value !== null);
  const grid = <CartesianGrid vertical={false} stroke="#30343a" strokeDasharray="4 5"/>;
  const x = <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={11} fontSize={12} stroke="#9ca3af" minTickGap={12}/>;
  const y = <YAxis domain={['auto', 'auto']} tickLine={false} axisLine={false} width={49} fontSize={12} stroke="#9ca3af"/>;
  const tooltip = <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ''} formatter={value => [`${value} ${metrics[metric].unit}`, metrics[metric].label]} contentStyle={{ background: '#1c1f23', border: '1px solid #383e45', borderRadius: 10, color: '#fff' }} itemStyle={{ color: '#a3f635' }}/>;
  return <Panel className="chart-panel">
    <SectionTitle icon={<ChartNoAxesColumnIncreasing size={22}/>} end={<select className="compact-select" aria-label="Progress time frame" value={range} onChange={event => setRange(Number(event.target.value))}><option value={1}>Today</option><option value={7}>This week</option><option value={30}>Last 30 days</option></select>}>Progress Overview</SectionTitle>
    <div className="chart-options"><div className="tabs" aria-label="Health metric">{metricKeys.map(key => <button key={key} className={key === metric ? 'selected' : ''} aria-pressed={key === metric} onClick={() => setMetric(key)}>{({ weight: 'Weight', caloriesBurned: 'Calories', steps: 'Steps', heartRate: 'Heart rate' })[key]}</button>)}</div>{extended && <select className="compact-select" aria-label="Chart type" value={chartType} onChange={event => setChartType(event.target.value)}><option value="area">Area chart</option><option value="line">Line chart</option><option value="bar">Bar chart</option></select>}</div>
    <div className="chart-body">
      <ResponsiveContainer width="100%" height="100%">
        {chartType === 'bar' ? <BarChart data={points} margin={{ right: 10 }}>{grid}{x}{y}{tooltip}<Bar dataKey="value" fill="#a3f635" radius={[5, 5, 0, 0]} isAnimationActive={!reduce}/></BarChart> :
          chartType === 'line' ? <LineChart data={points} margin={{ right: 10, top: 6 }}>{grid}{x}{y}{tooltip}<Line type="monotone" dataKey="value" stroke="#a3f635" strokeWidth={3} connectNulls dot={{ r: 4, fill: '#a3f635', strokeWidth: 0 }} isAnimationActive={!reduce}/></LineChart> :
          <AreaChart data={points} margin={{ right: 10, top: 6 }}><defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a3f635" stopOpacity={.35}/><stop offset="100%" stopColor="#a3f635" stopOpacity={.02}/></linearGradient></defs>{grid}{x}{y}{tooltip}<Area type="monotone" dataKey="value" stroke="#a3f635" strokeWidth={3} fill={`url(#${gradient})`} connectNulls dot={{ r: 4, fill: '#a3f635', strokeWidth: 0 }} activeDot={{ r: 6 }} isAnimationActive={!reduce}/></AreaChart>}
      </ResponsiveContainer>
      {!hasData && <div className="chart-empty"><Empty><Activity size={20}/>No {metric === 'weight' ? 'weight' : metrics[metric].label.toLowerCase()} records for this period</Empty></div>}
    </div>
  </Panel>;
}
