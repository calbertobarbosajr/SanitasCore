// SanitasCore.Api\tests\integration\subscription-limits.integration.test.mjs
//
// Uso: npm run test:limits ESSENCIAL | PROFISSIONAL | CLINICA
// O plano do usuário de teste no banco precisa ser o mesmo do argumento.

const API = process.env.TEST_API_URL || 'http://localhost:3001';
const ORIGIN = process.env.TEST_ORIGIN || 'http://localhost:5173';

// Conta usada SOMENTE para testes locais
const TEST_EMAIL = process.env.TEST_USER_EMAIL || 'testeplano@email.com';
const TEST_PASSWORD = process.env.TEST_USER_PASSWORD || 'senha123';

// A API chama o plano de PROFESSIONAL
const arg = (process.argv[2] || 'ESSENCIAL').toUpperCase();
const TARGET_PLAN = arg === 'PROFISSIONAL' ? 'PROFESSIONAL' : arg;

const LIMITS = {
  ESSENCIAL:    { services: 1,        extras: 0, reminders: false, appointments: 30 },
  PROFESSIONAL: { services: Infinity, extras: 0, reminders: true,  appointments: Infinity },
  CLINICA:      { services: Infinity, extras: 9, reminders: true,  appointments: Infinity },
};

const limits = LIMITS[TARGET_PLAN];
if (!limits) {
  console.error('❌ Plano inválido. Use ESSENCIAL, PROFISSIONAL ou CLINICA.');
  process.exit(1);
}

let cookie = '';
let failures = 0;
const created = []; // tudo que o teste criar é apagado no final

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, res };
}

function report(passed, message) {
  if (!passed) failures++;
  console.log(`${passed ? '✅' : '❌'} ${message}`);
}

/**
 * Tenta criar `attempts` itens.
 * blockAt = quantos devem ser aceitos antes do 403 (null = nenhum bloqueio)
 */
async function fill(label, path, makeBody, attempts, blockAt) {
  let ok = 0;
  let last;
  for (; ok < attempts; ok++) {
    last = await call('POST', path, makeBody(ok));
    if (last.status !== 201) break;
    created.push(`${path.startsWith('/api/public') ? '/api/appointments' : path}/${last.data.id}`);
  }

  const detail = ok < attempts ? ` (status ${last.status}: ${JSON.stringify(last.data?.error)})` : '';
  const passed = blockAt === null ? ok === attempts : ok === blockAt && last?.status === 403;
  const expected = blockAt === null ? 'sem bloqueio' : `bloqueio após ${blockAt}`;
  report(passed, `${label}: criou ${ok}, esperado ${expected}${detail}`);
}

// Quantos ainda cabem no limite, considerando o que a conta já tem
const remaining = (limit, existing) => (limit === Infinity ? null : Math.max(0, limit - existing));

console.log(`\n🚀 Testando o plano: ${TARGET_PLAN}\n`);

const login = await call('POST', '/api/auth/sign-in/email', { email: TEST_EMAIL, password: TEST_PASSWORD });
if (login.status !== 200) {
  console.error(`❌ Login falhou (${login.status}): ${login.data?.message ?? 'verifique as credenciais'}`);
  process.exit(1);
}
cookie = login.res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const userId = login.data.user.id;

const { plan } = (await call('GET', '/api/subscription')).data;
if (plan !== TARGET_PLAN) {
  console.error(`❌ O plano no banco é ${plan}, mas o teste é para ${TARGET_PLAN}. Altere o plano e rode de novo.`);
  process.exit(1);
}

try {
  // 1. Serviços
  const services = (await call('GET', '/api/services')).data.length;
  const serviceBlock = remaining(limits.services, services);
  await fill('Serviços', '/api/services',
    (i) => ({ name: `TESTE SRV ${i}`, price: 10, duration: 30 }),
    serviceBlock === null ? 3 : serviceBlock + 1, serviceBlock);

  // 2. Profissionais extras (o dono da conta não entra na lista)
  const team = (await call('GET', '/api/professionals')).data.length;
  const teamBlock = remaining(limits.extras, team);
  await fill('Profissionais extras', '/api/professionals',
    (i) => ({ name: `TESTE PROF ${i}` }), teamBlock + 1, teamBlock);

  // 3. Lembretes
  await fill('Lembretes', '/api/reminders',
    () => ({ description: 'TESTE LEMBRETE' }),
    limits.reminders ? 2 : 1, limits.reminders ? null : 0);

  // 4. Consultas no mês (janeiro de 2030, uma por dia)
  const provider = (await call('GET', `/api/public/providers/${userId}`)).data;
  const serviceId = provider.services[0]?.id;

  if (!serviceId) {
    report(false, 'Consultas: a conta não tem nenhum serviço ativo.');
  } else {
    const time = provider.times?.[0] ?? '09:00';
    await fill('Consultas no mês', `/api/public/providers/${userId}/appointments`,
      (i) => ({
        name: 'TESTE', email: 'teste@email.com', phone: '21999990000', time, serviceId,
        date: `2030-01-${String(i + 1).padStart(2, '0')}`,
      }),
      31, limits.appointments === Infinity ? null : limits.appointments);
  }
} finally {
  console.log('\n🧹 Limpando dados de teste...');
  // Ordem inversa: consultas antes dos serviços
  for (const path of created.reverse()) await call('DELETE', path);
  console.log(failures ? `⚠️ ${failures} verificação(ões) falharam.\n` : '✅ Todos os testes passaram.\n');
  if (failures) process.exitCode = 1;
}