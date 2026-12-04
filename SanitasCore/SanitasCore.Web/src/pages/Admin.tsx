import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSanitasStore } from '../hooks/useSanitasStore';
import { useToast, Toast } from '../components/Toast';
// import { esc, money, iso, generateSlots, TZ, fdate } from '../utils';
import { esc, money, iso, generateSlots, TZ } from '../utils';
import type { Reminder, ServiceItem } from '../types';

export function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'agenda' | 'lembretes' | 'servicos' | 'perfil') || 'agenda';
  
  const [tab, setTab] = useState(initialTab);
  const [selectedDate, setSelectedDate] = useState(iso());
  
  const { getCurrentUser, state, updateState } = useSanitasStore();
  const { msg, visible, showToast } = useToast();
  
  const user = getCurrentUser();
  if (!user) return <div className="p-8 text-center text-slate-500">Faça login ou cadastre-se primeiro.</div>;

  const handleTabChange = (newTab: typeof tab) => {
    setTab(newTab);
    setSearchParams({ tab: newTab });
  };

  // --- Lógica da Agenda ---
  const daySlots = generateSlots(user).map(t => ({
    t,
    a: state.appts.find(a => a.pid === user.id && a.date === selectedDate && a.time === t)
  }));

  const cancelAppt = (id: string) => {
    updateState({ appts: state.appts.filter(a => a.id !== id) });
    showToast('Agendamento cancelado.');
  };

  // --- Lógica de Lembretes ---
  const addReminder = (text: string) => {
    if (!text.trim()) return;
    const newReminder: Reminder = { id: 'r' + Date.now(), text: text.trim(), done: false };
    updateState({ reminders: [newReminder, ...state.reminders] });
  };

  const toggleReminder = (id: string, done: boolean) => {
    updateState({
      reminders: state.reminders.map(r => r.id === id ? { ...r, done } : r)
    });
  };

  const deleteReminder = (id: string) => {
    updateState({ reminders: state.reminders.filter(r => r.id !== id) });
  };

  // --- Lógica de Serviços ---
  const addService = (name: string, price: number) => {
    if (!name.trim() || isNaN(price) || price < 0) {
      return showToast('Informe o nome e o preço do serviço.');
    }
    const newService: ServiceItem = { n: name.trim(), p: price };
    const updatedUser = { ...user, services: [...user.services, newService] };
    updateState({
      providers: state.providers.map(p => p.id === user.id ? updatedUser : p)
    });
  };

  const removeService = (index: number) => {
    const newServices = [...user.services];
    newServices.splice(index, 1);
    const updatedUser = { ...user, services: newServices };
    updateState({
      providers: state.providers.map(p => p.id === user.id ? updatedUser : p)
    });
  };

  // --- Lógica de Perfil ---
  const [profileForm, setProfileForm] = useState({
    name: user.name, addr: user.addr, active: user.active, tz: user.tz, start: user.start, end: user.end
  });

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.start >= profileForm.end) {
      return showToast('O fim do atendimento deve ser depois do início.');
    }
    const updatedUser = { ...user, ...profileForm, name: profileForm.name.trim() || user.name };
    updateState({
      providers: state.providers.map(p => p.id === user.id ? updatedUser : p)
    });
    showToast('Perfil salvo com sucesso.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">{esc(user.name)}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user.type === 'clinica' ? 'Clínica' : 'Profissional'} · Plano {state.plan} · {user.active ? 'Ativo' : 'Inativo'}
          </p>
        </div>
      </div>

      <div className="flex gap-1 border-b border-stone-200 dark:border-slate-700 overflow-x-auto">
        {(['agenda', 'lembretes', 'servicos', 'perfil'] as const).map(k => (
          <button key={k} onClick={() => handleTabChange(k)}
            className={`px-4 py-2 text-sm border-b-2 -mb-px capitalize ${tab === k ? 'border-teal-600 text-teal-800 dark:text-teal-300 font-bold' : 'border-transparent text-slate-500'}`}>
            {k}
          </button>
        ))}
      </div>

      {/* ABA: AGENDA */}
      {tab === 'agenda' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Dia</label>
              <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 pb-2">
              {daySlots.filter(x => x.a).length} consulta{daySlots.filter(x => x.a).length === 1 ? '' : 's'} · {daySlots.filter(x => !x.a).length} horário{daySlots.filter(x => !x.a).length === 1 ? '' : 's'} livre
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl divide-y divide-stone-200 dark:divide-slate-700">
            {daySlots.map(({ t, a }) => (
              <div key={t} className="flex items-center gap-4 px-4 py-3 text-sm">
                <span className="w-12 font-mono font-bold">{t}</span>
                {a ? (
                  <>
                    <div className="flex-1">
                      <span className="font-bold">{esc(a.name)}</span>
                      <span className="text-slate-500 dark:text-slate-400"> · {esc(a.service)} · {esc(a.phone)}</span>
                    </div>
                    <button onClick={() => cancelAppt(a.id)} className="text-red-600 text-xs hover:underline font-medium">Cancelar</button>
                  </>
                ) : <span className="flex-1 text-slate-400 italic">Livre</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA: LEMBRETES */}
      {tab === 'lembretes' && (
        <ReminderTab 
          reminders={state.reminders} 
          onAdd={addReminder} 
          onToggle={toggleReminder} 
          onDelete={deleteReminder} 
        />
      )}

      {/* ABA: SERVIÇOS */}
      {tab === 'servicos' && (
        <ServicesTab 
          services={user.services} 
          onAdd={addService} 
          onRemove={removeService} 
        />
      )}

      {/* ABA: PERFIL */}
      {tab === 'perfil' && (
        <form onSubmit={saveProfile} className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl p-5 max-w-xl space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Nome da clínica ou do profissional</label>
            <input value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Endereço</label>
            <input value={profileForm.addr} onChange={e => setProfileForm({...profileForm, addr: e.target.value})} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Status</label>
              <select value={profileForm.active ? '1' : '0'} onChange={e => setProfileForm({...profileForm, active: e.target.value === '1'})} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600">
                <option value="1">Ativo</option>
                <option value="0">Inativo</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Fuso horário</label>
              <select value={profileForm.tz} onChange={e => setProfileForm({...profileForm, tz: e.target.value})} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600">
                {TZ.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Início do atendimento</label>
              <input type="time" value={profileForm.start} onChange={e => setProfileForm({...profileForm, start: e.target.value})} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Fim do atendimento</label>
              <input type="time" value={profileForm.end} onChange={e => setProfileForm({...profileForm, end: e.target.value})} className="w-full rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
          </div>
          <button type="submit" className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2">
            Salvar perfil
          </button>
        </form>
      )}

      <Toast msg={msg} visible={visible} />
    </div>
  );
}

// --- Sub-componentes para manter o Admin.tsx limpo ---

function ReminderTab({ reminders, onAdd, onToggle, onDelete }: { 
  reminders: Reminder[], onAdd: (t: string) => void, onToggle: (id: string, done: boolean) => void, onDelete: (id: string) => void 
}) {
  const [text, setText] = useState('');
  const handleAdd = () => { onAdd(text); setText(''); };

  return (
    <div className="max-w-xl space-y-4">
      <div className="flex gap-2">
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAdd()} placeholder="Escreva um lembrete" className="flex-1 rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        <button onClick={handleAdd} className="rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium">Adicionar</button>
      </div>
      <ul className="space-y-2">
        {reminders.length ? reminders.map(r => (
          <li key={r.id} className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl px-4 py-3 flex items-center gap-3">
            <input type="checkbox" checked={r.done} onChange={e => onToggle(r.id, e.target.checked)} className="h-4 w-4 accent-teal-700 rounded" />
            <span className={`flex-1 text-sm ${r.done ? 'line-through text-slate-400' : ''}`}>{esc(r.text)}</span>
            <button onClick={() => onDelete(r.id)} className="text-red-600 text-xs hover:underline font-medium">Excluir</button>
          </li>
        )) : <li className="text-slate-500 text-sm">Nenhum lembrete. Anote aqui o que não pode esquecer.</li>}
      </ul>
    </div>
  );
}

function ServicesTab({ services, onAdd, onRemove }: { 
  services: ServiceItem[], onAdd: (n: string, p: number) => void, onRemove: (i: number) => void 
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');

  const handleAdd = () => {
    onAdd(name, parseFloat(price));
    setName('');
    setPrice('');
  };

  return (
    <div className="max-w-xl space-y-4">
      <div className="grid grid-cols-[1fr_7rem_auto] gap-2">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Ex.: Limpeza dos dentes" className="rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        <input type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="Preço R$" className="rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        <button onClick={handleAdd} className="rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 text-sm font-medium">Adicionar</button>
      </div>
      <div className="bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-2xl divide-y divide-stone-200 dark:divide-slate-700">
        {services.length ? services.map((s, i) => (
          <div key={i} className="flex items-center px-4 py-3 text-sm">
            <span className="flex-1">{esc(s.n)}</span>
            <b className="mr-4">{s.p ? money(s.p) : 'Grátis'}</b>
            <button onClick={() => onRemove(i)} className="text-red-600 text-xs hover:underline font-medium">Remover</button>
          </div>
        )) : <p className="px-4 py-3 text-sm text-slate-500">Nenhum serviço ainda. Adicione o primeiro acima.</p>}
      </div>
    </div>
  );
}