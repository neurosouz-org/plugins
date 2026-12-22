import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'

const prefix='plugins/neurosouz/skills/'
const skill=name=>readFileSync(prefix+name+'/SKILL.md','utf8')
test('Shared package only ships participation skills and no delegated executables',()=>{
  const names=['neurosouz-contribute','neurosouz-proof']
  assert.deepEqual(readdirSync(prefix).sort(),names)
  for(const name of names) assert.deepEqual(readdirSync(prefix+name),['SKILL.md'])
})
test('Author and reviewer expose the same map terms and separate editorial acceptance',()=>{
  for(const name of ['neurosouz-contribute','neurosouz-proof']){
    const text=skill(name)
    for (const token of ['max_up','start','PR','редактор','цикл','🟢','🟡','🔵']) assert.ok(text.includes(token),token)
  }
  assert.match(skill('neurosouz-contribute'),/все доступные документы/)
  assert.match(skill('neurosouz-contribute'),/отдельный issue не нужен/i)
})

test('Wiki navigation and pinned evidence share a contract across both skills', () => {
  for (const name of ['neurosouz-contribute', 'neurosouz-proof']) {
    const text = skill(name)
    for (const token of ['Wiki', 'x-nsz-parent', 'x-nsz-repository', 'x-nsz-root',
      '/blob/main/wiki/index.md', '/blob/<SHA>/wiki/']) {
      assert.ok(text.includes(token), name + ' lacks ' + token)
    }
  }
  const description = skill('neurosouz-contribute').split('\n')[2]
  assert.match(description, /кто уже исследовал.*только на чтение/i)
  assert.match(skill('neurosouz-proof').split('\n')[2], /Wiki/)
})
