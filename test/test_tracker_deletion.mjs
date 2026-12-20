import test from 'node:test';
import assert from 'node:assert/strict';
import { Vault } from '../public/store.js';
import { defaults, trackerCatalog, forgetTrackers } from '../public/trackers.js';
import { makePlotData } from '../public/carpet.js';
import { questions } from '../public/ritual.js';

test('disabling a tracker stops questions, without removing answers or plots', () => {
  const trackers = [{id:'mood',name:'Mood',active:false,type:'choice'}];
  const entries = [{date:'2026-12-19',answers:{mood:'Good'}}];
  assert.equal(questions(trackers).length,0);
  assert.equal(makePlotData({trackers, entries, year:2026, today:'2026-12-20'}).data.get('mood').years.get(2026).size,1);
});

test('deleting a built-in purges answers and notes even in trash and recovery, preserving unrelated data', async () => {
  const vault = new Vault();
  vault.persistEdit = async () => {};
  const data = {answers:{cry:'A little',mood:'Good','cry-reason':'Relief'},notes:{cry:'private detail'},text:'Keep me',ritualPosition:'cry'};
  vault.records['entry:2026-12-20'] = {data,revision:7};
  vault.records['entry:2026-12-19'] = {data:{...data,deleted:true},revision:3};
  vault.records['recovery:sample'] = {data:{recordId:'entry:2026-12-20',record:data},revision:1};
  await vault.deleteTracker('cry',{trackers:defaults,plotOrder:['cry','mood']});
  assert.equal(vault.get('entry:2026-12-20').text,'Keep me');
  assert.equal(vault.get('entry:2026-12-20').ritualPosition,null);
  assert.deepEqual(vault.get('entry:2026-12-19').answers,{mood:'Good','cry-reason':'Relief'});
  assert.equal(vault.get('entry:2026-12-19').deleted,true);
  assert.deepEqual(vault.get('recovery:sample').record.notes,{});
  assert.deepEqual(vault.get('settings').plotOrder,['mood']);
  const catalog=trackerCatalog(vault.get('settings'),vault.deletedTrackers());
  assert.equal(catalog.some(t=>t.id==='cry'),false);
  assert.equal(catalog.find(t=>t.id==='cry-reason').active,false);
  assert.equal(catalog.find(t=>t.id==='cry-reason').condition,null);
  assert.deepEqual(forgetTrackers('entry:2026-12-20',data,vault.deletedTrackers()).notes,{});
  assert.equal(vault.purgeDeletedTrackers(),false);
});
