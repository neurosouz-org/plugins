// Offline replay of a normalized exercise. No machine or network clients.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const header = 'minute,node,feed,service,power'
export function parse(text) {
  const [first, ...lines] = text.trimEnd().split(/\r?\n/)
  if (first !== header || !lines.length) throw Error('Нужны заголовок и наблюдения')
  const rows = []
  const last = new Map()
  for (const [i, line] of lines.entries()) {
    const cells = line.split(',')
    const [raw, node, feed, service, power] = cells
    const t = Number(raw)
    if (cells.length !== 5 || !/^(0|[1-9][0-9]*)$/.test(raw) || !Number.isSafeInteger(t)
        || !/^[a-zA-Z0-9_-]{1,48}$/.test(node)
        || !['missing', 'seen', 'unknown'].includes(feed)
        || !['running', 'failed', 'unknown'].includes(service)
        || !['on', 'off', 'unknown'].includes(power)) throw Error('Неверные данные в строке ' + (i + 2))
    const prev = last.get(node)
    if (prev && t < prev.t) throw Error('Нарушена хронология в строке ' + (i + 2))
    if (prev && t === prev.t) {
      if (line !== prev.line) throw Error('Противоречие в строке ' + (i + 2))
      continue
    }
    last.set(node, {t, line})
    rows.push({t, node, feed, service, power})
  }
  return rows.sort((a, b) => a.t - b.t)
}

function channel() {
  return {open: false, bad: 0, good: 0}
}
function step(s, value, bad, consecutive) {
  if (!consecutive || value === 'unknown') s.bad = s.good = 0
  if (value === 'unknown') return
  s.bad = value === bad ? s.bad + 1 : 0
  s.good = value === bad ? 0 : s.good + 1
  if (!s.open && s.bad === 3) {
    s.open = true
    return 'open'
  }
  if (s.open && s.good === 2) {
    s.open = false
    return 'close'
  }
}

export function replay(text) {
  const states = new Map()
  const events = []
  for (const {t, node, feed, service, power} of parse(text)) {
    const s = states.get(node) ?? {feed: channel(), service: channel(), lastPower: 'unknown'}
    const consecutive = s.t !== undefined && t === s.t + 1
    const emit = event => events.push([t, node, event])
    // No inference about power from the other channels.
    if (power !== 'unknown') {
      if (power === 'off' && s.lastPower !== 'off') emit('power-off')
      if (power === 'on' && s.lastPower === 'off') emit('power-on')
      s.lastPower = power
    }
    const change = step(s.feed, feed, 'missing', consecutive)
    if (change) {
      emit(change === 'open' ? 'feed-lost' : 'feed-restored')
    }
    const processChange = step(s.service, service, 'failed', consecutive)
    if (processChange) emit(processChange === 'open' ? 'service-down' : 'service-recovered')
    Object.assign(s, {t, current: {feed, service, power}})
    states.set(node, s)
  }
  const tail = Array.from(states, ([node, s]) => ({
    node, minute: s.t, ...s.current,
    open: ['feed','service'].filter(k => s[k].open),
    recovering: ['feed','service'].filter(k => s[k].open && s[k].good === 1)
  }))
  return {events, tail}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw Error('Ожидается один путь к таблице')
    const result = replay(readFileSync(process.argv[2], 'utf8'))
    const reasons = {
      'power-off': 'контроллер подтвердил отключённое питание',
      'power-on': 'контроллер подтвердил включение питания',
      'feed-lost': 'три наблюдения без замера, видимость потеряна',
      'feed-restored': 'два новых замера, видимость вернулась',
      'service-down': 'три проверки службы с отказом',
      'service-recovered': 'два подтверждения, что служба запущена'
    }
    console.log('Подтверждённые события по минутам')
    if (!result.events.length) console.log('Нет подтверждённых переходов')
    for (const row of result.events) console.log([...row, reasons[row[2]]].join(' · '))
    console.log('Последние наблюдения по узлам')
    for (const r of result.tail) {
      console.log([r.minute, r.node, 'метрики ' + r.feed, 'служба ' + r.service,
        'питание ' + r.power, 'открыто ' + (r.open.join(', ') || 'нет'),
        'ждём подтверждения ' + (r.recovering.join(', ') || 'нет')].join(' · '))
    }
  } catch (error) {
    console.error(error.code ? 'Не удалось прочитать таблицу' : error.message)
    process.exitCode = 1
  }
}
