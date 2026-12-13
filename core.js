/** Hitung saldo rupiah tiap anggota. Sisa pembagian rupiah dibagikan berurutan. */
export function calculateBalances(members, expenses) {
  if (!Array.isArray(members) || !Array.isArray(expenses)) throw new TypeError('Anggota dan pengeluaran harus berupa daftar.');
  const ids = new Set();
  const balances = new Map();
  for (const member of members) {
    if (!member?.id || !member?.name || ids.has(member.id)) throw new Error('Data anggota tidak valid atau ID berulang.');
    ids.add(member.id);
    balances.set(member.id, 0);
  }
  for (const expense of expenses) {
    const amount = Number(expense?.amount);
    const included = expense?.participantIds;
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Nominal harus berupa rupiah bulat yang lebih dari nol.');
    if (!ids.has(expense.payerId)) throw new Error('Pembayar tidak ditemukan.');
    if (!Array.isArray(included) || included.length === 0 || new Set(included).size !== included.length || included.some(id => !ids.has(id))) {
      throw new Error('Daftar peserta pengeluaran tidak valid.');
    }
    balances.set(expense.payerId, balances.get(expense.payerId) + amount);
    const base = Math.floor(amount / included.length);
    let remainder = amount % included.length;
    for (const id of included) {
      const share = base + (remainder-- > 0 ? 1 : 0);
      balances.set(id, balances.get(id) - share);
    }
  }
  return members.map(({ id, name }) => ({ id, name, balance: balances.get(id) }));
}

/** Buat daftar transfer dari saldo positif ke saldo negatif tanpa transfer nol. */
export function settleBalances(balances) {
  const creditors = balances.filter(item => item.balance > 0).map(item => ({ ...item }));
  const debtors = balances.filter(item => item.balance < 0).map(item => ({ ...item, balance: -item.balance }));
  const total = balances.reduce((sum, item) => sum + item.balance, 0);
  if (total !== 0) throw new Error('Total saldo harus seimbang.');
  const transfers = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].balance, creditors[j].balance);
    transfers.push({ fromId: debtors[i].id, fromName: debtors[i].name, toId: creditors[j].id, toName: creditors[j].name, amount });
    debtors[i].balance -= amount;
    creditors[j].balance -= amount;
    if (debtors[i].balance === 0) i++;
    if (creditors[j].balance === 0) j++;
  }
  return transfers;
}
