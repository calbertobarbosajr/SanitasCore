// SanitasCore.Web\src\pages\Booking.tsx
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useToast, Toast } from '../components/Toast';
import { money, iso } from '../utils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const inputCls =
  'w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600';

interface Details {
  name: string | null;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  image: string | null;
  status: boolean | null;
  times: string[] | null;
  services: { id: string; name: string; price: string; duration: number }[];
  professionals: { id: string; name: string }[];
}

export function Booking() {
  const { id } = useParams();
  const { msg, visible, showToast } = useToast();
  const [provider, setProvider] = useState<Details | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [taken, setTaken] = useState<string[]>([]);
  const [form, setForm] = useState({ serviceId: '', professionalId: '', date: iso(), time: '', name: '', email: '', phone: '' });
  const [sending, setSending] = useState(false);
  const set = (field: keyof typeof form, value: string) => setForm((f) => ({ ...f, [field]: value }));

  useEffect(() => {
    fetch(`${API_URL}/api/public/providers/${id}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setProvider)
      .catch(() => setNotFound(true));
  }, [id]);

  const loadTaken = useCallback(async () => {
    const params = new URLSearchParams({ date: form.date });
    if (form.professionalId) params.set('professionalId', form.professionalId);
    const res = await fetch(`${API_URL}/api/public/providers/${id}/taken?${params}`);
    setTaken(res.ok ? await res.json() : []);
  }, [id, form.date, form.professionalId]);

  useEffect(() => {
    if (form.date) loadTaken();
  }, [form.date, loadTaken]);

  if (notFound) return <p className="text-center text-slate-500">Profissional não encontrado.</p>;
  if (!provider) return <p className="text-center text-slate-500">Carregando...</p>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = form.phone.replace(/\D/g, '');
    if (!form.serviceId || !form.time) return showToast('Escolha o serviço e o horário.');
    if (phone.length < 10) return showToast('Informe o telefone com DDD.');

    setSending(true);
    try {
      const res = await fetch(`${API_URL}/api/public/providers/${id}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, phone, professionalId: form.professionalId || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(typeof data.error === 'string' ? data.error : 'Confira os dados informados.');
      } else {
        showToast('Consulta agendada!');
        set('time', '');
      }
      await loadTaken();
    } catch {
      showToast('Erro ao agendar.');
    } finally {
      setSending(false);
    }
  };

  const times = [...(provider.times ?? [])].sort();

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-4">
        {provider.image && <img src={provider.image} alt="" className="h-20 w-20 rounded-full object-cover" />}
        <div>
          <h1 className="font-display text-2xl font-bold">{provider.name}</h1>
          <p className="text-sm text-slate-500">{[provider.specialty, provider.address, provider.phone].filter(Boolean).join(' · ')}</p>
        </div>
      </div>

      {provider.status === false ? (
        <p className="text-amber-600">Agenda fechada no momento.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5">
          <select required aria-label="Serviço" value={form.serviceId} onChange={(e) => set('serviceId', e.target.value)} className={inputCls}>
            <option value="">Escolha o serviço</option>
            {provider.services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.duration} min · {Number(s.price) ? money(Number(s.price)) : 'Grátis'}
              </option>
            ))}
          </select>

          {provider.professionals.length > 0 && (
            <select aria-label="Profissional" value={form.professionalId} onChange={(e) => setForm((f) => ({ ...f, professionalId: e.target.value, time: '' }))} className={inputCls}>
              <option value="">{provider.name}</option>
              {provider.professionals.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}

          <input required type="date" aria-label="Data" min={iso()} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, time: '' }))} className={inputCls} />

          <div className="grid grid-cols-4 gap-2">
            {times.map((t) => (
              <button
                key={t}
                type="button"
                disabled={taken.includes(t)}
                onClick={() => set('time', t)}
                aria-pressed={form.time === t}
                className={`rounded-lg border px-2 py-1.5 text-xs font-mono disabled:opacity-30 disabled:line-through ${form.time === t ? 'border-teal-600 bg-teal-700 text-white' : 'border-stone-300 dark:border-slate-600'}`}
              >
                {t}
              </button>
            ))}
          </div>
          {!times.length && <p className="text-sm text-slate-500">Nenhum horário configurado.</p>}

          <input required aria-label="Nome" placeholder="Seu nome" value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls} />
          <input required type="email" aria-label="E-mail" placeholder="E-mail" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls} />
          <input required aria-label="Telefone" inputMode="tel" placeholder="Telefone com DDD" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls} />

          <button type="submit" disabled={sending} className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium disabled:opacity-50">
            {sending ? 'Agendando...' : 'Confirmar consulta'}
          </button>
        </form>
      )}
      <Toast msg={msg} visible={visible} />
    </div>
  );
}
