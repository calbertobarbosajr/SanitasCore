import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSanitasStore } from '../hooks/useSanitasStore';
import { esc, money } from '../utils';

export function Home() {
  const { state } = useSanitasStore();
  const [filter, setFilter] = useState<'todos' | 'clinica' | 'profissional'>('todos');
  const [query, setQuery] = useState('');

  const filtered = state.providers.filter(p => 
    p.active && 
    (filter === 'todos' || p.type === filter) && 
    (p.name + p.spec).toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <section className="max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight text-slate-900 dark:text-white">
          Encontre quem cuida de você e marque na hora.
        </h1>
        <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
          Escolha um profissional ou uma clínica, veja os horários livres e confirme sua consulta em um minuto.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 items-center">
        {(['todos', 'clinica', 'profissional'] as const).map(k => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-4 py-2 rounded-full text-sm border ${filter === k ? 'bg-teal-700 border-teal-700 text-white' : 'border-stone-300 dark:border-slate-600 hover:bg-stone-100 dark:hover:bg-slate-800'}`}
          >
            {k === 'todos' ? 'Todos' : k === 'clinica' ? 'Clínicas' : 'Profissionais'}
          </button>
        ))}
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Buscar por nome ou especialidade"
          className="ml-auto sm:max-w-xs w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length ? filtered.map(p => (
          <Link key={p.id} to={`/agendar/${p.id}`} className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 block hover:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600 transition-colors">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 font-display font-bold grid place-items-center">
                {esc(p.name.replace(/^(Dr\.|Dra\.)\s*/, ''))[0]}
              </div>
              <div>
                <div className="font-bold">{esc(p.name)}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{esc(p.spec)}</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{esc(p.addr)}</p>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                {p.type === 'clinica' ? 'Clínica' : 'Profissional'}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                a partir de {money(Math.min(...p.services.map(s => s.p)))}
              </span>
            </div>
          </Link>
        )) : (
          <p className="text-slate-500 col-span-full">Nenhum resultado. Tente outro nome ou especialidade.</p>
        )}
      </div>
    </div>
  );
}