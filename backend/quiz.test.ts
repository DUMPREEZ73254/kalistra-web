import {test,expect} from 'bun:test'
import { newQuiz, apply, visible, review, composition, generate, maxSize, best, roster } from './quiz'
import type { Role, Settings, Command, Quiz } from './quiz'

const teacher:Role={role:'teacher'}
const me:Role={role:'student',name:'Estesti'}
const other:Role={role:'student',name:'Masp'}
const standard:Settings={title:'Kuis 1',packs:[1,2,5],size:25,limit:2,note:'Semangat!'}
const setup=(s:Partial<Settings>={},publish=true):Extract<Command,{op:'create'}>=>({
  op:'create',settings:{...standard,...s},publish,requestId:crypto.randomUUID()
})
const begin=(q:Quiz,who:Role=me,expected=0)=>apply(q,who,{op:'begin',id:q.id,expected}).attempt!

test('semua 1.023 kombinasi memiliki kuota seimbang dan soal terurut unik',()=>{
  let full=0
  for(let mask=1;mask<1024;mask++){
    const packs=Array.from({length:10},(_,i)=>i+1).filter(p=>mask&(1<<(p-1)))
    const size=maxSize(packs)
    if(size===25)full++
    const items=generate({...standard,packs,size})
    expect(new Set(items.map(([a,b])=>a+'x'+b)).size).toBe(size)
    expect(items.every(([a,b])=>a>=1&&a<=10&&packs.includes(b))).toBeTrue()
    const {bars,parts}=composition(packs,size)
    expect(bars.reduce((sum,b)=>sum+b.percent,0)).toBe(100)
    expect(parts.every(p=>items.filter(([,b])=>p.pack===b).length===p.n)).toBeTrue()
    expect(Math.max(...parts.map(p=>p.n))-Math.min(...parts.map(p=>p.n))).toBeLessThanOrEqual(1)
  }
  expect(full).toBe(968)
})
test('batas 10, 20, 25 dan tingkat otomatis sesuai proporsi',()=>{
  expect(maxSize([2])).toBe(10)
  expect(maxSize([2,3])).toBe(20)
  expect(composition([1,2,5],25).level).toBe('Mudah')
  expect(composition([1,2,7],25).level).toBe('Sedang')
  expect(composition([3,4,5],20).level).toBe('Sedang')
  expect(composition([4,7],20).level).toBe('Sulit')
  expect(composition([1,5,10],25).parts.map(p=>p.n)).toEqual([9,8,8])
  for(const patch of [{size:26},{size:9},{packs:[2],size:20},{packs:[1,2],size:21},{packs:[0,1,2]},{packs:[1,1,1]},{limit:3},{title:' '}]){
    expect(()=>newQuiz(setup(patch),teacher)).toThrow()
  }
})
test('hanya guru dapat menerbitkan kuis. Siswa tidak dapat membuka draf',()=>{
  const cmd=setup({},false)
  expect(()=>newQuiz(cmd,me)).toThrow()
  const q=newQuiz(cmd,teacher)
  expect(()=>visible(q,me)).toThrow()
  expect(()=>begin(q)).toThrow()
  const edit={op:'edit',id:q.id,settings:standard,publish:true} as const
  apply(q,teacher,edit)
  expect(()=>apply(q,teacher,edit)).toThrow()
  expect(()=>apply(q,me,{op:'close',id:q.id})).toThrow()
  expect(()=>begin(q,teacher)).toThrow()
})
test('melanjutkan, menyimpan, menilai dan membuka rincian hanya setelah dikumpulkan',()=>{
  const q=newQuiz(setup(),teacher)
  const a=begin(q)
  expect(begin(q).id).toBe(a.id)
  expect(visible(q,other).attempts.length).toBe(0)
  expect(()=>review(q,teacher,a.id)).toThrow()
  const answers=a.pairs.map(([x,y])=>x*y)
  const save={op:'save',id:q.id,attempt:a.id,version:0,answers} as const
  expect(()=>apply(q,other,save)).toThrow()
  apply(q,me,save)
  expect(begin(q).answers).toEqual(answers)
  expect(()=>apply(q,me,save)).toThrow()
  const info=JSON.stringify(visible(q,teacher))
  expect(info).not.toMatch(/answers|pairs|key/)
  expect(()=>review(q,teacher,a.id)).toThrow()
  const submit={...save,op:'submit',version:1} as const
  expect(()=>apply(q,me,{...submit,answers:Array(25).fill(null)})).toThrow()
  apply(q,me,submit)
  apply(q,me,submit)
  expect(()=>review(q,me,a.id)).toThrow()
  const r=review(q,teacher,a.id)
  expect(r.score).toBe(100)
  expect(r.rows.every(item=>item.answer===item.key)).toBeTrue()
  expect(()=>begin(q)).toThrow()
  const b=begin(q,me,1)
  expect(b.pairs).not.toEqual(a.pairs)
  apply(q,me,{...submit,attempt:b.id,answers:Array(25).fill(0),version:0})
  expect(b.score).toBe(0)
  expect(best(visible(q,me).attempts)).toBe(100)
  expect(()=>begin(q,me,2)).toThrow()
})
test('lima tempat terpisah, pembatasan sekali, tutup dan buka kembali',()=>{
  const q=newQuiz(setup({limit:1,packs:[2],size:10}),teacher)
  for(const name of roster){
    const who:Role={role:'student',name}
    const a=begin(q,who)
    apply(q,teacher,{op:'close',id:q.id})
    expect(()=>begin(q,who)).toThrow()
    apply(q,teacher,{op:'open',id:q.id})
    expect(begin(q,who).id).toBe(a.id)
    apply(q,who,{op:'submit',id:q.id,attempt:a.id,version:0,answers:Array(10).fill(0)})
    expect(()=>begin(q,who,1)).toThrow()
    expect(visible(q,who).attempts.length).toBe(1)
  }
  expect(visible(q,teacher).attempts.length).toBe(5)
})
