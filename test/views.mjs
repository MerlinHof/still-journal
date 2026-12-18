// Optional development check. No browser, storage or journal account required.
import assert from 'node:assert/strict';
import {todayView} from '../public/home.js';
import {ritualView} from '../public/check-in.js';
import {insightsView} from '../public/reflection.js';
import {questions,position,resumeIndex} from '../public/ritual.js';
import {defaults,dateKey,emptyEntry} from '../public/trackers.js';
import {createCarpet} from '../public/carpet.js';
import {setLanguage} from '../public/i18n.js';

const date=dateKey();
const today=emptyEntry();
const entry=()=>today;
const trackers=()=>defaults;
const active=()=>questions(defaults,today.answers);
const allEntries=()=>[{...today,date}];
const settings=()=>({name:'<a>Example</a>'});
const vault={get:()=>null};
const list=active();
assert.equal(list.some(t=>t.id==='cry-reason'),false);
for (let i=0;i<list.length+2;i++)assert.equal(resumeIndex(position(i,list),list),i);
today.answers={cry:'A little',mood:'Wonderful'};
assert.equal(active()[active().findIndex(t=>t.id==='cry')+1].id,'cry-reason');
assert.equal(questions([{id:'a',active:true},{id:'b',active:true,condition:{tracker:'a',values:['Joy']}}],{a:['Joy','Calm']}).length,2);
for(const language of ['en','de','fr']){
  setLanguage(language,{persist:false});
  const html=todayView({settings,entry,allEntries,trackers});
  assert.ok(html.includes('&lt;a&gt;Example'));
  assert.ok(!html.includes('<a>Example'));
  for(let step=0;step<active().length+2;step++){
    const markup=ritualView({active,entry,step,focus:false,date});
    assert.equal(markup.match(/aria-current="step"/g)?.length,1);
    assert.ok(!markup.includes('undefined'));
  }
  assert.ok(insightsView({vault,trackers,allEntries,association:'home',insightMonth:date.slice(0,7)}).includes('insight-metrics'));
  for(const year of [2023,2024]){
    const model=createCarpet({entries:[{date:year+'-01-03',answers:{mood:'Good'},text:'private text'}],trackers:defaults,year,today:'2026-03-01',locale:language});
    const grid=model.render(model.get('mood'));
    assert.equal(grid.match(/data-plot-detail/g).length,year===2024?366:365);
    assert.equal(grid.match(/class="cell /g).length,372);
    assert.ok(!model.render(model.get('journal:text')).includes('private text'));
  }
}
console.log('PASS: localized journal views, conditional check-ins, saved positions, leap years and plot privacy');
