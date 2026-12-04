// import { useEffect, useState } from 'react';
import { useState } from 'react';

export function useToast() {
  const [msg, setMsg] = useState('');
  const [visible, setVisible] = useState(false);

  const showToast = (message: string) => {
    setMsg(message);
    setVisible(true);
    setTimeout(() => setVisible(false), 3500);
  };

  return { msg, visible, showToast };
}

export function Toast({ msg, visible }: { msg: string; visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 max-w-sm bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-sm px-4 py-3 rounded-xl shadow-lg z-50 transition-opacity">
      {msg}
    </div>
  );
}