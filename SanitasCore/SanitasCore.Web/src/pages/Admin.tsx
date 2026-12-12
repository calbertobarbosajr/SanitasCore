// SanitasCore.Web\src\pages\Admin.tsx
import { useState, useEffect } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import { authClient, useSession } from '../lib/auth-client';
import { useToast, Toast } from '../components/Toast';
import { money, iso, TZ } from '../utils';
import type { Reminder, Service, Appointment } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';


type Tab = 'agenda' | 'lembretes' | 'servicos' | 'perfil';

interface AdminUser {
  id: string;
  name?: string | null;
  accountType?: 'PROFISSIONAL' | 'CLINICA';
  specialty?: string | null;
  address?: string | null;
  phone?: string | null;
  status?: boolean | null;
  timeZone?: string | null;
  times?: string[] | null;
}

// Horários possíveis para o atendimento: 06:00 até 21:30, de 30 em 30 minutos
const ALL_SLOTS: string[] = Array.from({ length: 32 }, (_, i) => {
  const m = 6 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

// --- Telefone: máscara na tela, somente dígitos no banco ---
function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{4,5})(\d{4})$/, '$1-$2');
}

function extractPhoneNumber(phone: string) {
  return phone.replace(/\D/g, '');
}

const inputCls =
  'w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600';

export function Admin() {
  // ============================================================
  // 1. HOOKS (sempre no topo)
  // ============================================================
  const { data: session, isPending } = useSession();
  const [searchParams, setSearchParams] = useSearchParams();
  const { msg, visible, showToast } = useToast();

  const [tab, setTab] = useState<Tab>((searchParams.get('tab') as Tab) || 'agenda');
  const [selectedDate, setSelectedDate] = useState(iso());

  const [services, setServices] = useState<Service[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isLoadingReminders, setIsLoadingReminders] = useState(false);
  const [isLoadingAppts, setIsLoadingAppts] = useState(false);

  // ============================================================
  // 2. FUNÇÕES
  // ============================================================
  const handleTabChange = (newTab: Tab) => {
    setTab(newTab);
    setSearchParams({ tab: newTab });
  };

  const fetchServices = async () => {
    setIsLoadingServices(true);
    try {
      const res = await fetch(`${API_URL}/api/services`, { credentials: 'include' });
      if (!res.ok) throw new Error('Falha ao buscar');
      setServices(await res.json());
    } catch (err) {
      console.error('Erro serviços:', err);
      showToast('Erro ao carregar serviços.');
    } finally {
      setIsLoadingServices(false);
    }
  };

  const addService = async (name: string, price: number, duration: number): Promise<boolean> => {
  if (!name.trim() || isNaN(price) || price < 0) {
    showToast('Dados inválidos.');
    return false;
  }
  try {
    const res = await fetch(`${API_URL}/api/services`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), price, duration }),
    });
    if (!res.ok) throw new Error('Erro ao criar');
    const created = await res.json();
    setServices((prev) => [...prev, created]);
    showToast('Serviço adicionado!');
    return true;
  } catch (err) {
    console.error('Erro ao adicionar serviço:', err);
    showToast('Erro ao salvar no servidor.');
    return false;
  }
};

