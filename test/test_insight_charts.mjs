import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Load the browser ESM module directly without adding a package.json to the app.
const source = await readFile(new URL('../public/insight-charts.js',import.meta.url));
const {chartData,renderInsightCharts} = await import('data:text/javascript;base64,' + source.toString('base64'));
const trackers=[{id:'mood',options:[{label:'Neutral',color:'#b0bb97'},{label:'Good',color:'#518887'}]}];
const entries=[
  {date:'2024-01-30',answers:{mood:'Former'}},
  {date:'2024-02-01',text:'words',answers:{mood:'Good'}},
  {date:'2024-02-02',answers:{mood:'Neutral'}},
  {date:'2024-02-03',answers:{mood:''}},
  {date:'2024-02-04',answers:{mood:'Neutral'}},
  {date:'2024-02-05',completed:true,deleted:true,answers:{mood:'Good'}},
  {date:'2024-02-21',completed:true}
];
const args={entries,trackers,month:'2024-02',today:'2024-02-20'};
test('months preserve leap days, saved former labels and omit deleted and future records',()=>{
 const d=chartData(args);
 assert.equal(d.days.length,29);
 assert.equal(d.days.filter(x=>x.future).length,9);
 assert.equal(d.days.filter(x=>x.observed).length,3);
 assert.deepEqual([...d.currentCounts],[['Good',1],['Neutral',2]]);
 assert.deepEqual([...d.previousCounts],[['Former',1]]);
 assert.deepEqual(d.months.at(-1),{key:'2024-02',noted:3,written:1});
 assert.equal(d.weekday.reduce((n,x)=>n+x.available,0),20);
});
test('timeline connects contiguous days only and opens the corresponding safe date',()=>{
 const h=renderInsightCharts(args);
 assert.match(h,/path d="M [\d.]+ 17 L [\d.]+ 82 {2}M [\d.]+ 82/);
 assert.match(h,/data-action="open-date" data-date="2024-02-04"/);
 assert.doesNotMatch(h,/data-date="2024-02-05"/);
});
test('each chart is present with meaningful empty copy and handles no tracker',()=>{
 const h=renderInsightCharts({...args,entries:[],trackers:[]});
 assert.match(h,/As you note how you feel/);
 assert.match(h,/A weekly rhythm/);
 assert.match(h,/Six months of pages/);
 assert.match(h,/Record a mood/);
 assert.doesNotMatch(h,/NaN|Infinity|undefined/);
});
test('retained labels are displayed as escaped text, not markup or CSS',()=>{
 const mood='<img src=x onerror=alert(1)>';
 const h=renderInsightCharts({...args,entries:[{date:'2024-02-08',answers:{mood}}],trackers:[{id:'mood',options:[{label:mood,color:'"><script>'}]}]});
 assert.doesNotMatch(h,/<img|<script>/);
 assert.match(h,/&lt;img/);
});
test('numeric chart retains zero, reports units and omits blanks',()=>{
 const h=renderInsightCharts({...args,trackers:[{id:'nature-minutes',name:'Minutes in nature',type:'duration'}],entries:[
   {date:'2024-02-01',answers:{'nature-minutes':0}},
   {date:'2024-02-02',answers:{'nature-minutes':'20'}},
   {date:'2024-02-03',answers:{'nature-minutes':''}},
   {date:'2024-02-04',answers:{'nature-minutes':null}},
 ]});
 assert.match(h,/Minimum 0 min, maximum 20 min/);
 assert.match(h,/<strong>10 min<\/strong><small>Average/);
 assert.match(h,/<small>2 answers<\/small>/);
});
