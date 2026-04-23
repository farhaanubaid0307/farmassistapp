import fs from 'fs/promises';
import path from 'path';

const dataDir = path.resolve('./server/data');

async function ensureFile(file) {
  try {
    await fs.access(path.join(dataDir, file));
  } catch (e) {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(path.join(dataDir, file), '[]', 'utf8');
  }
}

function generateId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
}

async function readJson(file) {
  await ensureFile(file);
  const txt = await fs.readFile(path.join(dataDir, file), 'utf8');
  return JSON.parse(txt || '[]');
}

async function writeJson(file, data) {
  await fs.writeFile(path.join(dataDir, file), JSON.stringify(data, null, 2), 'utf8');
}

// Users
export async function getUsers() { return readJson('users.json'); }
export async function getUserById(id) { const u = await getUsers(); return u.find(x => x.id === id) || null; }
export async function getUserByEmail(email) { const u = await getUsers(); return u.find(x => x.email === email) || null; }
export async function createUser({ email, passwordHash, displayName }) {
  const users = await getUsers();
  const newUser = { id: generateId(), email, passwordHash, displayName: displayName || '', createdAt: new Date().toISOString() };
  users.push(newUser);
  await writeJson('users.json', users);
  return newUser;
}
export async function updateUser(id, fields) {
  const users = await getUsers();
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) throw new Error('User not found');
  users[idx] = { ...users[idx], ...fields };
  await writeJson('users.json', users);
  return users[idx];
}

// Farms
export async function getFarmByUserId(userId) { const f = await readJson('farms.json'); return f.find(x => x.userId === userId) || null; }
export async function createFarm(userId, farmData) {
  const farms = await readJson('farms.json');
  const record = { id: generateId(), userId, data: farmData, createdAt: new Date().toISOString() };
  farms.push(record);
  await writeJson('farms.json', farms);
  return record;
}
export async function updateFarm(userId, farmData) {
  const farms = await readJson('farms.json');
  const idx = farms.findIndex(x => x.userId === userId);
  if (idx === -1) {
    return createFarm(userId, farmData);
  }
  farms[idx].data = { ...farms[idx].data, ...farmData };
  farms[idx].updatedAt = new Date().toISOString();
  await writeJson('farms.json', farms);
  return farms[idx];
}
export async function deleteFarm(userId) {
  const farms = await readJson('farms.json');
  const filtered = farms.filter(x => x.userId !== userId);
  await writeJson('farms.json', filtered);
  return true;
}
export async function getFarmHistory(userId) {
  const farms = await readJson('farms.json');
  return farms.filter(x => x.userId === userId).map(f => f.data) || [];
}

// Expenses
export async function getExpensesByUserId(userId) { const e = await readJson('expenses.json'); return e.filter(x => x.userId === userId) || []; }
export async function createExpense(userId, expense) {
  const list = await readJson('expenses.json');
  const rec = { id: generateId(), userId, ...expense, createdAt: new Date().toISOString() };
  list.push(rec);
  await writeJson('expenses.json', list);
  return rec;
}
export async function deleteExpense(userId, expenseId) {
  const list = await readJson('expenses.json');
  const filtered = list.filter(x => !(x.userId === userId && x.id === expenseId));
  await writeJson('expenses.json', filtered);
  return true;
}
