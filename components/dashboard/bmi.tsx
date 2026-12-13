'use client';
import { useRef, useState } from 'react';
import { Calculator, Info, Trash2 } from 'lucide-react';
import { useProfile } from '@/components/layout/shell';
import { DeleteDialog, Empty, Feedback, Panel, SectionTitle, Skeleton, formValues, useSubmit } from '@/components/ui';
import { calculateBmi, errorMessage } from '@/lib/utils/fitness';
import { newRecordId, removeRecord, saveBmi } from '@/services/firestore';
import { useRecords } from '@/hooks/use-data';
import type { Bmi } from '@/types';
const classifications = ['Underweight', 'Normal weight', 'Overweight', 'Obesity'];
const explanations = ['Below the standard adult reference range.', 'Within the standard adult reference range.', 'Above the standard adult reference range.', 'Within the highest standard adult BMI classification.'];
export function BmiCalculator({ compact = false, weight: recentWeight }: { compact?: boolean; weight?: number | null }) {
  const profile = useProfile();
  const [weight, setWeight] = useState(String(recentWeight ?? profile.currentWeight ?? ''));
  const [height, setHeight] = useState(String(profile.height ?? ''));
  const [result, setResult] = useState<Bmi | null>(null);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const id = useRef('');
  const status = useSubmit();
  const category = result ? classifications.indexOf(result.classification) : -1;
  return <Panel className="bmi-panel">
    <SectionTitle icon={<Calculator size={21}/>}>BMI Calculator</SectionTitle>
    <form className="form-stack" onSubmit={event => {
      const data = formValues(event);
      setMessage('');
      try {
        setResult(calculateBmi(Number(data.get('weight')), Number(data.get('height'))));
        id.current = newRecordId(profile.uid, 'bmiHistory');
        setSaved(false);
      } catch (error) { setResult(null); setMessage(errorMessage(error)); }
    }}>
      <div className="form-grid">
        <label>Weight (kg)<input name="weight" type="number" min=".1" max="700" step="any" required value={weight} onChange={event => setWeight(event.target.value)} placeholder="e.g. 68.5"/></label>
        <label>Height (cm)<input name="height" type="number" min=".1" max="300" step="any" required value={height} onChange={event => setHeight(event.target.value)} placeholder="e.g. 175"/></label>
      </div>
      <div className="actions"><button className="button primary grow">Calculate BMI</button>{!compact && <button className="button secondary" type="button" onClick={() => { setHeight(''); setWeight(''); setResult(null); setMessage(''); }}>Reset</button>}</div>
    </form>
    <Feedback message={message}/>
    <div className={`bmi-result bmi-category-${category}`} aria-live="polite"><div className="bmi-top"><span>Your BMI</span><span title="BMI is a general adult screening metric."><Info size={17}/></span></div><div className="bmi-value"><strong>{result ? result.bmi.toFixed(1) : '—'}</strong><span className="badge">{result ? result.classification : 'Awaiting calculation'}</span></div></div>
    {!compact && <>
      <div className="bmi-scale" aria-label="Adult BMI classification ranges">{classifications.map((name, index) => <div key={name} className={`scale-segment bmi-category-${index} ${category === index ? 'current' : ''}`}><div/><span>{name}</span><small>{['< 18.5', '18.5–24.9', '25–29.9', '≥ 30'][index]}</small></div>)}</div>
      {result && <div className="form-stack"><p className="muted">{explanations[category]}</p><button className="button primary" disabled={status.busy || saved} onClick={() => status.run(async () => { await saveBmi(profile.uid, result, id.current); setSaved(true); }, 'BMI result saved.')}>{saved ? 'Result saved' : 'Save result'}</button><Feedback {...status}/></div>}
      <p className="muted bmi-disclaimer">BMI is a general adult screening metric. It does not provide a medical diagnosis or directly measure body composition.</p>
    </>}
  </Panel>;
}
export function BmiPage() {
  const profile = useProfile();
  const history = useRecords(profile.uid, 'bmiHistory');
  const [deleting, setDeleting] = useState('');
  const items = [...history.items].sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  return <div className="detail-grid"><BmiCalculator/><Panel><SectionTitle>BMI History</SectionTitle><Feedback message={history.error}/>{history.loading ? <Skeleton/> : !items.length ? <Empty>No saved BMI results yet.</Empty> : <div className="list">{items.map((item, index) => {
    const older = items[index + 1];
    const change = older ? Math.round((item.bmi - older.bmi) * 10) / 10 : null;
    return <div className="list-row" key={item.id}><div><strong>{item.bmi.toFixed(1)} · {item.classification}</strong><p>{item.createdAt?.toDate().toLocaleDateString()} · {item.weight} kg · {item.height} cm{change !== null && ` · ${change >= 0 ? '+' : ''}${change.toFixed(1)} vs previous`}</p></div><button className="icon-button" onClick={() => setDeleting(item.id)} aria-label="Delete BMI result"><Trash2 size={17}/></button></div>;
  })}</div>}</Panel>{deleting && <DeleteDialog title="Delete BMI result?" close={() => setDeleting('')} remove={() => removeRecord(profile.uid, 'bmiHistory', deleting)}/>}</div>;
}
