// Self-test for the academy_state three-way merge (no database needed).
// Run: node scripts/sync-merge-selftest.mjs
import assert from 'node:assert/strict';
import { deepEqual, mergeAcademyData, describeAcademyData, summarizeDifference } from '../src/lib/syncMerge.js';

function testUnchanged() {
  const base = { version: 5, students: [{ id: 'S1', name: 'Ayesha', fee: 3000 }] };
  const merged = mergeAcademyData(base, base, { ...base });
  assert.ok(deepEqual(merged, base));
  console.log('ok - identical payloads stay identical');
}

function testSingleSideChanges() {
  const base = { version: 5, students: [{ id: 'S1', name: 'Ayesha', fee: 3000 }], tasks: [] };
  const local = { ...base, students: [{ id: 'S1', name: 'Ayesha', fee: 4000 }] };
  const remote = { ...base, tasks: [{ id: 'T1', title: 'Call parent' }] };
  const merged = mergeAcademyData(base, local, remote);
  assert.equal(merged.students[0].fee, 4000, 'local edit survives');
  assert.equal(merged.tasks.length, 1, 'remote addition survives');
  console.log('ok - changes from both sides are kept');
}

function testBothEditDifferentFields() {
  const base = { students: [{ id: 'S1', name: 'Ayesha', fee: 3000, teacher: 'Zara' }] };
  const local = { students: [{ id: 'S1', name: 'Ayesha', fee: 3000, teacher: 'Sumaira' }] };
  const remote = { students: [{ id: 'S1', name: 'Ayesha', fee: 4500, teacher: 'Zara' }] };
  const merged = mergeAcademyData(base, local, remote);
  assert.equal(merged.students[0].teacher, 'Sumaira', 'local field kept');
  assert.equal(merged.students[0].fee, 4500, 'remote field kept');
  console.log('ok - same record, different fields merged');
}

function testAdditionsFromBoth() {
  const base = { students: [] };
  const local = { students: [{ id: 'S1', name: 'Ayesha' }] };
  const remote = { students: [{ id: 'S2', name: 'Bilal' }] };
  const merged = mergeAcademyData(base, local, remote);
  assert.deepEqual(
    merged.students.map((s) => s.id).sort(),
    ['S1', 'S2'],
    'both additions kept'
  );
  console.log('ok - additions from both devices kept');
}

function testDeletionRespectedWhenOtherSideUnchanged() {
  const base = { students: [{ id: 'S1', name: 'Ayesha' }, { id: 'S2', name: 'Bilal' }] };
  const local = { students: [{ id: 'S1', name: 'Ayesha' }] }; // deleted S2 here
  const remote = { students: base.students };
  const merged = mergeAcademyData(base, local, remote);
  assert.deepEqual(merged.students.map((s) => s.id), ['S1']);
  console.log('ok - deletion applied when the other side did not edit');
}

function testDeletionVsEditKeepsWork() {
  const base = { students: [{ id: 'S1', name: 'Ayesha' }] };
  const local = { students: [] }; // deleted here
  const remote = { students: [{ id: 'S1', name: 'Ayesha', fee: 4000 }] }; // edited there
  const merged = mergeAcademyData(base, local, remote);
  assert.equal(merged.students.length, 1, 'edited record is not lost');
  assert.equal(merged.students[0].fee, 4000);
  console.log('ok - deletion never discards an edit from the other side');
}

function testNoBaseKeepsEverything() {
  const local = { students: [{ id: 'S1', name: 'Ayesha' }], tasks: [{ id: 'T1' }] };
  const remote = { students: [{ id: 'S2', name: 'Bilal' }], tasks: [] };
  const merged = mergeAcademyData(null, local, remote);
  assert.deepEqual(merged.students.map((s) => s.id).sort(), ['S1', 'S2']);
  assert.equal(merged.tasks.length, 1);
  console.log('ok - without a base no record is dropped');
}

function testVersionMovesForward() {
  const merged = mergeAcademyData({ version: 5 }, { version: 5 }, { version: 6 });
  assert.equal(merged.version, 6);
  console.log('ok - payload version only moves forward');
}

function testDescribe() {
  const text = describeAcademyData({ students: [1, 2], demos: [1], sessions: [], tasks: [1, 2, 3] });
  assert.match(text, /2 students/);
  assert.match(text, /3 tasks/);
  console.log('ok - summary text');
}

function testDifferenceSummary() {
  const diff = summarizeDifference(
    { students: [{ id: 'S1' }, { id: 'S2' }], tasks: [{ id: 'T1', done: false }] },
    { students: [{ id: 'S1' }], demos: [{ id: 'D1' }], tasks: [{ id: 'T1', done: true }] }
  );
  assert.deepEqual(diff.localOnly, ['1 students']);
  assert.deepEqual(diff.remoteOnly, ['1 demos']);
  assert.deepEqual(diff.changed, ['1 tasks']);
  console.log('ok - difference summary');
}

testUnchanged();
testSingleSideChanges();
testBothEditDifferentFields();
testAdditionsFromBoth();
testDeletionRespectedWhenOtherSideUnchanged();
testDeletionVsEditKeepsWork();
testNoBaseKeepsEverything();
testVersionMovesForward();
testDescribe();
testDifferenceSummary();
console.log('\nAll sync-merge checks passed');
