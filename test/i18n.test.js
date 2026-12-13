import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
test('semua label HTML yang ditandai memiliki kunci Indonesia dan Inggris',()=>{
 const keys=[...html.matchAll(/data-i18n="([^"]+)"/g)].map(x=>x[1]);
 assert.ok(keys.length>40);assert.equal(new Set(keys).size,keys.length);
 const id=app.match(/id:\{([\s\S]*?)\n en:\{/)[1],en=app.match(/en:\{([\s\S]*?)\n\};/)[1];
 for(const key of keys){assert.match(id,new RegExp(`(?:^|,)${key}:`),`missing Indonesian ${key}`);assert.match(en,new RegExp(`(?:^|,)${key}:`),`missing English ${key}`);}
});
test('pengaturan tema mencakup mode terang, gelap, sistem, style kaca dan empat aksen',()=>{
 for(const value of ['light','dark','system','normal','glass','forest','ocean','plum','sunset']) assert.ok(html.includes(`value="${value}"`),value);
 assert.match(css,/:root\[data-mode="dark"\]/);assert.match(css,/:root\[data-style="glass"\]/);assert.match(css,/:root\[data-accent="ocean"\]/);
});
test('perubahan preferensi bahasa membangun ulang formatter uang dan menerapkan seluruh label',()=>{
 assert.match(app,/new Intl\.NumberFormat\(prefs\.language==='en'\?'en-US':'id-ID'/);
 assert.match(app,/document\.querySelectorAll\('\[data-i18n\]'\)/);
});
