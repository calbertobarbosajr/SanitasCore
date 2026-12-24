// SanitasCore\SanitasCore.Api\src\tests\integration\subscription-limits.integration.test.mjs

// Uso: node testar-limites.mjs email@teste.com senha ESSENCIAL
// Ou: node testar-limites.mjs email@teste.com senha PROFISSIONAL
// Ou: node testar-limites.mjs email@teste.com senha CLINICA

// Usa a variável de ambiente ou um fallback seguro
const API = process.env.TEST_API_URL || 'http://localhost:3001'; // Corrigido de API_URL para API
const ORIGIN = process.env.TEST_ORIGIN || 'http://localhost:5173';

// Credenciais de teste (Hardcoded para teste local rápido)
const TEST_EMAIL = "essencial@email.com.br";
const TEST_PASSWORD = "Essencial"; // Certifique-se que esta é a senha correta deste usuário
const TARGET_PLAN = process.argv[2] || 'ESSENCIAL'; 

if (!TEST_EMAIL || !TEST_PASSWORD) {
  console.error('❌ Erro: Defina TEST_USER_EMAIL e TEST_USER_PASSWORD');
  process.exit(1);
}

let cookie = '';

async function call(method, path, body) {
  const res = await fetch(API + path, { // Agora 'API' está definido corretamente
    method,
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, res };
}

// Corrigido: TARGET_PLAN em vez de targetPlan
console.log(`\n🚀 Iniciando teste para o plano: ${TARGET_PLAN}\n`);

// Corrigido: TEST_EMAIL e TEST_PASSWORD em vez de email e password
const login = await call('POST', '/api/auth/sign-in/email', { email: TEST_EMAIL, password: TEST_PASSWORD });
if (login.status !== 200) throw new Error(`Login falhou (${login.status}): ${login.data?.message || 'Credenciais inválidas'}`);

cookie = login.res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const userId = login.data.user.id;

// Verifica se o plano no banco corresponde ao que queremos testar
const currentSub = (await call('GET', '/api/subscription')).data;
if (currentSub.plan !== TARGET_PLAN) {
  console.error(`⚠️ AVISO: O plano no banco é ${currentSub.plan}, mas você pediu para testar ${TARGET_PLAN}.`);
  console.error('Altere o plano no banco de dados antes de rodar este script.\n');
}

const created = [];

async function fill(label, path, makeBody, maxAttempts, expectedToFailAt) {
  let ok = 0;
  for (; ok < maxAttempts; ok++) {
    const r = await call('POST', path, makeBody(ok));
    if (r.status !== 201) {
      if (ok === expectedToFailAt) {
        console.log(`✅ ${label}: Bloqueado corretamente em ${ok} (Status ${r.status}: ${r.data?.error})`);
      } else {
        console.log(`❌ ${label}: Bloqueado inesperadamente em ${ok} (Status ${r.status}: ${r.data?.error})`);
      }
      return;
    }
    created.push(`${path}/${r.data.id}`);
  }
  if (expectedToFailAt === null) {
    console.log(`✅ ${label}: ${ok} criado(s) com sucesso (Sem bloqueio, conforme esperado)`);
  } else {
    console.log(`❌ ${label}: Deveria ter bloqueado em ${expectedToFailAt}, mas criou ${ok} sem bloqueio.`);
  }
}

try {
  // 1. Teste de Serviços
  const beforeServices = (await call('GET', '/api/services')).data.length;
  const serviceLimit = TARGET_PLAN === 'ESSENCIAL' ? 1 : 99; 
  console.log(`\n--- Teste de Serviços (Limite do plano: ${TARGET_PLAN === 'ESSENCIAL' ? 1 : 'Ilimitado'}) ---`);
  await fill('Serviços', '/api/services', (i) => ({ name: `TESTE SRV ${i}`, price: 10, duration: 30 }), serviceLimit + 2, TARGET_PLAN === 'ESSENCIAL' ? 1 : null);

  // 2. Teste de Profissionais Extras
  const profLimit = TARGET_PLAN === 'CLINICA' ? 9 : 0;
  console.log(`\n--- Teste de Profissionais Extras (Limite de extras: ${profLimit}) ---`);
  await fill('Profissionais Extras', '/api/professionals', (i) => ({ name: `TESTE PROF ${i}` }), profLimit + 2, profLimit);

  // 3. Teste de Lembretes
  console.log(`\n--- Teste de Lembretes (Permitido: ${TARGET_PLAN !== 'ESSENCIAL'}) ---`);
  await fill('Lembretes', '/api/reminders', () => ({ description: 'TESTE LEMBRETE' }), 2, TARGET_PLAN === 'ESSENCIAL' ? 0 : null);

  // 4. Teste de Consultas (Agendamentos)
  const provider = (await call('GET', `/api/public/providers/${userId}`)).data;
  const serviceId = provider.services[0]?.id;
  
  if (!serviceId) {
    console.log('\n⚠️ Consultas: Cadastre pelo menos 1 serviço manualmente antes de testar agendamentos.');
  } else {
    const time = provider.times?.[0] ?? '09:00';
    const apptLimit = TARGET_PLAN === 'ESSENCIAL' ? 30 : 35; 
    
    console.log(`\n--- Teste de Consultas no Mês (Limite: ${TARGET_PLAN === 'ESSENCIAL' ? 30 : 'Ilimitado'}) ---`);
    
    let apptCreated = 0;
    let lastRes = null;
    for (let day = 1; day <= apptLimit; day++) {
      const date = `2030-01-${String(day).padStart(2, '0')}`;
      lastRes = await call('POST', `/api/public/providers/${userId}/appointments`, {
        name: 'TESTE', email: 'teste@email.com', phone: '21999990000', date, time, serviceId,
      });
      if (lastRes.status !== 201) break;
      apptCreated++;
      created.push(`/api/appointments/${lastRes.data.id}`);
    }

    if (TARGET_PLAN === 'ESSENCIAL' && apptCreated === 30 && lastRes.status !== 201) {
      console.log(`✅ Consultas: Bloqueado corretamente em 30 (Status ${lastRes.status}: ${lastRes.data?.error})`);
    } else if (TARGET_PLAN !== 'ESSENCIAL' && apptCreated === 35) {
      console.log(`✅ Consultas: 35 criadas com sucesso (Ilimitado funcionando)`);
    } else {
      console.log(`❌ Consultas: Comportamento inesperado. Criou ${apptCreated}. Último status: ${lastRes?.status}`);
    }
  }

} finally {
  console.log('\n🧹 Limpando dados de teste...');
  for (const path of created.reverse()) {
    await call('DELETE', path);
  }
  console.log('✅ Dados de teste apagados.\n');
}