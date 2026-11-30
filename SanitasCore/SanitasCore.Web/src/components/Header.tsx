import { Link } from 'react-router-dom';

export function Header() {
  return (
    <header className="border-b border-stone-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 sticky top-0 z-40 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="font-display text-xl font-bold text-teal-700 dark:text-teal-400">
          Sanitas Core
        </Link>
        <nav className="flex items-center gap-1 text-sm overflow-x-auto">
          <Link to="/" className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">Profissionais</Link>
          <Link to="/planos" className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">Planos</Link>
          <Link to="/admin" className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">Painel</Link>
          <Link to="/cadastro" className="px-3 py-1.5 rounded-lg bg-teal-700 text-white hover:bg-teal-800 whitespace-nowrap">Cadastrar-se</Link>
        </nav>
      </div>
    </header>
  );
}