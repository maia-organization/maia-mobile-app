const email = process.env.MAIA_E2E_EMAIL;
const password = process.env.MAIA_E2E_PASSWORD;
const testApi = 'http://127.0.0.1:3000';

if (!email?.endsWith('@example.invalid') || !password) {
  throw new Error('Définir MAIA_E2E_EMAIL avec @example.invalid et MAIA_E2E_PASSWORD.');
}

async function request(path, method, body, token) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${testApi}${path}`, {
    method,
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000)
  });
  return { status: response.status, result: await response.json() };
}

let account = await request('/auth/login', 'POST', { email, password });
if (account.status === 401 && account.result.error?.code === 'INVALID_CREDENTIALS') {
  account = await request('/auth/register', 'POST', {
    email,
    password,
    name: 'Référence Maïa',
    goal: 'regularite',
    level: 'debutante',
    cycle_length: 28,
    cycle_start_date: new Date().toISOString().slice(0, 10)
  });
}

const token = account.result.data?.token;
if (!token) throw new Error(`Compte de test indisponible (HTTP ${account.status}).`);

const privacy = await request(
  '/privacy/settings',
  'PUT',
  {
    default_run_visibility: 'private',
    profile_visibility: 'private',
    show_cycle: false,
    show_stats: false
  },
  token
);
if (!privacy.result.success) {
  throw new Error(`Préférences de test indisponibles (HTTP ${privacy.status}).`);
}
console.log('Compte Maestro prêt sur l’API de test.');
