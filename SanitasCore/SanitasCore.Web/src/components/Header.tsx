// SanitasCore.Web\src\components\Header.tsx
import { Link, useNavigate } from 'react-router-dom';
import { useSession, signOut } from '../lib/auth-client';

export function Header() {
  // 1. Pega o estado da sessão do Better Auth
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();
  
  // 2. Define se está logado de forma segura (booleano)
  const isLogged = !!session?.user;

  // 3. Função para fazer logout
  const handleLogout = async () => {
    await signOut();
    // Opcional: Redirecionar para a home ou login após sair
    navigate('/'); 
  };

  // 4. Enquanto verifica a sessão, mostra apenas o logo (evita "piscar" o menu errado)
  if (isPending) {
    return (
      <header className="border-b border-stone-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 sticky top-0 z-40 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="font-display text-xl font-bold text-teal-700 dark:text-teal-400">
            Sanitas Core
          </Link>
          <div className="text-sm text-slate-500 animate-pulse">Carregando...</div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-stone-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 sticky top-0 z-40 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="font-display text-xl font-bold text-teal-700 dark:text-teal-400">
          Sanitas Core
        </Link>
        
        <nav className="flex items-center gap-1 text-sm overflow-x-auto">
          {isLogged ? (
            // ==========================================
            // MENU PARA USUÁRIOS LOGADOS
            // ==========================================
            <>
              <Link 
                to="/admin" 
                className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
              >
                Painel
              </Link>

              <Link 
                to="/booking" 
                className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
              >
                Agendamentos
              </Link>

              <Link to="/planos" className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">
                Planos
              </Link>
              
              <button 
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors font-medium"
              >
                Sair
              </button>
            </>
          ) : (
            // ==========================================
            // MENU PARA VISITANTES (NÃO LOGADOS)
            // ==========================================
            <>
              <Link 
                to="/" 
                className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
              >
                Profissionais
              </Link>
              <Link 
                to="/planos" 
                className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
              >
                Planos
              </Link>
              <Link 
                to="/login" 
                className="px-3 py-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
              >
                Entrar
              </Link>
              <Link 
                to="/cadastro" 
                className="px-3 py-1.5 rounded-lg bg-teal-700 text-white hover:bg-teal-800 whitespace-nowrap transition-colors"
              >
                Cadastrar-se
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}