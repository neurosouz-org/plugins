import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {replay} from '../plugins/neurosouz/skills/beszel-signal-check/scripts/replay.mjs'

const skill = new URL('../plugins/neurosouz/skills/beszel-signal-check/',import.meta.url)
const table = (...rows) => replay(['minute,node,feed,service,power',...rows].join('\n'))
const row = (t,feed,process='unknown',power='unknown',name='a') => [t,name,feed,process,power].join(',')
const missing = t => row(t,'missing')
const seen = t => row(t,'seen')
const loss = [missing(1),missing(2),missing(3)]

test('Instruction defines a table input, excludes installation and does not rely on a neighbouring checkout',()=>{
  const text = readFileSync(new URL('SKILL.md',skill),'utf8')
  assert.match(text.split('\n')[2],/таблицу.*Beszel.*Пропусти при установке.*живой диагностике/)
  assert.match(text,/minute,node,feed,service,power/)
  assert.doesNotMatch(text,/examples\/|\.\.\//)
  const result = spawnSync(process.execPath,[fileURLToPath(new URL('scripts/replay.mjs',skill))],{encoding:'utf8'})
  assert.equal(result.status,1)
  assert.match(result.stderr,/один путь/)
})

test('A silent collector alone cannot prove power loss and a duplicate cannot close an incident',()=>{
  const before=table(...loss,seen(4),seen(4))
  assert.deepEqual(before.events,[[3,'a','feed-lost']])
  assert.deepEqual(before.tail[0].recovering,['feed'])
  assert.deepEqual(table(...loss,seen(4),seen(4),seen(5)).events,[[3,'a','feed-lost'],[5,'a','feed-restored']])
  assert.deepEqual(table(...loss,seen(4),seen(6)).tail[0].open,['feed'])
  assert.deepEqual(table(...loss,seen(4),row(5,'unknown'),seen(6)).tail[0].open,['feed'])
})
test('Observation gaps and unknown values interrupt a pending series',()=>{
  assert.deepEqual(table(missing(1),missing(2),missing(4)).events,[])
  assert.deepEqual(table(missing(1),row(2,'unknown'),missing(3)).events,[])
})
test('Service failure remains visible while data arrives, recovery is channel-specific',()=>{
  const service=(t,v)=>row(t,'seen',v)
  const rows=[1,2,3].map(t=>service(t,'failed'))
  assert.deepEqual(table(...rows,seen(4),service(5,'running'),service(6,'running')).events,
    [[3,'a','service-down'],[6,'a','service-recovered']])
})
test('Control signal is independent of telemetry and machine identity',()=>{
  const rows=[1,2,3,4,5,6].flatMap(t=>[
    row(t,t<5?'missing':'seen','unknown',t<4?'off':'on'),row(t,'seen','unknown','unknown','b')])
  const events=table(...rows).events
  assert.deepEqual(events,[[1,'a','power-off'],[3,'a','feed-lost'],[4,'a','power-on'],[6,'a','feed-restored']])
  assert.deepEqual(table(...rows.map(s=>s.replace(/,(off|on)$/,',unknown'))).events,events.filter(e=>!e[2].startsWith('power-')))
})
test('Bad inputs stop the calculation and are not silently recoded',()=>{
  assert.throws(()=>table(missing(1),seen(1)),/Противоречие/)
  assert.throws(()=>table(seen(2),seen(1)),/хронология/)
  assert.throws(()=>table(row(1,'bogus')),/Неверные/)
  assert.throws(()=>table(row(-1,'seen')),/Неверные/)
  assert.throws(()=>table(),/заголовок/)
})

test('Initial power on, gaps and repeated samples are not extra power events',()=>{
  const values=['on','on','off','off','unknown','off','on','on']
  assert.deepEqual(table(...values.map((v,i)=>row(i,'unknown','unknown',v))).events,
    [[2,'a','power-off'],[6,'a','power-on']])
})
