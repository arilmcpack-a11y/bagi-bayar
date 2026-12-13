import { calculateBalances, settleBalances } from './core.js';
const KEY = 'bagibayar.v1';
const $ = (selector) => document.querySelector(selector);
const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const state = load();
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '{"members":[],"expenses":[]}');
    if (!Array.isArray(value.members) || !Array.isArray(value.expenses)) throw new Error('invalid');
    return value;
  } catch { return { members: [], expenses: [] }; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
function id() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function safe(text) { const node = document.createElement('span'); node.textContent = text; return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;'); }
function toast(message) { const box = $('#toast'); box.textContent = message; box.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => box.classList.remove('show'), 2300); }
function render() {
  const memberList = $('#member-list'); memberList.replaceChildren();
  for (const member of state.members) {
    const li = document.createElement('li'); li.className = 'member-chip';
    li.innerHTML = `<span class="avatar">${safe(member.name.trim().charAt(0).toUpperCase())}</span><span>${safe(member.name)}</span><button class="remove-member" type="button" aria-label="Hapus ${safe(member.name)}" title="Hapus anggota">×</button>`;
    li.querySelector('button').addEventListener('click', () => {
      if (state.expenses.some(exp => exp.payerId === member.id || exp.participantIds.includes(member.id))) return toast('Hapus dulu biaya yang melibatkan anggota ini.');
      state.members = state.members.filter(item => item.id !== member.id); save(); render(); toast('Anggota dihapus.');
    });
    memberList.append(li);
  }
  $('#member-empty').hidden = state.members.length > 0;
  const payer = $('#expense-payer'); payer.replaceChildren();
  payer.disabled = state.members.length === 0; $('#expense-submit').disabled = state.members.length === 0;
  if (!state.members.length) payer.add(new Option('Tambah anggota dulu', ''));
  else { payer.add(new Option('Pilih yang membayar', '')); state.members.forEach(m => payer.add(new Option(m.name, m.id))); }
  const participants = $('#participant-options'); participants.replaceChildren();
  if (!state.members.length) participants.innerHTML = '<span class="hint">Tambahkan anggota dulu.</span>';
  else state.members.forEach((member, index) => {
    const label = document.createElement('label'); label.className = 'check-option';
    const input = document.createElement('input'); input.type = 'checkbox'; input.name = 'participants'; input.value = member.id; input.checked = true; input.id = `participant-${index}`;
    const span = document.createElement('span'); span.textContent = member.name;
    label.append(input, span); participants.append(label);
  });
  const expenses = $('#expense-list'); expenses.replaceChildren();
  state.expenses.forEach(exp => {
    const payerName = state.members.find(m => m.id === exp.payerId)?.name || 'Anggota dihapus';
    const row = document.createElement('div'); row.className = 'expense-row';
    row.innerHTML = `<div><div class="expense-title">${safe(exp.title)}</div><span class="expense-meta">Dibayar ${safe(payerName)} · ${exp.participantIds.length} orang</span></div><span class="expense-amount">${money.format(exp.amount)}</span><button type="button" class="delete-expense" aria-label="Hapus ${safe(exp.title)}">×</button>`;
    row.querySelector('button').addEventListener('click', () => { state.expenses = state.expenses.filter(x => x.id !== exp.id); save(); render(); toast('Pengeluaran dihapus.'); });
    expenses.append(row);
  });
  $('#expense-empty').hidden = state.expenses.length > 0;
  $('#clear-expenses').hidden = state.expenses.length === 0;
  $('#total').textContent = money.format(state.expenses.reduce((sum, exp) => sum + exp.amount, 0));
  $('#expense-count').textContent = state.expenses.length;
  $('#member-count').textContent = state.members.length;
  renderBalances();
}
function renderBalances() {
  const list = $('#balance-list'), settlement = $('#settlement'); list.replaceChildren(); settlement.replaceChildren();
  if (!state.members.length || !state.expenses.length) {
    settlement.innerHTML = '<div class="empty-illustration" aria-hidden="true">↗</div><p>Tambahkan anggota dan pengeluaran untuk melihat pembagian.</p>'; return;
  }
  let balances, transfers;
  try { balances = calculateBalances(state.members, state.expenses); transfers = settleBalances(balances); }
  catch { settlement.innerHTML = '<p>Data pembagian belum lengkap. Periksa anggota dan pengeluaran.</p>'; return; }
  for (const person of balances) {
    const row = document.createElement('div'); row.className = 'balance-row';
    const status = person.balance > 0 ? 'menerima' : person.balance < 0 ? 'perlu membayar' : 'lunas';
    const color = person.balance > 0 ? 'positive' : person.balance < 0 ? 'negative' : 'zero';
    row.innerHTML = `<span class="balance-name"><span class="avatar">${safe(person.name.trim().charAt(0).toUpperCase())}</span>${safe(person.name)} <span class="sr-only">${status}</span></span><span class="balance-value ${color}">${person.balance > 0 ? '+' : ''}${money.format(person.balance)}</span>`;
    list.append(row);
  }
  if (!transfers.length) { settlement.innerHTML = '<p>Semua sudah pas. Tidak ada transfer yang diperlukan.</p>'; return; }
  for (const transfer of transfers) {
    const card = document.createElement('div'); card.className = 'transfer';
    card.innerHTML = `<strong>${safe(transfer.fromName)}</strong> transfer ke <strong>${safe(transfer.toName)}</strong><span class="transfer-amount">${money.format(transfer.amount)}</span>`;
    settlement.append(card);
  }
}
$('#member-form').addEventListener('submit', event => {
  event.preventDefault(); const input = $('#member-name'); const name = input.value.trim();
  if (!name) return;
  if (state.members.some(m => m.name.toLocaleLowerCase('id') === name.toLocaleLowerCase('id'))) return toast('Nama anggota itu sudah ada.');
  state.members.push({ id: id(), name }); input.value = ''; save(); render(); input.focus();
});
$('#expense-form').addEventListener('submit', event => {
  event.preventDefault();
  const title = $('#expense-title').value.trim(), amount = Number($('#expense-amount').value), payerId = $('#expense-payer').value;
  const participantIds = [...document.querySelectorAll('input[name="participants"]:checked')].map(input => input.value);
  if (!title || !Number.isSafeInteger(amount) || amount < 1 || !payerId || !participantIds.length) return toast('Lengkapi biaya, nominal, pembayar, dan peserta.');
  state.expenses.unshift({ id: id(), title, amount, payerId, participantIds, createdAt: new Date().toISOString() });
  save(); render(); $('#expense-form').reset(); document.querySelectorAll('input[name="participants"]').forEach(input => { input.checked = true; }); toast('Pengeluaran berhasil dicatat.');
});
$('#clear-expenses').addEventListener('click', () => {
  if (!confirm('Hapus semua catatan pengeluaran? Anggota tetap disimpan.')) return;
  state.expenses = []; save(); render(); toast('Semua pengeluaran dihapus.');
});
render();
