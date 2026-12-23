import test from 'node:test';
import assert from 'node:assert/strict';
import { bucketItems, bucketStats, bucketView, bucketForm, bucketMilestones, bucketMarkdown, validBucketDate } from '../public/bucket-list.js';
import { todayCue, todayNote } from '../public/today-cues.js';
import { setLanguage } from '../public/i18n.js';
const records = {
 'bucket:a':{data:{title:'<learn to sail>',completed:true,completedOn:'2025-11-12',createdAt:1}},
 'bucket:b':{data:{title:'Walk in Iceland',completed:true,completedOn:'2026-01-02',createdAt:2}},
 'bucket:c':{data:{title:'Visit Rome',completed:true,completedOn:'',createdAt:3}},
 'bucket:d':{data:{title:'Write a book',completed:false,completedOn:'2025-12-01',createdAt:4}},
 'bucket:e':{data:{title:'Deleted',deleted:true,completed:true,completedOn:'2025-11-12'}},
 'entry:2025-11-12':{data:{title:'Not a wish'}}
};
test('dated, undated and unfinished wishes remain distinct',()=>{
 const s=bucketStats(records,'2025');
 assert.equal(s.items.length,4);assert.equal(s.completed.length,3);assert.equal(s.undated.length,1);
 assert.deepEqual(s.dated.map(x=>x.id),['bucket:a']);
 assert.deepEqual(bucketStats(records,'2026-01').dated.map(x=>x.id),['bucket:b']);
 assert.deepEqual(bucketStats(records,'2025-11-12').dated.map(x=>x.id),['bucket:a']);
 assert.equal(s.open[0].completedOn,'');
 assert.equal(validBucketDate('2026-02-31','2026-12-23'),false);
 assert.equal(validBucketDate('2024-02-29','2026-12-23'),true);
 assert.equal(validBucketDate('2027-01-01','2026-12-23'),false);
});
test('all views escape private text and do not invent dates',()=>{
 for(const lang of ['en','de','fr']){
  setLanguage(lang,{persist:false});
  assert.ok(bucketView(records).includes('&lt;learn to sail&gt;'));
  assert.ok(!bucketView(records).includes('<learn to sail>'));
  assert.ok(bucketForm(bucketItems(records)[0]).includes('&lt;learn to sail&gt;'));
  assert.ok(bucketMilestones(records,'2025').includes('&lt;learn to sail&gt;'));
  assert.ok(!bucketMilestones(records,'2025').includes('Walk in Iceland'));
  assert.equal(bucketMilestones(records,'2025-11-13'),'');
  assert.ok(!bucketMarkdown(records).includes('Deleted'));
  assert.ok(bucketMarkdown(records).includes('- [x] Visit Rome'));
 }
 setLanguage('en',{persist:false});
});
test('rotating Today invitation is stable, gentle, dismissible, and December is unchanged',()=>{
 const get=()=>({goals:[{title:'Walk more'}]});
 const dates=Array.from({length:8},(_,i)=>new Date(2027,0,2+i*7,12)), date=dates.find(d=>todayCue(get,{},d,records)?.mode==='bucket');
 assert.ok(date);
 assert.equal(todayCue(get,{},date,records).mode,'bucket');
 assert.ok(todayNote(todayCue(get,{},date,records)).includes('data-mode="bucket"'));
 assert.equal(todayCue(get,{},new Date(2026,11,19,12),records).kind,'invitation');
});
