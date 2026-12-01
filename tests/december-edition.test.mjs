import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const root=new URL('../datasets/2026-12-01/',import.meta.url);
const load=async name=>JSON.parse(await readFile(new URL(name,root),'utf8'));

test('December edition preserves the reviewed window and reconciled official coverage',async()=>{
  const data=await load('events.json'),sources=await load('sources.json');
  const parks=await load('parks_coverage.json'),nassau=await load('nassau_coverage.json');
  assert.deepEqual([data.edition.start,data.edition.end,data.edition.verifiedOn,data.edition.mode],['2026-12-01','2026-12-14','2026-12-01','scheduled']);
  assert.equal(parks.allCalendar.pages,12);
  assert.equal(parks.allCalendar.reportedOccurrences,580);
  assert.equal(parks.detailsVerified,112);
  assert.equal(nassau.calendarRecords,2650);
  assert.equal(nassau.calendarReadable,48);
  assert(sources.sources.every(s=>s.checkedOn==='2026-12-01'));
  for(const e of data.events)for(const s of e.sessions){
    assert(s.date>='2026-12-01'&&s.date<='2026-12-14');
    assert(s.sourceUrl.startsWith('https://'));
  }
});

test('December exceptions distinguish paid photos, membership and conflicting official details',async()=>{
  const data=await load('events.json'),parks=await load('parks_coverage.json');
  const find=title=>data.events.find(e=>data.translations.en.events[e.id].title===title);
  const christmas=find('Conference House Colonial Christmas');
  assert(christmas);
  assert.equal(christmas.price.kind,'paid');
  assert.match(data.translations.en.events[christmas.id].price,/photo \$10 per person/);
  const ballet=data.events.find(e=>e.source.url.includes('be-bold'));
  assert(ballet);
  assert.equal(ballet.price.kind,'members');
  assert.equal(ballet.booking,'members');
  assert(parks.excluded.some(e=>/Elton Street/.test(e.reason)));
  assert(parks.excluded.some(e=>/Shore Road/.test(e.reason)));
  assert(data.events.every(e=>!/^CANCEL(?:L)?ED/i.test(data.translations.en.events[e.id].title)));
});
