import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../public/insights.js',import.meta.url));
const {distribution,observedMood}=await import('data:text/javascript;base64,'+source.toString('base64'));
const options=[{label:'Read'},{label:'Walk'}];
const mood={id:'mood',options:[{label:'Good'},{label:'Neutral'}]};
const multi={id:'activities',type:'multi',options};
const rows=[
 {answers:{activities:['Read','Walk','Read'],mood:'Good',minutes:0}},
 {answers:{activities:'Read',mood:'Neutral',minutes:'10'}},
 {answers:{activities:[],minutes:''}},
 {answers:{minutes:null}}
];
test('multi-select counts days, not duplicate selections; supports saved single-select entries',()=>{
 const d=distribution(rows,multi);
 assert.equal(d.total,2);
 assert.deepEqual(d.options.map(o=>o.count),[2,1]);
 assert.deepEqual(observedMood(rows,multi,mood).map(x=>[x.label,x.count]),[['Read',2],['Walk',1]]);
});
test('numeric distribution ignores blanks and produces a safe categorical result placeholder',()=>{
 assert.deepEqual(distribution(rows,{id:'minutes',type:'duration'}),{total:2,mean:5,min:0,max:10,options:[]});
 assert.deepEqual(observedMood(rows,undefined,mood),[]);
});
