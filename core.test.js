import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBalances, settleBalances } from './core.js';

const members = [{ id: 'a', name: 'Ayu' }, { id: 'b', name: 'Bima' }, { id: 'c', name: 'Cici' }];

test('membagi tagihan sama rata dan mempertahankan total saldo nol', () => {
  const balances = calculateBalances(members, [{ amount: 10000, payerId: 'a', participantIds: ['a','b','c'] }]);
  assert.deepEqual(balances.map(x => x.balance), [6666, -3333, -3333]);
  assert.equal(balances.reduce((s, x) => s + x.balance, 0), 0);
});

test('menghasilkan transfer yang melunasi saldo seluruh anggota', () => {
  const transfers = settleBalances(calculateBalances(members, [{ amount: 9000, payerId: 'a', participantIds: ['a','b','c'] }]));
  assert.deepEqual(transfers.map(x => [x.fromName, x.toName, x.amount]), [['Bima','Ayu',3000], ['Cici','Ayu',3000]]);
});

test('menolak nominal nol dan peserta yang tidak dikenal', () => {
  assert.throws(() => calculateBalances(members, [{ amount: 0, payerId: 'a', participantIds: ['a'] }]), /lebih dari nol/);
  assert.throws(() => calculateBalances(members, [{ amount: 100, payerId: 'a', participantIds: ['z'] }]), /tidak valid/);
});

test('menolak saldo masukan yang tidak seimbang', () => {
  assert.throws(() => settleBalances([{ id: 'a', name: 'Ayu', balance: 2 }]), /seimbang/);
});


test('menghitung hanya peserta yang dipilih dan menangani pembayar di luar peserta', () => {
  const balances = calculateBalances(members, [{ amount: 10000, payerId: 'a', participantIds: ['b','c'] }]);
  assert.deepEqual(balances.map(x => x.balance), [10000, -5000, -5000]);
  assert.deepEqual(settleBalances(balances).map(x => [x.fromId, x.toId, x.amount]), [['b','a',5000], ['c','a',5000]]);
});

test('pengeluaran berurutan tetap menghasilkan transfer dengan jumlah yang sama pada saldo bersih', () => {
  const balances = calculateBalances(members, [
    { amount: 10001, payerId: 'a', participantIds: ['a','b','c'] },
    { amount: 5000, payerId: 'b', participantIds: ['a','b'] }
  ]);
  const transfers = settleBalances(balances);
  const paid = new Map(members.map(m => [m.id, 0]));
  for (const t of transfers) { paid.set(t.fromId, paid.get(t.fromId) - t.amount); paid.set(t.toId, paid.get(t.toId) + t.amount); }
  assert.deepEqual(members.map(m => paid.get(m.id)), balances.map(x => x.balance));
});
