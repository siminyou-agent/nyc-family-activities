import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validate,validateSources} from '../scripts/contract.mjs';

// Candidate runs read staging; historical regression runs read the immutable archive.
const root=process.env.EDITION_DATA_DIR?pathToFileURL(resolve(process.env.EDITION_DATA_DIR)+'/'):new URL('../datasets/2026-12-08/',import.meta.url);
const load=async name=>JSON.parse(await readFile(new URL(name,root),'utf8'));

test('December 8 edition has fresh dates, occurrence provenance and bilingual scope',async()=>{
  const data=await load('events.json'),sources=await load('sources.json');
  validate(data);validateSources(data,sources);
  assert.deepEqual([data.edition.id,data.edition.start,data.edition.end,data.edition.verifiedOn,data.edition.mode],['2026-12-08','2026-12-08','2026-12-21','2026-12-08','scheduled']);
  assert.match(data.edition.scope,/12\/8–12\/21/);
  assert.match(data.translations.en.edition.scope,/December 8 through December 21, 2026/);
  assert(sources.sources.every(s=>s.checkedOn==='2026-12-08'));
  for(const e of data.events)for(const s of e.sessions){
    assert(s.date>='2026-12-08'&&s.date<='2026-12-21');
    assert(s.sourceUrl.startsWith('https://'));
    assert.notEqual(s.availability,'cancelled');
  }
});

test('December 8 range-page overlaps are explicitly reconciled through daily calendars',async()=>{
  const data=await load('events.json'),parks=await load('parks_coverage.json'),nassau=await load('nassau_coverage.json');
  assert.equal(parks.allCalendar.pages,12);
  assert.equal(parks.totalRows,569);
  assert.equal(parks.distinctMainRows,560);
  assert.equal(parks.reconciledUnique,569);
  assert.equal(parks.reconciled,true);
  assert.equal(parks.dailyCrosscheck.length,16);
  assert.equal(new Set(parks.dailyCrosscheck.map(p=>p.url.replace(/\/p\d+$/,''))).size,14);
  assert(parks.audits.every(a=>a.complete&&a.rows===a.total&&!a.missingFromAll.length));
  assert.equal(nassau.libraryScopes.length,54);
  assert.equal(nassau.calendarReadable,48);
  assert.deepEqual(nassau.range,{start:'2026-12-08',end:'2026-12-21'});
  const pop=data.events.find(e=>e.source.url.includes('cozy-cookie-cheer-session-1'));
  assert(pop);
  assert.equal(pop.ages.basis,'editorial');
  assert.equal(pop.ages.min,3);
  assert.equal(pop.ages.max,11);
  const ball=data.events.find(e=>e.source.url.endsWith('/winter-solstice-ball'));
  assert(ball);
  assert.equal(ball.price.kind,'paid');
  assert.match(data.translations.en.events[ball.id].price,/\$35/);
  assert.equal(ball.ages.min,12);
  const giveaways=data.events.filter(e=>e.source.url.includes('holiday-toy-giveaway'));
  assert(giveaways.every(e=>e.sessions.every(s=>s.availability==='closed')));
});
