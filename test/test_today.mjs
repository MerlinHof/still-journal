import test from 'node:test';
import assert from 'node:assert/strict';
import { todayCue, todayNote } from '../public/today-cues.js';
import { recentDays } from '../public/home.js';
import { dateKey } from '../public/trackers.js';

test('rolling two weeks cross New Year and end on today without future dates',()=>{
 const days=recentDays(new Date(2027,0,4,12)).map(dateKey);
 assert.equal(days.length,14);
 assert.equal(days[0],'2026-12-22');
 assert.equal(days.at(-1),'2027-01-04');
 assert.equal(new Set(days).size,14);
});
test('December keeps resolutions; elsewhere Saturday prompts rotate and can be dismissed',()=>{
 const saved=()=>({goals:[{title:'Walk more'}]});
 assert.equal(todayCue(saved,{},new Date(2026,11,19,12)).kind,'invitation');
 assert.equal(todayCue(saved,{resolutionDecemberDismissed:'2026-12-19'},new Date(2026,11,19,12)),null);
 const prompts=[2,9,16].map(d=>todayCue(saved,{},new Date(2027,0,d,12)));
 assert.equal(new Set(prompts.map(p=>p.mode)).size,3);
 assert.ok(prompts.some(p=>todayNote(p).includes('data-mode="letters"')));
 assert.equal(todayCue(saved,{todayCueDismissed:'2027-01-02'},new Date(2027,0,2,12)),null);
 assert.equal(todayCue(saved,{},new Date(2027,0,4,12)).kind,'reminder');
});
