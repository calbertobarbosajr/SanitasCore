// SanitasCore\SanitasCore.Web\src\components\PlanBadge.tsx
import { Link } from 'react-router-dom';
import type { Plan } from '../types';

const NAMES: Record<Plan, string> = { ESSENCIAL: 'Essencial', PROFESSIONAL: 'Profissional', CLINICA: 'Clínica' };

export function PlanBadge({ plan, cancelAtPeriodEnd }: { plan: Plan | null; cancelAtPeriodEnd: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm">
      <div>
        <span className="text-slate-500 dark:text-slate-400">Seu plano: </span>
        <b>{plan ? NAMES[plan] : '...'}</b>
        {cancelAtPeriodEnd && <p className="text-xs text-amber-600">Termina no fim do período</p>}
      </div>
      <Link to="/planos" className="rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-3 py-1.5 font-medium">
        Mudar plano
      </Link>
    </div>
  );
}