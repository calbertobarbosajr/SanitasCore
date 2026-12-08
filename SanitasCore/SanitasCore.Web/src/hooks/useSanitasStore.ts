// SanitasCore.Web\src\hooks\useSanitasStore.ts
import { useState, useEffect, useCallback } from 'react';
// import type { AppState, Provider, Appointment, Reminder } from '../types';
import type { AppState, Provider, Appointment } from '../types';
import { iso, generateSlots } from '../utils';

const SEED_DATA: AppState = {
  providers: [
    { id: 'c1', type: 'clinica', name: 'Clínica Sorriso Vivo', spec: 'Odontologia', addr: 'Av. Atlântica, 1200 – Rio de Janeiro/RJ', active: true, start: '08:00', end: '18:00', tz: 'America/Sao_Paulo', services: [{ n: 'Limpeza dental', p: 150 }, { n: 'Orçamento', p: 0 }] },
    { id: 'p1', type: 'profissional', name: 'Dra. Marina Duarte', spec: 'Dermatologia', addr: 'R. das Laranjeiras, 340 – Rio de Janeiro/RJ', active: true, start: '09:00', end: '17:00', tz: 'America/Sao_Paulo', services: [{ n: 'Consulta', p: 320 }] },
  ],
  appts: [],
  reminders: [{ id: 'r1', text: 'Confirmar consultas de amanhã', done: false }],
  me: 'c1',
  plan: 'Profissional'
};

// Gera alguns agendamentos de exemplo
const initAppts: Appointment[] = [];
SEED_DATA.providers.forEach((p, i) => {
  [0, 1, 2].forEach(d => {
    const slots = generateSlots(p);
    [1, 3, 4].forEach(k => {
      if (slots[k]) {
        initAppts.push({
          id: `s${initAppts.length}`, pid: p.id, date: iso(new Date(), d), time: slots[k],
          name: ['Ana Souza', 'Bruno Lima', 'Carla Mota'][(k + i) % 3],
          email: 'paciente@email.com', phone: '(21) 99999-0000', service: p.services[0].n
        });
      }
    });
  });
});
SEED_DATA.appts = initAppts;

export function useSanitasStore() {
  const [state, setState] = useState<AppState>(() => {
    try {
      const r = localStorage.getItem('sanitas_core_db');
      return r ? JSON.parse(r) : SEED_DATA;
    } catch {
      return SEED_DATA;
    }
  });

  useEffect(() => {
    localStorage.setItem('sanitas_core_db', JSON.stringify(state));
  }, [state]);

  const updateState = useCallback((newState: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...newState }));
  }, []);

  const getProvider = useCallback((id: string) => state.providers.find(p => p.id === id), [state.providers]);
  const getCurrentUser = useCallback(() => getProvider(state.me || ''), [getProvider, state.me]);
  const isTaken = useCallback((p: Provider, date: string, time: string) => 
    state.appts.find(a => a.pid === p.id && a.date === date && a.time === time), [state.appts]);

  return { state, updateState, getProvider, getCurrentUser, isTaken };
}