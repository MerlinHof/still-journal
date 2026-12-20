import test from 'node:test';
import assert from 'node:assert/strict';
import {makePlotData,createCarpet} from "../public/carpet.js";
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
 assert.ok(p.list('all').some(t=>t.id==='journal:grateful'));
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
test('Highlights are a curated default and all questions remain available',()=>{
 const p=makePlotData(args);
 assert.equal(p.groups[0].id,'highlights');
 assert.deepEqual(p.list().map(t=>t.id),['mood','journal:reflection','journal:text']);
 assert.equal(p.list('all').length,10);
});
test('manual moves stay within category, retain other group slots, and survive a new model',()=>{
 const p=makePlotData(args), input=p.list('all').map(t=>t.id);
 const next=p.reorder('duration','multi','Activities');
 assert.equal(next[input.indexOf('mood')],'mood');
 const restored=makePlotData({...args,manualOrder:next});
 assert.deepEqual(restored.list('Activities').map(t=>t.id),['duration','multi','own']);
 assert.deepEqual(restored.list('Activities','alphabetical').map(t=>t.id),['own','multi','duration']);
 assert.equal(p.reorder('duration','mood','Activities'),null);
 assert.equal(p.reorder('duration','duration','Activities'),null);
});
test('reorder controls appear only in editable view with meaningful native buttons',()=>{
 const p=createCarpet(args);
 const html=p.render(p.get('duration'),false,2024,null,{reorder:true,up:'multi',down:null});
 assert.match(html,/data-carpet-sortable="duration"/);
 assert.match(html,/class="carpet-grip"/);
 assert.match(html,/data-target="multi"/);
 assert.match(html,/aria-label="Move earlier · Time"/);
 assert.match(html,/aria-label="Move later · Time" title="Move later" disabled/);
 assert.doesNotMatch(p.render(p.get('duration'),true),/data-action="move-plot"/);
});

test('does not advertise the retired Reflection prompt unless there are historical reflections',()=>{
 assert.ok(!makePlotData({...args,entries:[{date:'2024-01-27',reflection:'  ',text:'New writing'}]}).data.has('journal:reflection'));
 const model=makePlotData({...args,year:2023});
 assert.ok(model.data.has('journal:reflection'));
 assert.equal(model.data.get('journal:reflection').years.get(2024).size,1);
});
