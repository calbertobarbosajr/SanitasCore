import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSanitasStore } from '../hooks/useSanitasStore';
import { useToast, Toast } from '../components/Toast';
// import { esc, money, iso, fdate, generateSlots, TZ } from '../utils';
import { esc, money, iso,  generateSlots, TZ } from '../utils';

export function Booking() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getProvider, isTaken, updateState, state } = useSanitasStore();
  const { showToast, msg, visible } = useToast();
  
  const provider = getProvider(id || '');
  const [date, setDate] = useState(iso());
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', service: '' });

  useEffect(() => { if (!provider) navigate('/'); }, [provider, navigate]);
  if (!provider) return null;

  const slots = generateSlots(provider);
  const isTakenSlot = (t: string) => isTaken(provider, date, t);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !/\S+@\S+\.\S+/.test(form.email) || form.phone.replace(/\D/g, '').length < 10) {
      return showToast('Preencha nome, e-mail válido e telefone com DDD.');
    }
    if (!time) return showToast('Escolha um horário livre.');
    if (isTakenSlot(time)) return showToast('Esse horário acabou de ser ocupado. Escolha outro.');

    const newAppt = {
      id: 's' + Date.now(), pid: provider.id, date, time,
      name: form.name, email: form.email, phone: form.phone, service: form.service || provider.services[0].n
    };

    updateState({ appts: [...state.appts, newAppt] });
    showToast('Agendamento confirmado com sucesso!');
    setTimeout(() => navigate('/'), 1500);
  };

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-teal-700 dark:text-teal-400 inline-block">← Voltar</Link>
      <div>
        <h1 className="font-display text-3xl font-bold">{esc(provider.name)}</h1>
        <p className="text-slate-600 dark:text-slate-300">{esc(provider.spec)} · {esc(provider.addr)}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Nome completo</label>
            <input required className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">E-mail</label>
              <input required type="email" className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Telefone</label>
              <input required type="tel" placeholder="(00) 00000-0000" className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Serviço</label>
            <select className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              value={form.service} onChange={e => setForm({...form, service: e.target.value})}>
              {provider.services.map(s => (
                <option key={s.n} value={s.n}>{esc(s.n)} – {s.p ? money(s.p) : 'Grátis'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Data</label>
            <input required type="date" min={iso()} value={date} onChange={e => { setDate(e.target.value); setTime(null); }}
              className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold">Horários</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">{TZ.find(t => t[0] === provider.tz)?.[1]}</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-4">
            {slots.map(t => {
              const taken = !!isTakenSlot(t); 
              return (
                <button key={t} type="button" disabled={taken}
                  onClick={() => !taken && setTime(t)}
                  className={`py-2 rounded-lg text-sm border ${time === t ? 'bg-teal-700 border-teal-700 text-white' : taken ? 'bg-stone-200 dark:bg-slate-700 text-slate-400 line-through cursor-not-allowed' : 'border-teal-600 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-700'}`}>
                  {t}
                </button>
              );
            })}
          </div>
          <button type="submit" className="mt-auto w-full rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2">
            Confirmar agendamento
          </button>
        </div>
      </form>
      <Toast msg={msg} visible={visible} />
    </div>
  );
}