const updateService = async (id: string, name: string, price: number, duration: number): Promise<boolean> => {
  if (!name.trim() || isNaN(price) || price < 0) {
    showToast('Dados inválidos.');
    return false;
  }
  try {
    const res = await fetch(`${API_URL}/api/services/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), price, duration }),
    });
    if (!res.ok) throw new Error('Erro ao atualizar');
    const updated = await res.json();
    setServices((prev) => prev.map((s) => (s.id === id ? updated : s)));
    showToast('Serviço atualizado!');
    return true;
  } catch (err) {
    console.error('Erro ao atualizar serviço:', err);
    showToast('Erro ao atualizar no servidor.');
    return false;
  }
};

  const removeService = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/api/services/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('Erro ao excluir');
      setServices((prev) => prev.filter((s) => s.id !== id));
      showToast('Serviço removido.');
    } catch (err) {
      console.error('Erro ao remover serviço:', err);
      showToast('Erro ao excluir do servidor.');
    }
  };

  const fetchReminders = async () => {
    setIsLoadingReminders(true);
    try {
      const res = await fetch(`${API_URL}/api/reminders`, { credentials: 'include' });
      if (!res.ok) throw new Error('Falha ao buscar');
      setReminders(await res.json());
    } catch (err) {
      console.error('Erro lembretes:', err);
      showToast('Erro ao carregar lembretes.');
    } finally {
      setIsLoadingReminders(false);
    }
  };

  const addReminder = async (description: string) => {
    if (!description.trim()) return;
    try {
      const res = await fetch(`${API_URL}/api/reminders`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim() }),
      });
      if (!res.ok) throw new Error('Erro ao criar');
      const newReminder = await res.json();
      setReminders((prev) => [newReminder, ...prev]);
    } catch (err) {
      console.error('Erro ao adicionar lembrete:', err);
      showToast('Erro ao salvar lembrete.');
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/api/reminders/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('Erro ao excluir');
      setReminders((prev) => prev.filter((r) => r.id !== id));
      showToast('Lembrete excluído.');
    } catch (err) {
      console.error('Erro ao excluir lembrete:', err);
      showToast('Erro ao excluir do servidor.');
    }
  };

  const fetchAppointments = async () => {
    setIsLoadingAppts(true);
    try {
      const res = await fetch(`${API_URL}/api/appointments?date=${selectedDate}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Falha ao buscar');
      setAppointments(await res.json());
    } catch (err) {
      console.error('Erro agenda:', err);
      showToast('Erro ao carregar agenda.');
    } finally {
      setIsLoadingAppts(false);
    }
  };

  const cancelAppt = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/api/appointments/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('Erro ao cancelar');
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      showToast('Agendamento cancelado.');
    } catch (err) {
      console.error('Erro ao cancelar agendamento:', err);
      showToast('Erro ao cancelar no servidor.');
    }
  };

  // ============================================================
  // 3. useEffects (ANTES de qualquer return condicional)
  // ============================================================
  useEffect(() => {
    if (tab === 'servicos') fetchServices();
  }, [tab]);

  useEffect(() => {
    if (tab === 'lembretes') fetchReminders();
  }, [tab]);

  useEffect(() => {
    if (tab === 'agenda') fetchAppointments();
  }, [tab, selectedDate]);

  // ============================================================
  // 4. RETORNOS CONDICIONAIS
  // ============================================================
  if (isPending) return <div className="p-8 text-center text-slate-500">Carregando sessão...</div>;
  if (!session || !session.user) return <Navigate to="/login" replace />;

  const user = session.user as unknown as AdminUser;

  // Horários da agenda = horários configurados no perfil
  const daySlots = [...(user.times ?? [])]
    .sort()
    .map((t) => ({ t, a: appointments.find((a) => a.time === t) }));

  // ============================================================
  // 5. RENDERIZAÇÃO
  // ============================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">{user.name || 'Usuário'}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user.accountType === 'CLINICA' ? 'Clínica' : 'Profissional'} · {user.specialty || 'Sem especialidade'}
          </p>
        </div>
      </div>

      <div className="flex gap-1 border-b border-stone-200 dark:border-slate-700 overflow-x-auto">
        {(['agenda', 'lembretes', 'servicos', 'perfil'] as const).map((k) => (
          <button
            key={k}
            onClick={() => handleTabChange(k)}
            className={`px-4 py-2 text-sm border-b-2 -mb-px capitalize transition-colors ${
              tab === k
                ? 'border-teal-600 text-teal-800 dark:text-teal-300 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {k === 'servicos' ? 'serviços' : k}
          </button>
        ))}
      </div>

      {/* ABA: AGENDA */}
      {tab === 'agenda' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Dia</label>
              <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className={inputCls} />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 pb-2">
              {isLoadingAppts ? 'Carregando...' : `${appointments.length} consulta(s) agendada(s)`}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl divide-y divide-stone-200 dark:divide-slate-700">
            {isLoadingAppts ? (
              <div className="p-4 text-center text-slate-500">Carregando horários...</div>
            ) : daySlots.length > 0 ? (
              daySlots.map(({ t, a }) => (
                <div key={t} className="flex items-center gap-4 px-4 py-3 text-sm">
                  <span className="w-12 font-mono font-bold">{t}</span>
                  {a ? (
                    <>
                      <div className="flex-1">
                        <span className="font-bold">{a.name}</span>
                        <span className="text-slate-500 dark:text-slate-400"> · {a.service} · {a.phone}</span>
                      </div>
                      <button onClick={() => cancelAppt(a.id)} className="text-red-600 text-xs hover:underline font-medium">
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <span className="flex-1 text-slate-400 italic">Livre</span>
                  )}
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-slate-500">
                Nenhum horário configurado. Defina seus horários na aba Perfil.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA: LEMBRETES */}
      {tab === 'lembretes' && (
        <ReminderTab reminders={reminders} isLoading={isLoadingReminders} onAdd={addReminder} onDelete={deleteReminder} />
      )}

      {/* ABA: SERVIÇOS */}
      {tab === 'servicos' && (
        <ServicesTab
          services={services}
          isLoading={isLoadingServices}
          onAdd={addService}
          onUpdate={updateService}
          onRemove={removeService}
        />
      )}

      {/* ABA: PERFIL */}
      {tab === 'perfil' && <ProfileTab user={user} showToast={showToast} />}

      <Toast msg={msg} visible={visible} />
    </div>
  );
}

// ==========================================
// PERFIL
// ==========================================
function ProfileTab({ user, showToast }: { user: AdminUser; showToast: (msg: string) => void }) {
  // A aba só monta com a sessão já carregada, então o estado inicial vem direto do usuário
  const [form, setForm] = useState({
    name: user.name ?? '',
    address: user.address ?? '',
    phone: formatPhone(user.phone ?? ''),
    status: user.status ?? true,
    timeZone: user.timeZone || 'America/Sao_Paulo',
    specialty: user.specialty ?? '',
  });
  const [times, setTimes] = useState<string[]>(user.times ?? []);
  const [showTimes, setShowTimes] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleTime = (t: string) =>
    setTimes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].sort()));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim()) return showToast('O nome é obrigatório.');

    const phoneDigits = extractPhoneNumber(form.phone);
    if (phoneDigits && phoneDigits.length < 10) {
      return showToast('Telefone inválido. Informe DDD e número.');
    }

    setSaving(true);
    const { error } = await authClient.updateUser({
      name: form.name.trim(),
      address: form.address.trim(),
      phone: phoneDigits,
      status: form.status,
      timeZone: form.timeZone,
      specialty: form.specialty.trim(),
      times,
    });
    setSaving(false);

    if (error) {
      console.error('Erro ao salvar perfil:', error);
      return showToast(error.message ?? 'Falha ao atualizar o perfil.');
    }
    showToast('Perfil atualizado com sucesso!');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 max-w-xl space-y-4"
    >
      <div>
        <label className="text-sm font-medium block mb-1">Nome completo</label>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Digite o nome da clínica ou do profissional..."
          className={inputCls}
        />
      </div>

      <div>
        <label className="text-sm font-medium block mb-1">Especialidade</label>
        <input
          value={form.specialty}
          onChange={(e) => setForm({ ...form, specialty: e.target.value })}
          placeholder="Ex.: Odontologia"
          className={inputCls}
        />
      </div>

      <div>
        <label className="text-sm font-medium block mb-1">Endereço</label>
        <input
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          placeholder="Digite o endereço da clínica..."
          className={inputCls}
        />
      </div>

      <div>
        <label className="text-sm font-medium block mb-1">Telefone</label>
        <input
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })}
          placeholder="(21) 99999-9999"
          inputMode="tel"
          className={inputCls}
        />
      </div>

      <div>
        <label className="text-sm font-medium block mb-1">Status da clínica</label>
        <select
          value={form.status ? 'active' : 'inactive'}
          onChange={(e) => setForm({ ...form, status: e.target.value === 'active' })}
          className={inputCls}
        >
          <option value="active">ATIVO (clínica aberta)</option>
          <option value="inactive">INATIVO (clínica fechada)</option>
        </select>
      </div>

      <div>
        <label className="text-sm font-medium block mb-1">Configurar horário</label>
        <button
          type="button"
          onClick={() => setShowTimes((v) => !v)}
          aria-expanded={showTimes}
          className="w-full text-left rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm hover:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600"
        >
          {times.length
            ? `${times.length} horário(s) selecionado(s) — clique para ${showTimes ? 'fechar' : 'editar'}`
            : 'Clique aqui para selecionar horários'}
        </button>

        {showTimes && (
          <div className="mt-3">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Clique nos horários para marcar ou desmarcar:
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {ALL_SLOTS.map((t) => {
                const selected = times.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTime(t)}
                    aria-pressed={selected}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-mono transition-colors ${
                      selected
                        ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/30 text-teal-800 dark:text-teal-300 font-bold'
                        : 'border-stone-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-teal-600'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="text-sm font-medium block mb-1">Selecione o fuso horário</label>
        <select
          value={form.timeZone}
          onChange={(e) => setForm({ ...form, timeZone: e.target.value })}
          className={inputCls}
        >
          {TZ.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saving ? 'Salvando...' : 'Salvar alterações'}
      </button>
    </form>
  );
}

// ==========================================
// SUB-COMPONENTES
// ==========================================
function ReminderTab({
  reminders,
  isLoading,
  onAdd,
  onDelete,
}: {
  reminders: Reminder[];
  isLoading: boolean;
  onAdd: (desc: string) => void;
  onDelete: (id: string) => void;
}) {
  const [text, setText] = useState('');
  const handleAdd = () => {
    onAdd(text);
    setText('');
  };

  if (isLoading) return <p className="text-center text-slate-500">Carregando lembretes...</p>;

  return (
    <div className="max-w-xl space-y-4">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          placeholder="Escreva um lembrete"
          className={`flex-1 ${inputCls}`}
        />
        <button onClick={handleAdd} className="rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium">
          Adicionar
        </button>
      </div>
      <ul className="space-y-2">
        {reminders.length ? (
          reminders.map((r) => (
            <li
              key={r.id}
              className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl px-4 py-3 flex items-center gap-3"
            >
              <span className="flex-1 text-sm">{r.description}</span>
              <button onClick={() => onDelete(r.id)} className="text-red-600 text-xs hover:underline font-medium">
                Excluir
              </button>
            </li>
          ))
        ) : (
          <li className="text-slate-500 text-sm">Nenhum lembrete. Anote aqui o que não pode esquecer.</li>
        )}
      </ul>
    </div>
  );
}

function ServicesTab({
  services,
  isLoading,
  onAdd,
  onUpdate,
  onRemove,
}: {
  services: Service[];
  isLoading: boolean;
  onAdd: (n: string, p: number, d: number) => Promise<boolean>;
  onUpdate: (id: string, n: string, p: number, d: number) => Promise<boolean>;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('30');
  const [editingId, setEditingId] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setPrice('');
    setDuration('30');
    setEditingId(null);
  };

  const startEdit = (s: Service) => {
    setEditingId(s.id);
    setName(s.name);
    setPrice(String(Number(s.price)));
    setDuration(String(s.duration));
  };

  const handleSubmit = async () => {
    const p = parseFloat(price.replace(',', '.'));
    const d = Math.max(30, parseInt(duration, 10) || 30);
    const ok = editingId ? await onUpdate(editingId, name, p, d) : await onAdd(name, p, d);
    if (ok) reset();
  };

  if (isLoading) return <p className="text-center text-slate-500">Carregando serviços...</p>;

  return (
    <div className="max-w-xl space-y-4">
      <div className="grid grid-cols-[1fr_6rem_6rem] gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Limpeza dos dentes" className={inputCls} />
        <input
          type="number" min="0" step="0.01" value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Preço R$" className={inputCls}
        />
        <input
          type="number" min="30" step="30" value={duration}
          onChange={(e) => setDuration(e.target.value)}
          placeholder="Min" aria-label="Duração em minutos" className={inputCls}
        />
      </div>
      <div className="flex gap-2">
        <button onClick={handleSubmit} className="rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium">
          {editingId ? 'Salvar' : 'Adicionar'}
        </button>
        {editingId && (
          <button onClick={reset} className="rounded-lg border border-stone-300 dark:border-slate-600 px-4 py-2 text-sm">
            Cancelar
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl divide-y divide-stone-200 dark:divide-slate-700">
        {services.length ? (
          services.map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="flex-1">
                {s.name}
                <span className="text-slate-500 dark:text-slate-400"> · {s.duration} min</span>
              </span>
              <b>{Number(s.price) ? money(Number(s.price)) : 'Grátis'}</b>
              <button onClick={() => startEdit(s)} className="text-teal-700 dark:text-teal-300 text-xs hover:underline font-medium">
                Editar
              </button>
              <button onClick={() => onRemove(s.id)} className="text-red-600 text-xs hover:underline font-medium">
                Remover
              </button>
            </div>
          ))
        ) : (
          <p className="px-4 py-3 text-sm text-slate-500">Nenhum serviço ainda. Adicione o primeiro acima.</p>
        )}
      </div>
    </div>
  );
}