// SanitasCore.Web\src\pages\Login.tsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authClient } from '../lib/auth-client';
import { useToast, Toast } from '../components/Toast';

export function Login() {
  const navigate = useNavigate();
  const { msg, visible, showToast } = useToast();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação básica no frontend
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      return showToast('Por favor, informe um e-mail válido.');
    }
    if (password.length < 6) {
      return showToast('A senha deve ter pelo menos 6 caracteres.');
    }

    setIsLoading(true);

    // Chamada real ao backend via Better Auth
    const { data, error } = await authClient.signIn.email({
      email: email.trim(),
      password: password,
    });

    setIsLoading(false);

    if (error) {
      console.error("Erro no login:", error);
      // O Better Auth retorna mensagens de erro claras, como "Invalid email or password"
      return showToast(error.message ?? 'E-mail ou senha incorretos.');
    }

    // Se chegou aqui, o login foi sucesso e o cookie já foi salvo pelo navegador!
    showToast('Login realizado com sucesso! Redirecionando...');
    
    // Pequeno delay para o usuário ver o toast antes de mudar de tela
    setTimeout(() => {
      navigate('/admin');
    }, 1000);
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-6 mt-10">
      <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Bem-vindo de volta</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
        Acesse sua conta para gerenciar sua clínica ou atendimentos.
      </p>
      
      <form onSubmit={handleSubmit} className="space-y-4 mt-6">
        <div>
          <label htmlFor="email" className="text-sm font-medium block mb-1 text-slate-700 dark:text-slate-200">
            E-mail
          </label>
          <input 
            id="email"
            type="email" 
            required 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
            placeholder="seu@email.com"
            className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 transition-all" 
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Senha
            </label>
            {/* Opcional: Link para recuperação de senha no futuro */}
            <a href="#" className="text-xs text-teal-700 dark:text-teal-400 hover:underline">
              Esqueceu a senha?
            </a>
          </div>
          <input 
            id="password"
            type="password" 
            required 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            placeholder="••••••••"
            className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 transition-all" 
          />
        </div>

        <button 
          type="submit" 
          disabled={isLoading}
          className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Entrando...
            </>
          ) : (
            'Entrar no Painel'
          )}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
        Não tem uma conta?{' '}
        <Link to="/cadastro" className="font-medium text-teal-700 dark:text-teal-400 hover:underline">
          Cadastre-se gratuitamente
        </Link>
      </div>

      <Toast msg={msg} visible={visible} />
    </div>
  );
}