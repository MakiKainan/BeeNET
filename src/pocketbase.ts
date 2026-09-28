// Fake PocketBase client for the static Vercel demo: same API surface the app uses,
// data lives in this browser's localStorage and is seeded from store.ts.
// ponytail: no real auth or sharing between visitors; swap back to `new PocketBase(url)` for a real backend.
import { USER_PROFILES, INITIAL_POSTS, INITIAL_SESSIONS, INITIAL_TASKS } from './store';

type Rec = Record<string, any>;
const KEY = 'beenet_demo_db_v1';
const PASSWORDS = ['user123', 'admin123', 'mod123'];

function seed(): Record<string, Rec[]> {
  const t = Date.now();
  const stamp = <T extends object>(list: T[], extra: Rec = {}) =>
    list.map((r, i) => ({ ...r, ...extra, created: new Date(t - i * 1000).toISOString() }));
  const users = USER_PROFILES.map((u, i) => ({ ...u, id: `user_${i + 1}`, password: PASSWORDS[i] }));
  return {
    users: stamp(users),
    forum_posts: stamp(INITIAL_POSTS),
    game_sessions: stamp(INITIAL_SESSIONS),
    tasks: stamp(INITIAL_TASKS, { userId: users[0].id }),
    schedules: [],
  };
}

function load(): Record<string, Rec[]> {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return seed();
}

const db = load();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {}
};

// Supports only what the app sends: `a = "x" && b = "y"`.
function matches(rec: Rec, filter?: string) {
  if (!filter) return true;
  return filter.split('&&').every(part => {
    const m = part.match(/^\s*(\w+)\s*=\s*"(.*)"\s*$/);
    return !m || String(rec[m[1]]) === m[2];
  });
}

function sortBy(list: Rec[], sort?: string) {
  if (!sort) return list;
  const desc = sort.startsWith('-');
  const field = sort.replace(/^-/, '');
  return [...list].sort((a, b) => (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * (desc ? -1 : 1));
}

const publicUser = ({ password, ...u }: Rec) => u;
const AUTH_KEY = 'beenet_demo_auth_v1';

const authStore = {
  model: (() => {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch { return null; }
  })() as Rec | null,
  clear() {
    this.model = null;
    try { localStorage.removeItem(AUTH_KEY); } catch {}
  },
};

function collection(name: string) {
  const rows = () => (db[name] ??= []);
  const clean = (r: Rec) => (name === 'users' ? publicUser(r) : { ...r });
  return {
    async getFullList(opts: { filter?: string; sort?: string } = {}) {
      return sortBy(rows().filter(r => matches(r, opts.filter)), opts.sort).map(clean);
    },
    async getList(page: number, perPage: number, opts: { filter?: string; sort?: string } = {}) {
      const all = sortBy(rows().filter(r => matches(r, opts.filter)), opts.sort);
      return { page, perPage, totalItems: all.length, items: all.slice((page - 1) * perPage, page * perPage).map(clean) };
    },
    async create(data: Rec) {
      if (name === 'users' && rows().some(u => u.email.toLowerCase() === String(data.email).toLowerCase())) {
        throw new Error('Email already registered');
      }
      const rec = { ...data, id: `${name}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, created: new Date().toISOString() };
      rows().push(rec);
      save();
      return clean(rec);
    },
    async update(id: string, data: Rec) {
      const rec = rows().find(r => r.id === id);
      if (!rec) throw new Error(`${name}/${id} not found`);
      Object.assign(rec, data);
      save();
      return clean(rec);
    },
    async delete(id: string) {
      db[name] = rows().filter(r => r.id !== id);
      save();
      return true;
    },
    async authWithPassword(email: string, password: string) {
      const user = rows().find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (!user) throw new Error('Invalid credentials');
      authStore.model = publicUser(user);
      try { localStorage.setItem(AUTH_KEY, JSON.stringify(authStore.model)); } catch {}
      return { record: authStore.model, token: 'demo' };
    },
  };
}

export const pb = { authStore, collection };
