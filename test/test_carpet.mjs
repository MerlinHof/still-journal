import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../public/carpet.js',import.meta.url));
const {makePlotData,createCarpet}=await import('data:text/javascript;base64,'+source.toString('base64'));
const trackers=[
 {id:'mood',name:'Mood',type:'choice',group:'Feelings',options:[{label:'Good',color:'#abcdef'}]},
 {id:'multi',name:'Hobbies',type:'multiple',group:'Activities',options:[{label:'Walk',color:'#abcdef'},{label:'Read',color:'#fedcba'}]},
 {id:'duration',name:'Time',type:'duration',group:'Activities',active:false},
 {id:'own',name:'Custom text',type:'text',group:'Activities'},
 {id:'hidden',name:'Hidden',type:'choice',hidden:true}
];
const entries=[
 {date:'2024-02-28',answers:{mood:'Good',multi:['Walk','Read'],duration:0,own:'Never make public'},text:'Never make public',comments:'ignore'},
 {date:'2024-02-29',answers:{duration:6},reflection:'Yesterday'},
 {date:'2023-02-28',answers:{duration:18},memory:'One memory'},
 {date:'2024-03-01',answers:{duration:'30'}},
 {date:'2024-07-22',answers:{duration:30}},
 {date:'2024-01-21',deleted:true,answers:{duration:50}},
 {date:'2024-01-27',answers:{duration:''},reflection:'  '}
];
const args={entries,trackers,year:2024,today:'2024-06-30',locale:'en'};
test('applies data privacy, valid-date cutoff, zero, free-form presence and media coverage',()=>{
 const p=makePlotData(args);
 assert.equal(p.data.get('duration').years.get(2024).size,3);
 assert.equal(p.data.get('duration').years.get(2024).get('2024-02-28'),0);
 assert.equal(p.data.get('own').years.get(2024).get('2024-02-28'),true);
 assert.equal(p.data.get('journal:text').years.get(2024).get('2024-02-28'),true);
 assert.equal(p.data.get('journal:reflection').years.get(2024).size,1);
 for(const id of ['reflection','text','memory','intention','grateful','attachments']) assert.ok(p.data.has('journal:'+id));
 assert.ok(!p.data.has('hidden'));
});
test('shows unanswered inactive nonhidden charts and orders common and custom charts',()=>{
 const p=makePlotData(args);
 assert.equal(p.list('all','most')[0].id,'duration');
 assert.equal(p.list('Activities','alphabetical')[0].id,'own');
 assert.ok(p.list().some(t=>t.id==='journal:grateful'));
 assert.equal(p.list('journal:writing','least')[0].id,'journal:memory');
});
test('renders leap day, categorical stripes, prior/current numeric scale and no private prose',()=>{
 const p=createCarpet(args);
 const multi=p.render(p.get('multi'));
 assert.match(multi,/linear-gradient\(135deg,#abcdef 0% 50%,#fedcba 50% 100%\)/);
 assert.match(multi,/Walk, Read/);
 const duration=p.render(p.get('duration'),true,2024,2023);
 assert.match(duration,/0 min – 30 min/);
 assert.match(p.render(p.get('duration'),true,2023,2024),/0 min – 30 min/);
 assert.match(duration,/data-date="2024-02-29"/);
 assert.doesNotMatch(p.render(p.get('journal:text')),/Never make public/);
});
test('display aliases translate labels without modifying saved data keys',()=>{
 const p=createCarpet({...args,locale:'de',labels:{none:'Keine Antwort',sort:'Sortierung'},trackerName:t=>t.id==='mood'?'Stimmung':t.name,optionLabel:(t,o)=>o==='Good'?'Gut':o,groupLabel:g=>g==='Feelings'?'Gefühle':g});
 const html=p.render(p.get('mood'));
 assert.match(html,/Stimmung/);
 assert.match(html,/Gut/);
 assert.match(html,/Keine Antwort/);
 assert.doesNotMatch(html,/>Good</);
 assert.match(p.controls({group:'Feelings',sort:'most'}),/Gefühle/);
 assert.match(p.controls({group:'Feelings',sort:'most'}),/Sortierung/);
});
