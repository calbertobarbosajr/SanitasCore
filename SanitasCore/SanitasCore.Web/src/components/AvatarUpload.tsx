// SanitasCore.Web\src\components\AvatarUpload.tsx
import { useState } from 'react';
import { useSession } from '../lib/auth-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export function AvatarUpload({ image, showToast }: { image: string | null; showToast: (msg: string) => void }) {
  const { refetch } = useSession();
  const [preview, setPreview] = useState(image);
  const [loading, setLoading] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      input.value = '';
      return showToast('Use uma imagem JPG ou PNG de até 2 MB.');
    }

    setLoading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch(`${API_URL}/api/profile/avatar`, { method: 'POST', credentials: 'include', body });
      const data = await res.json();
      if (!res.ok) return showToast(data.error ?? 'Falha ao alterar imagem.');
      setPreview(data.image);
      await refetch();
      showToast('Foto atualizada!');
    } catch {
      showToast('Falha ao alterar imagem.');
    } finally {
      setLoading(false);
      input.value = '';
    }
  };

  return (
    <div className="flex items-center gap-4">
      {preview ? (
        <img src={preview} alt="Foto de perfil" className="h-24 w-24 rounded-full object-cover bg-slate-200" />
      ) : (
        <div className="h-24 w-24 rounded-full bg-slate-200 dark:bg-slate-700 grid place-items-center text-xs text-slate-500">
          Sem foto
        </div>
      )}
      <label className="cursor-pointer rounded-lg border border-stone-300 dark:border-slate-600 px-4 py-2 text-sm focus-within:ring-2 focus-within:ring-teal-600">
        {loading ? 'Enviando...' : 'Alterar foto'}
        <input type="file" accept="image/jpeg,image/png" onChange={handleChange} disabled={loading} className="sr-only" />
      </label>
    </div>
  );
}
