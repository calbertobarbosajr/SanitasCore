// SanitasCore.Web\src\pages\Home.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { money } from '../utils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface Provider {
  id: string;
  name: string | null;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  image: string | null;
  accountType: 'PROFISSIONAL' | 'CLINICA';
  minPrice: string | null;
}

export function Home() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [filter, setFilter] = useState<'todos' | 'CLINICA' | 'PROFISSIONAL'>('todos');
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/public/providers`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        setProviders(data);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, []);

  const filtered = providers.filter(
    (p) =>
      (filter === 'todos' || p.accountType === filter) &&
      `${p.name ?? ''} ${p.specialty ?? ''}`.toLowerCase().includes(query.toLowerCase())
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
        {(['todos', 'CLINICA', 'PROFISSIONAL'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-4 py-2 rounded-full text-sm border ${filter === k ? 'bg-teal-700 border-teal-700 text-white' : 'border-stone-300 dark:border-slate-600 hover:bg-stone-100 dark:hover:bg-slate-800'}`}
          >
            {k === 'todos' ? 'Todos' : k === 'CLINICA' ? 'Clínicas' : 'Profissionais'}
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome ou especialidade"
          className="ml-auto sm:max-w-xs w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {status !== 'ok' ? (
          <p className="text-slate-500 col-span-full">
            {status === 'loading' ? 'Carregando...' : 'Não foi possível carregar a lista.'}
          </p>
        ) : filtered.length ? (
          filtered.map((p) => (
            <Link key={p.id} to={`/agendar/${p.id}`} className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 block hover:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600 transition-colors">
              <div className="flex items-center gap-3">
                {p.image ? (
                  <img src={p.image} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 font-display font-bold grid place-items-center">
                    {(p.name ?? '?').replace(/^(Dr\.|Dra\.)\s*/, '')[0]}
                  </div>
                )}
                <div>
                  <div className="font-bold">{p.name}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">{p.specialty}</div>
                </div>
              </div>
              {p.address && <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{p.address}</p>}
              {p.phone && <p className="text-sm text-slate-600 dark:text-slate-300">Tel.: {p.phone}</p>}
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                  {p.accountType === 'CLINICA' ? 'Clínica' : 'Profissional'}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {p.minPrice === null ? 'Sem serviços' : `a partir de ${money(Number(p.minPrice))}`}
                </span>
              </div>
            </Link>
          ))
        ) : (
          <p className="text-slate-500 col-span-full">Nenhum resultado. Tente outro nome ou especialidade.</p>
        )}
      </div>
    </div>
  );
}
