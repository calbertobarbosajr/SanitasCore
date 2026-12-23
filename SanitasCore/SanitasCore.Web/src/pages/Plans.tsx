// SanitasCore\SanitasCore.Web\src\pages\Plans.tsx
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useToast, Toast } from '../components/Toast';
import { useSession } from '../lib/auth-client';
import type { Plan } from '../types';
import { money } from '../utils';

const API = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/subscription`;

const plans: { id: Plan; name: string; value: number; desc: string; features: string[] }[] = [
  { id: 'ESSENCIAL', name: 'Essencial', value: 0, desc: 'Para começar', features: ['1 profissional', 'Página de agendamento', '1 serviço', 'Até 30 consultas/mês'] },
  { id: 'PROFESSIONAL', name: 'Profissional', value: 79, desc: 'Para quem atende todo dia', features: ['1 profissional', 'Consultas ilimitadas', 'Lembretes e link para WhatsApp', 'Serviços e preços'] },
  { id: 'CLINICA', name: 'Clínica', value: 199, desc: 'Para equipes', features: ['Até 10 profissionais', 'Consultas ilimitadas', 'Agenda compartilhada', 'Suporte prioritário'] },
];

export function Plans() {
  const { data: session } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { msg, visible, showToast } = useToast();
  const [current, setCurrent] = useState<Plan | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [busy, setBusy] = useState(false);
  const userId = session?.user.id;

  const load = useCallback(async () => {
    const res = await fetch(API, { credentials: 'include' });
    if (!res.ok) return;
    const data = await res.json();
    setCurrent(data.plan);
    setCanceling(data.cancelAtPeriodEnd);
  }, []);

  useEffect(() => {
    if (!userId) return;
    load();
    // Após o pagamento, o webhook pode levar alguns segundos
    if (!params.get('sucesso')) return;
    const timer = setTimeout(load, 3000);
    return () => clearTimeout(timer);
  }, [userId, params, load]);

  const select = async (plan: Plan) => {
    if (!userId) return navigate('/cadastro');
    setBusy(true);
    try {
      const res = await fetch(API, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      if (data.url) return window.location.assign(data.url);
      showToast(data.message);
      await load();
    } catch {
      showToast('Não foi possível alterar o plano.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <h1 className="font-display text-4xl font-bold">Planos de assinatura</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">Cancele quando quiser. Sem taxa de adesão.</p>
        {canceling && <p className="mt-2 text-sm text-amber-600">Seu plano pago termina no fim do período atual.</p>}
      </div>
      <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
        {plans.map(({ id, name, value, desc, features }) => {
          // Com cancelamento agendado, o plano atual pode ser reativado
          const isCurrent = current === id && !canceling;
          return (
            <div key={id} className={`bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-6 flex flex-col ${id === 'PROFESSIONAL' ? 'ring-2 ring-teal-600' : ''}`}>
              <h2 className="font-display text-xl font-bold">{name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{desc}</p>
              <p className="mt-4">
                <span className="text-3xl font-bold">{value ? money(value) : 'Grátis'}</span>
                {value > 0 && <span className="text-sm text-slate-500"> /mês</span>}
              </p>
              <ul className="mt-4 space-y-2 text-sm flex-1">
                {features.map((f) => (
                  <li key={f} className="flex gap-2"><span className="text-teal-600">✓</span> {f}</li>
                ))}
              </ul>
              <button
                disabled={busy || isCurrent}
                onClick={() => select(id)}
                className={`mt-6 w-full rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60 ${isCurrent ? 'border border-stone-300 dark:border-slate-600' : 'bg-teal-700 hover:bg-teal-800 text-white'}`}
              >
                {isCurrent ? 'Plano atual' : `Escolher ${name}`}
              </button>
            </div>
          );
        })}
      </div>
      <Toast msg={msg} visible={visible} />
    </div>
  );
}
