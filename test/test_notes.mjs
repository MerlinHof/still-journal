import test from 'node:test';
import assert from 'node:assert/strict';
import {newNote, notes, noteCards, noteEditor, notesMarkdown} from '../public/notes.js';
import {setLanguage} from '../public/i18n.js';
const records={
 'note:a':{data:{...newNote('Baby names','list',1),items:[{id:'a',text:'<Alice>',checked:false}]}},
 'note:b':{data:{...newNote('Travel','checklist',2),items:[{id:'b',text:'Iceland',checked:true}]}},
 'note:c':{data:{...newNote('Quotes','text',3),text:'<b>Be kind</b>'}},
 'note:d':{data:{...newNote('Removed','text',4),deleted:true}},
 'letter:a':{data:{title:'Private letter',text:'secret'}}
};
test('notes are separate from letters, wishes and journal and preserve type and item state',()=>{
 assert.deepEqual(notes(records).map(n=>n.id),['note:c','note:b','note:a']);
 assert.throws(()=>newNote('x','unsupported'));
 assert.throws(()=>newNote(' ','list'));
 assert.match(noteCards(records,'Iceland'),/Travel/);
 assert.doesNotMatch(noteCards(records,'Iceland'),/Baby names/);
 assert.doesNotMatch(noteCards(records),/<b>Be kind<\/b>|Private letter|Removed/);
 assert.match(noteEditor(notes(records)[1]),/checked/);
 assert.match(notesMarkdown(records),/- \[x\] Iceland/);
 assert.match(notesMarkdown(records),/- <Alice>/);
 assert.doesNotMatch(notesMarkdown(records),/Private letter|Removed/);
});
test('notes use localized controls without translating private text',()=>{
 for (const language of ['en','de','fr']){
  setLanguage(language,{persist:false});
  assert.match(noteCards(records),/Baby names/);
  assert.match(noteEditor(notes(records)[0]),/&lt;b&gt;Be kind&lt;\/b&gt;/);
  assert.doesNotMatch(noteEditor(notes(records)[0]),/undefined/);
 }
});
