// SanitasCore.Web\src\pages\Register.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authClient } from '../lib/auth-client'; // Importe o cliente que criamos
import { useToast, Toast } from '../components/Toast';

export function Register() {
  const navigate = useNavigate();
  const { msg, visible, showToast } = useToast();
  
  const [type, setType] = useState<'profissional' | 'clinica'>('profissional');
  const [name, setName] = useState('');
  const [spec, setSpec] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [isLoading, setIsLoading] = useState(false); // Novo: controle de carregamento

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name || !/\S+@\S+\.\S+/.test(email) || pw.length < 6) {
      return showToast('Informe nome, e-mail válido e senha com 6+ caracteres.');
    }

    setIsLoading(true);

    // Chamada real ao backend
    const { data, error } = await authClient.signUp.email({
      name: name.trim(),
      email,
      password: pw,
      // Mapeamento correto para o Enum do backend
      accountType: type === 'clinica' ? 'CLINICA' : 'PROFISSIONAL',
      specialty: spec.trim() || 'Saúde',
      timeZone: 'America/Sao_Paulo',
    });

    setIsLoading(false);

    if (error) {
      console.error("Erro no cadastro:", error);
      return showToast(error.message ?? 'Erro ao criar conta. Tente outro e-mail.');
    }

    // Se chegou aqui, o cadastro foi sucesso e o cookie de sessão já foi salvo pelo navegador!
    showToast('Conta criada com sucesso! Redirecionando...');
    
    // Pequeno delay para o usuário ver o toast antes de mudar de tela
    setTimeout(() => {
      navigate('/admin?tab=servicos');
    }, 1000);
  };

  return (
    <div className="max-w-lg mx-auto bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-6">
      <h1 className="font-display text-2xl font-bold">Crie sua conta</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">Escolha como você atende.</p>
      
      <form onSubmit={handleSubmit} className="space-y-4 mt-5">
        {/* ... (Mantenha todo o seu JSX de inputs e radios exatamente como estava) ... */}
        <div className="grid grid-cols-2 gap-3">
          {(['profissional', 'clinica'] as const).map((t) => (
            <label key={t} className={`border rounded-xl p-4 cursor-pointer transition-colors ${type === t ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/30' : 'border-stone-300 dark:border-slate-600'}`}>
              <input type="radio" name="tp" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
              <b className="block">{t === 'profissional' ? 'Profissional' : 'Empresa / clínica'}</b>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t === 'profissional' ? 'Atendo sozinho(a)' : 'Tenho uma equipe'}
              </div>
            </label>
          ))}
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Nome</label>
          <input required value={name} onChange={e => setName(e.target.value)} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Especialidade</label>
          <input value={spec} onChange={e => setSpec(e.target.value)} placeholder="Ex.: Odontologia" className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">E-mail</label>
          <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Senha</label>
          <input required type="password" value={pw} onChange={e => setPw(e.target.value)} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        </div>

        <button 
          type="submit" 
          disabled={isLoading}
          className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Criando conta...' : 'Criar conta e abrir painel'}
        </button>
      </form>
      <Toast msg={msg} visible={visible} />
    </div>
  );
}