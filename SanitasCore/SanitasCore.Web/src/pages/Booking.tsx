// SanitasCore.Web\src\pages\Booking.tsx
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useToast, Toast } from '../components/Toast';
import { esc, money, iso, generateSlots, TZ } from '../utils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface ProviderData {
  id: string;
  name: string | null;
  specialty: string | null;
  address: string | null;
  timeZone: string | null;
  times: string[] | null;
  services: { id: string; name: string; price: string | number; duration: number }[];
}

export function Booking() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast, msg, visible } = useToast();
  
  const [provider, setProvider] = useState<ProviderData | null>(null);
  const [blockedSlots, setBlockedSlots] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [date, setDate] = useState(iso());
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', serviceId: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Carregar dados do profissional ao montar o componente
  useEffect(() => {
    if (!id) return navigate('/');
    
    const fetchProvider = async () => {
      try {
        const res = await fetch(`${API_URL}/api/appointments/public/${id}`);
        if (!res.ok) throw new Error('Profissional não encontrado');
        const data = await res.json();
        setProvider(data.provider);
      } catch (err) {
        showToast('Erro ao carregar dados do profissional.');
        navigate('/');
      } finally {
        setIsLoading(false);
      }
    };
    fetchProvider();
  }, [id, navigate, showToast]);

  // 2. Atualizar horários bloqueados quando a data mudar
  useEffect(() => {
    if (!id || !provider) return;
    
    const fetchBlockedSlots = async () => {
      try {
        const res = await fetch(`${API_URL}/api/appointments/public/${id}?date=${date}`);
        if (res.ok) {
          const data = await res.json();
          setBlockedSlots(data.blockedSlots || []);
        }
      } catch (err) {
        console.error("Erro ao buscar horários:", err);
      }
    };
    fetchBlockedSlots();
    setTime(null); // Resetar horário selecionado ao mudar a data
  }, [date, id, provider]);

  if (isLoading || !provider) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  // Gera slots baseados nos horários configurados no perfil do profissional
  const slots = provider.times && provider.times.length > 0 
    ? provider.times 
    : generateSlots({ start: "08:00", end: "18:00" }); // Fallback

  const isTakenSlot = (t: string) => blockedSlots.includes(t);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.name || !/\S+@\S+\.\S+/.test(form.email) || form.phone.replace(/\D/g, '').length < 10) {
      return showToast('Preencha nome, e-mail válido e telefone com DDD.');
    }
    if (!time) return showToast('Escolha um horário livre.');
    if (!form.serviceId) return showToast('Selecione um serviço.');
    if (isTakenSlot(time)) return showToast('Esse horário acabou de ser ocupado. Escolha outro.');

    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/appointments/public`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: provider.id,
          serviceId: form.serviceId,
          date: date,
          time: time,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.replace(/\D/g, ''), // Salva apenas dígitos no banco
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Erro ao confirmar agendamento');
      }

      showToast('Agendamento confirmado com sucesso!');
      setTimeout(() => navigate('/'), 1500);
    } catch (err: any) {
      showToast(err.message || 'Erro ao salvar agendamento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-teal-700 dark:text-teal-400 inline-block hover:underline">← Voltar</Link>
      <div>
        <h1 className="font-display text-3xl font-bold">{esc(provider.name || 'Profissional')}</h1>
        <p className="text-slate-600 dark:text-slate-300">{esc(provider.specialty || 'Sem especialidade')} · {esc(provider.address || 'Sem endereço')}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-2 gap-6">
        {/* COLUNA 1: DADOS DO PACIENTE */}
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
            <select required className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              value={form.serviceId} onChange={e => setForm({...form, serviceId: e.target.value})}>
              <option value="">Selecione um serviço...</option>
              {provider.services.map(s => (
                <option key={s.id} value={s.id}>{esc(s.name)} – {s.price ? money(Number(s.price)) : 'Grátis'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Data</label>
            <input required type="date" min={iso()} value={date} onChange={e => setDate(e.target.value)}
              className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
          </div>
        </div>

        {/* COLUNA 2: SELEÇÃO DE HORÁRIO */}
        <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold">Horários Disponíveis</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">{TZ.find(t => t[0] === provider.timeZone)?.[1] || 'Horário local'}</span>
          </div>
          
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-4 flex-1 content-start">
            {slots.map(t => {
              const taken = isTakenSlot(t); 
              return (
                <button 
                  key={t} 
                  type="button" 
                  disabled={taken}
                  onClick={() => !taken && setTime(t)}
                  className={`py-2 rounded-lg text-sm border transition-colors ${
                    time === t 
                      ? 'bg-teal-700 border-teal-700 text-white' 
                      : taken 
                        ? 'bg-stone-200 dark:bg-slate-700 text-slate-400 line-through cursor-not-allowed' 
                        : 'border-teal-600 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          
          <button 
            type="submit" 
            disabled={isSubmitting || !time}
            className="mt-auto w-full rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 disabled:cursor-not-allowed text-white px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 transition-colors"
          >
            {isSubmitting ? 'Confirmando...' : 'Confirmar agendamento'}
          </button>
        </div>
      </form>
      <Toast msg={msg} visible={visible} />
    </div>
  );
}