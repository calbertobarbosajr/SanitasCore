import { useSanitasStore } from '../hooks/useSanitasStore';
import { useToast, Toast } from '../components/Toast';
import { money } from '../utils';

export function Plans() {
  const { state, updateState } = useSanitasStore();
  const { msg, visible, showToast } = useToast();

  const plans = [
    ['Essencial', 0, 'Para começar', ['1 profissional', 'Página de agendamento', 'Até 30 consultas/mês']],
    ['Profissional', 79, 'Para quem atende todo dia', ['1 profissional', 'Consultas ilimitadas', 'Lembretes e link para WhatsApp', 'Serviços e preços']],
    ['Clínica', 199, 'Para equipes', ['Até 10 profissionais', 'Consultas ilimitadas', 'Agenda compartilhada', 'Suporte prioritário']]
  ] as const;

  const handleSelect = (planName: string) => {
    updateState({ plan: planName });
    showToast(`Plano ${planName} selecionado.`);
  };

  return (
    <div className="space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <h1 className="font-display text-4xl font-bold">Planos de assinatura</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">Cancele quando quiser. Sem taxa de adesão.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
        {plans.map(([name, value, desc, features]) => (
          <div key={name} className={`bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-6 flex flex-col ${name === 'Profissional' ? 'ring-2 ring-teal-600' : ''}`}>
            <h2 className="font-display text-xl font-bold">{name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{desc}</p>
            <p className="mt-4">
              <span className="text-3xl font-bold">{value ? money(value) : 'Grátis'}</span>
              {value > 0 && <span className="text-sm text-slate-500"> /mês</span>}
            </p>
            <ul className="mt-4 space-y-2 text-sm flex-1">
              {features.map((f, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-teal-600">✓</span> {f}
                </li>
              ))}
            </ul>
            <button 
              onClick={() => handleSelect(name)}
              className={`mt-6 w-full rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 ${
                state.plan === name 
                  ? 'rounded-lg border border-stone-300 dark:border-slate-600 hover:bg-stone-100 dark:hover:bg-slate-700' 
                  : 'bg-teal-700 hover:bg-teal-800 text-white'
              }`}
            >
              {state.plan === name ? 'Plano atual' : `Assinar ${name}`}
            </button>
          </div>
        ))}
      </div>
      <Toast msg={msg} visible={visible} />
    </div>
  );
}