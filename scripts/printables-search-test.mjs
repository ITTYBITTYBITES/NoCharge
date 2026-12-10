import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
try {
 const { filterPrintableEntries }=await vite.ssrLoadModule('/src/content/printableSearch.ts');
 const { getPublishedBySection }=await vite.ssrLoadModule('/src/content/registry.ts');
 const entries=getPublishedBySection('printables');
 assert.equal(filterPrintableEntries(entries,'   '),entries);
 const matches=filterPrintableEntries(entries,'SUDOKU');
 assert.ok(matches.length>0);
 assert.deepEqual(matches,filterPrintableEntries(entries,'sudoku'));
 assert.deepEqual(matches,filterPrintableEntries(entries,'sudóku'));
 assert.ok(filterPrintableEntries(entries,'reading questions').every(entry=>/reading/iu.test(entry.title+' '+entry.summary+' '+entry.tags.join(' '))));
 assert.equal(filterPrintableEntries(entries,'zzzz-no-such-printable').length,0);
 assert.equal(filterPrintableEntries(entries,'<script>alert(1)</script>').length,0);
 const subset=entries.filter(entry=>entry.category==='Learning & Practice');
 assert.ok(filterPrintableEntries(subset,'sudoku').length===0,'Scoped search cannot return unrelated collection entries');
 assert.ok(matches.every(entry=>entry.section==='printables'));
 console.log('Printable search passed: whitespace, case/accent normalization, multiword matches, empty results, literal unsafe text, scoped inventory and printable-only results.');
}finally{await vite.close();}
