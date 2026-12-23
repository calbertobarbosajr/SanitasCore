// SanitasCore\SanitasCore.Web\src\hooks\usePlan.ts
import { useEffect, useState } from 'react';
import type { Plan } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/** plan é null enquanto carrega (ou se a consulta falhar) */
export function usePlan() {
  const [data, setData] = useState<{ plan: Plan | null; cancelAtPeriodEnd: boolean }>({
    plan: null,
    cancelAtPeriodEnd: false,
  });

  useEffect(() => {
    fetch(`${API_URL}/api/subscription`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(setData)
      .catch((err) => console.error('Erro ao consultar plano:', err));
  }, []);

  return data;
}