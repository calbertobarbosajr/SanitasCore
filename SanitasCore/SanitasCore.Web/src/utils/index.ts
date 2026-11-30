export const esc = (s: string | null | undefined) => 
  String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

export const money = (v: number) => 
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const iso = (d = new Date(), n = 0) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export const fdate = (s: string) => s.split('-').reverse().join('/');

export const TZ = [
  ['America/Noronha', 'Fernando de Noronha (UTC−2)'],
  ['America/Sao_Paulo', 'Brasília (UTC−3)'],
  ['America/Manaus', 'Amazonas (UTC−4)'],
  ['America/Rio_Branco', 'Acre (UTC−5)'],
] as const;

export const generateSlots = (p: { start: string; end: string }) => {
  const out: string[] = [];
  let [h, m] = p.start.split(':').map(Number);
  const [eh, em] = p.end.split(':').map(Number);
  while (h * 60 + m < eh * 60 + em) {
    out.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    m += 30;
    if (m >= 60) { h++; m -= 60; }
  }
  return out;
};