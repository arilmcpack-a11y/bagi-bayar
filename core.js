export const DATABASE_SCHEMA = 'bagibayar/database-v1';

export function validateDatabase(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Berkas database harus berupa objek JSON.');
  if (value.schema !== DATABASE_SCHEMA) throw new Error('Versi database tidak dikenal. Gunakan ekspor dari BagiBayar.');
  if (!Array.isArray(value.members) || !Array.isArray(value.expenses)) throw new Error('Database harus memiliki daftar anggota dan pengeluaran.');
  const ids = new Set();
  const names = new Set();
  for (const member of value.members) {
    if (!member || typeof member.id !== 'string' || !member.id.trim() || typeof member.name !== 'string' || !member.name.trim() || member.name.length > 32 || ids.has(member.id)) throw new Error('Data anggota tidak valid atau ID berulang.');
    const name = member.name.trim().toLocaleLowerCase('id');
    if (names.has(name)) throw new Error('Nama anggota tidak boleh berulang.');
    ids.add(member.id); names.add(name);
  }
  const expenseIds = new Set();
  for (const expense of value.expenses) {
    if (!expense || typeof expense.id !== 'string' || !expense.id.trim() || expenseIds.has(expense.id) || typeof expense.title !== 'string' || !expense.title.trim() || expense.title.length > 60 || !Number.isSafeInteger(expense.amount) || expense.amount < 1 || !ids.has(expense.payerId) || !Array.isArray(expense.participantIds) || !expense.participantIds.length || new Set(expense.participantIds).size !== expense.participantIds.length || expense.participantIds.some(id => !ids.has(id))) throw new Error('Data pengeluaran tidak valid. Periksa pembayar, peserta, judul, dan nominal.');
    expenseIds.add(expense.id);
  }
  return { schema: DATABASE_SCHEMA, members: value.members.map(m => ({ id: m.id, name: m.name.trim() })), expenses: value.expenses.map(e => ({ id: e.id, title: e.title.trim(), amount: e.amount, payerId: e.payerId, participantIds: [...e.participantIds], createdAt: typeof e.createdAt === 'string' ? e.createdAt : '' })) };
}

/** Hitung saldo dalam rupiah; selisih pembulatan dibagikan berurutan. */
export function calculateBalances(members, expenses) {
  const valid = validateDatabase({ schema: DATABASE_SCHEMA, members, expenses });
  const balances = new Map(valid.members.map(member => [member.id, 0]));
  for (const expense of valid.expenses) {
    balances.set(expense.payerId, balances.get(expense.payerId) + expense.amount);
    const base = Math.floor(expense.amount / expense.participantIds.length);
    let remainder = expense.amount % expense.participantIds.length;
    for (const id of expense.participantIds) balances.set(id, balances.get(id) - base - (remainder-- > 0 ? 1 : 0));
  }
  return valid.members.map(({ id, name }) => ({ id, name, balance: balances.get(id) }));
}

/** Susun transfer yang melunasi saldo bersih seluruh anggota. */
export function settleBalances(balances) {
  if (!Array.isArray(balances) || balances.some(x => !Number.isSafeInteger(x.balance)) || balances.reduce((sum, x) => sum + x.balance, 0) !== 0) throw new Error('Total saldo harus berupa rupiah bulat dan seimbang.');
  const creditors = balances.filter(x => x.balance > 0).map(x => ({ ...x }));
  const debtors = balances.filter(x => x.balance < 0).map(x => ({ ...x, balance: -x.balance }));
  const transfers = []; let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].balance, creditors[j].balance);
    transfers.push({ fromId: debtors[i].id, fromName: debtors[i].name, toId: creditors[j].id, toName: creditors[j].name, amount });
    debtors[i].balance -= amount; creditors[j].balance -= amount;
    if (!debtors[i].balance) i++;
    if (!creditors[j].balance) j++;
  }
  return transfers;
}
