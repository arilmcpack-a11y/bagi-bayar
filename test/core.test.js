import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBalances, settleBalances, validateDatabase, DATABASE_SCHEMA } from '../core.js';
const members=[{id:'a',name:'Ayu'},{id:'b',name:'Bima'},{id:'c',name:'Cici'}];
test('validasi database mengembalikan format stabil dan menolak duplikasi/rujukan rusak',()=>{
 const clean=validateDatabase({schema:DATABASE_SCHEMA,members,expenses:[]});assert.equal(clean.members.length,3);
 assert.throws(()=>validateDatabase({schema:DATABASE_SCHEMA,members:[...members,members[0]],expenses:[]}),/ID berulang/);
 assert.throws(()=>validateDatabase({schema:DATABASE_SCHEMA,members,expenses:[{id:'x',title:'x',amount:1,payerId:'a',participantIds:['z']}]}),/tidak valid/);
 assert.throws(()=>validateDatabase({schema:'unknown',members,expenses:[]}),/Versi database/);
});
test('pembagian sisa rupiah seimbang dan menghasilkan transfer tepat',()=>{
 const balances=calculateBalances(members,[{id:'e',title:'Makan',amount:10000,payerId:'a',participantIds:['a','b','c']}]);
 assert.deepEqual(balances.map(x=>x.balance),[6666,-3333,-3333]);assert.equal(balances.reduce((s,x)=>s+x.balance,0),0);
 const transfers=settleBalances(balances);assert.deepEqual(transfers.map(x=>[x.fromId,x.toId,x.amount]),[['b','a',3333],['c','a',3333]]);
});
test('pengeluaran dengan pembayar yang tidak ikut juga menyelesaikan saldo',()=>{
 const balances=calculateBalances(members,[{id:'e',title:'Tiket',amount:10000,payerId:'a',participantIds:['b','c']}]);
 assert.deepEqual(balances.map(x=>x.balance),[10000,-5000,-5000]);
});
