import assert from 'node:assert/strict';
import {clockStrings,offsetMinutes,resolveCivil,simulationClock,clockAngles,validZone} from '../core/civil-time.mjs';
let count=0;const eq=(a,b)=>{assert.deepEqual(a,b);count++;};
const now=new Date('2027-01-01T00:15:00Z');
eq(clockStrings(now,'America/Los_Angeles'),{date:'2026-12-31',time:'16:15:00'});
eq(clockStrings(now,'Asia/Tokyo'),{date:'2027-01-01',time:'09:15:00'});
eq(offsetMinutes(now,'Asia/Kathmandu'),345);
eq(resolveCivil('2027-07-01','12:00:00','Europe/Lisbon').instant.toISOString(),'2027-07-01T11:00:00.000Z');
eq(resolveCivil('2027-01-01','12:00:00','Europe/Lisbon').instant.toISOString(),'2027-01-01T12:00:00.000Z');
const gap=resolveCivil('2027-03-28','01:30:00','Europe/Lisbon');eq(gap.status,'skipped');eq(gap.time,'02:30:00');
const fold=resolveCivil('2027-10-31','01:30:00','Europe/Lisbon');eq(fold.status,'repeated');eq(fold.instant.toISOString(),'2027-10-31T00:30:00.000Z');
eq(simulationClock({now,zone:'Asia/Tokyo'}).instant,now);
eq(simulationClock({now,zone:'Asia/Tokyo',autoDate:false,date:'2027-02-01'}).instant.toISOString(),'2027-02-01T00:15:00.000Z');
eq(clockAngles('03:30:00'),{hour:105,minute:180,second:0});eq(validZone('Not/AZone'),false);
for(const zone of ['UTC','Europe/Lisbon','America/New_York','Asia/Tokyo','Asia/Kathmandu','Australia/Lord_Howe','Pacific/Auckland','Pacific/Chatham'])for(let m=0;m<12;m++){const t=new Date(Date.UTC(2027,m,15,12,34,56));const p=clockStrings(t,zone);eq(resolveCivil(p.date,p.time,zone).instant.toISOString(),t.toISOString());}
console.log(`Civil time: ${count} checks passed`);
