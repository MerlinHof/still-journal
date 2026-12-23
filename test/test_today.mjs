import test from 'node:test';
import assert from 'node:assert/strict';
import { todayCue, todayNote } from '../public/today-cues.js';
import { recentDays } from '../public/home.js';
import { dateKey } from '../public/trackers.js';

test('rolling seven days cross New Year and end on today without future dates',()=>{
 const days=recentDays(new Date(2027,0,4,12)).map(dateKey);
 assert.equal(days.length,7);
 assert.equal(days[0],'2026-12-29');
 assert.equal(days.at(-1),'2027-01-04');
 assert.equal(new Set(days).size,7);
});
test('December keeps resolutions; elsewhere gentle prompts rotate and can be dismissed',()=>{
 const saved=()=>({goals:[{title:'Walk more'}]});
 assert.equal(todayCue(saved,{},new Date(2026,11,19,12)).kind,'invitation');
 assert.equal(todayCue(saved,{resolutionDecemberDismissed:'2026-12-19'},new Date(2026,11,19,12)),null);
 const prompts=[2,9,16,23,30].map(d=>todayCue(saved,{},new Date(2027,0,d,12)));
 assert.equal(new Set(prompts.map(p=>p.mode)).size,5);
 assert.ok(prompts.some(p=>todayNote(p).includes('data-mode="letters"')));
 assert.equal(todayCue(saved,{todayCueDismissed:'2027-01-02'},new Date(2027,0,2,12)),null);
 assert.equal(todayCue(saved,{},new Date(2027,0,4,12)).kind,'reminder');
});

test('a due letter takes priority, including during December, until opened',()=>{
 const get=()=>({goals:[{title:'Walk more'}]});
 const records={'letter:a':{data:{title:'<letter>',text:'Secret letter content',open:'2026-12-20'}},'letter:b':{data:{title:'Later',open:'2027-01-30'}}};
 const december=todayCue(get,{},new Date(2026,11,23,12),records);
 assert.equal(december.kind,'invitation');
 assert.equal(december.ready.letterId,'letter:a');
 const html=todayNote(december);
 assert.match(html,/Resolutions for 2027/);
 assert.match(html,/&lt;letter&gt;/);
 assert.doesNotMatch(html,/Secret letter content|Later/);
 assert.match(html,/data-action="read-letter"/);
 const january=todayCue(get,{},new Date(2027,0,4,12),records);
 assert.equal(january.letterId,'letter:a');
 records['letter:a'].data.openedAt=123;
 assert.equal(todayCue(get,{},new Date(2027,0,4,12),records).kind,'reminder');
});
test('wish and note prompts surface personal text and direct creation',()=>{
 const records={'bucket:a':{data:{title:'<Sail>',completed:false}},'note:a':{data:{title:'Travel',type:'text',text:'private',items:[]}}};
 const get=()=>({goals:[{title:'Walk more'}]});
 const cues=Array.from({length:90},(_,i)=>todayCue(get,{},new Date(2027,0,i+1,12),records)).filter(Boolean);
 const wish=cues.find(c=>c.mode==='bucket'),note=cues.find(c=>c.mode==='notes');
 assert.equal(wish.body,'<Sail>'); assert.match(todayNote(wish),/&lt;Sail&gt;/);
 assert.match(todayNote(wish),/data-action="new-bucket"/);
 assert.equal(note.body,'Travel');assert.doesNotMatch(todayNote(note),/private/);
 assert.match(todayNote(note),/data-action="new-note"/);
});
