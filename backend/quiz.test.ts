import {test,expect} from 'bun:test'
import { defaultDue, dayWIB, dueOf, atTime, fromWIB, newQuiz, apply, visible, review, composition, generate, maxSize, best, roster } from './quiz'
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
  expect(()=>review(q,me,a.id)).toThrow()
  const submit={...save,op:'submit',version:1} as const
  expect(()=>apply(q,me,{...submit,answers:Array(25).fill(null)})).toThrow()
  apply(q,me,submit)
  apply(q,me,submit)
  expect(()=>review(q,other,a.id)).toThrow()
  const r=review(q,teacher,a.id)
  expect(review(q,me,a.id)).toEqual(r)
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

test('ralat mempertahankan penilaian, versi dan soal yang sudah dimulai, termasuk data lama',()=>{
  const q=newQuiz(setup({size:10}),teacher)
  const first=begin(q)
  delete first.snapshot
  delete first.edition
  const values=first.pairs.map(([a,b])=>a*b)
  apply(q,me,{op:'save',id:q.id,attempt:first.id,version:0,answers:values})
  const settings={...standard,title:'Tugas revisi',packs:[1,3,7]}
  const cmd={op:'revise',id:q.id,settings,edition:1} as const
  expect(()=>apply(q,me,cmd)).toThrow()
  expect(()=>apply(q,teacher,{...cmd,settings:{...settings,packs:[1]}})).toThrow()
  apply(q,teacher,cmd)
  expect(q.status).toBe('active')
  expect(q.edition).toBe(2)
  expect(()=>apply(q,teacher,cmd)).toThrow()
  expect(()=>apply(q,other,{op:'begin',id:q.id,expected:0,edition:1})).toThrow()
  expect(begin(q).snapshot?.size).toBe(10)
  expect(begin(q).answers).toEqual(values)
  expect(visible(q,teacher).attempts[0]?.size).toBe(10)
  expect(JSON.stringify(visible(q,teacher))).not.toMatch(/answers|pairs|snapshot/)
  expect(()=>review(q,teacher,first.id)).toThrow()
  apply(q,me,{op:'submit',id:q.id,attempt:first.id,answers:values,version:1})
  const old=review(q,teacher,first.id)
  expect(old.score).toBe(100)
  expect(old.title).toBe('Kuis 1')
  expect(old.rows.length).toBe(10)
  const next=begin(q,me,1)
  expect(next.pairs.length).toBe(25)
  expect(next.edition).toBe(2)
  expect(next.snapshot?.title).toBe('Tugas revisi')
  expect(()=>apply(q,teacher,{...cmd,edition:2,settings:{...settings,limit:1}})).toThrow()
  expect(q.limit).toBe(2)
  apply(q,teacher,{op:'close',id:q.id})
  apply(q,teacher,{...cmd,edition:2,settings:{...settings,title:'Ralat 2'}})
  expect(q.status).toBe('closed')
  expect(review(q,teacher,first.id)).toEqual(old)
  expect(review(q,me,first.id)).toEqual(old)
  expect(()=>review(q,me,next.id)).toThrow()
})
test('sampah bisa dibatalkan dan dipulihkan dengan riwayat lengkap',()=>{
  for(const state of ['draft','active','closed']){
    const q=newQuiz(setup({},state!=='draft'),teacher)
    if(state!=='draft'){
      const a=begin(q)
      apply(q,me,{op:'submit',id:q.id,attempt:a.id,version:0,answers:Array(25).fill(10)})
      begin(q,other)
      if(state==='closed')apply(q,teacher,{op:'close',id:q.id})
    }
    const before=structuredClone(q)
    expect(()=>apply(q,other,{op:'trash',id:q.id})).toThrow()
    apply(q,teacher,{op:'trash',id:q.id})
    expect(visible(q,teacher).trashedAt).toBeTruthy()
    expect(()=>visible(q,me)).toThrow()
    expect(()=>begin(q,other)).toThrow()
    expect(()=>apply(q,other,{op:'restore',id:q.id})).toThrow()
    expect(()=>apply(q,teacher,{op:'revise',settings:standard,id:q.id,edition:1})).toThrow()
    apply(q,teacher,{op:'restore',id:q.id})
    expect(q).toEqual(before)
  }
})

const before=Date.parse('2026-12-27T23:30:00+07:00')
const midnight=Date.parse('2026-12-28T00:00:00+07:00')
test('tenggat WIB untuk data lama, termasuk tepat saat berganti hari dan draf lama',()=>{
  const q=newQuiz(setup(),teacher,before)
  delete q.dueAt
  expect(dueOf(q)).toBe('2026-12-27T16:59:00.000Z')
  expect(visible(q,teacher,before).status).toBe('active')
  expect(visible(q,teacher,midnight).status).toBe('closed')
  expect(visible(q,me,midnight).expired).toBeTrue()
  expect(q.status).toBe('active')
  expect(()=>apply(q,me,{op:'begin',id:q.id,expected:0},midnight)).toThrow('habis')
  expect(dayWIB(midnight)).toBe('2026-12-28')
  expect(fromWIB('2026-12-28','00:00')).toBe(midnight)
  expect(defaultDue(midnight-1)).toBe('2026-12-28T16:59:00.000Z')
  q.status='draft'
  expect(visible(q,teacher,midnight).status).toBe('draft')
  expect(visible(q,teacher,midnight).dueAt).toBeUndefined()
})
test('pada tenggat siswa tidak dapat mulai, lanjut, simpan, kirim, atau mengulang',()=>{
  const dueAt=new Date(midnight).toISOString()
  const q=newQuiz(setup({dueAt}),teacher,before)
  const start={op:'begin',id:q.id,expected:0} as const
  const a=apply(q,me,start,before).attempt!
  const answers=a.pairs.map(([x,y])=>x*y)
  const save={op:'save',id:q.id,attempt:a.id,version:0,answers} as const
  apply(q,me,save,midnight-1)
  const old=visible(q,teacher,before)
  expect(atTime(old,midnight).status).toBe('closed')
  expect(()=>apply(q,other,start,midnight)).toThrow()
  expect(()=>apply(q,me,start,midnight)).toThrow()
  expect(()=>apply(q,me,{...save,version:1},midnight)).toThrow()
  const send={...save,op:'submit',version:1} as const
  expect(()=>apply(q,me,send,midnight)).toThrow()
  expect(a.submitted).toBeNull()
  expect(a.answers).toEqual(answers)
  const extend={op:'extend',id:q.id,previous:dueAt,dueAt:new Date(midnight+60000).toISOString()} as const
  expect(()=>apply(q,me,extend,midnight)).toThrow()
  expect(()=>apply(q,teacher,{...extend,dueAt},midnight)).toThrow()
  expect(apply(q,teacher,extend,midnight).quiz.status).toBe('active')
  expect(()=>apply(q,teacher,extend,midnight)).toThrow()
  expect(apply(q,me,start,midnight).attempt?.id).toBe(a.id)
  expect(apply(q,me,send,midnight+100).quiz.attempts[0]?.score).toBe(100)
  expect(()=>apply(q,me,{...start,expected:1},midnight+60000)).toThrow()
  expect(review(q,teacher,a.id).score).toBe(100)
})
test('validasi tanggal, publikasi draf, penutupan awal dan ralat',()=>{
  const late=new Date(before-3600000).toISOString()
  const later=new Date(midnight+3600000).toISOString()
  for(const dueAt of ['','salah','2026-02-30T08:35:00.000Z',late]){
    expect(()=>newQuiz(setup({dueAt}),teacher,before)).toThrow()
  }
  const q=newQuiz(setup({dueAt:late},false),teacher,before)
  const publish={op:'edit',id:q.id,publish:true,settings:{...standard,dueAt:late}} as const
  expect(()=>apply(q,teacher,publish,before)).toThrow()
  expect(q.status).toBe('draft')
  apply(q,teacher,{...publish,settings:{...standard,dueAt:later}},before)
  expect(q.dueAt).toBe(later)
  apply(q,teacher,{op:'close',id:q.id},before)
  expect(visible(q,me,before).manualClosed).toBeTrue()
  expect(()=>apply(q,teacher,{op:'open',id:q.id},midnight+3600000)).toThrow()
  apply(q,teacher,{op:'revise',id:q.id,edition:1,settings:{...standard,dueAt:new Date(midnight+7200000).toISOString()}},midnight+3600000)
  expect(visible(q,teacher,midnight+3600000).status).toBe('closed')
})

test('pembahasan dibatasi per siswa dan per percobaan, termasuk saat kuis ditutup dan dipulihkan',()=>{
  const q=newQuiz(setup({size:10}),teacher)
  const first=begin(q)
  const answers=first.pairs.map(([x,y],i)=>i===6 ? 0 : x*y)
  apply(q,me,{op:'submit',id:q.id,attempt:first.id,version:0,answers})
  const second=begin(q,me,1)
  const peer=begin(q,other)
  for(const [who,a] of [[me,second],[other,peer]] as const){
    apply(q,who,{op:'submit',id:q.id,attempt:a.id,version:0,answers:a.pairs.map(([x,y])=>x*y)})
  }
  const before=structuredClone(q)
  const details=review(q,me,first.id)
  expect(details.score).toBe(90)
  expect(details.rows).toEqual(first.pairs.map(([x,y],i)=>({a:x,b:y,answer:answers[i]!,key:x*y})))
  expect(details.rows[6]!.answer).toBe(0)
  expect(review(q,me,second.id).score).toBe(100)
  expect(review(q,other,peer.id)).toEqual(review(q,teacher,peer.id))
  expect(()=>review(q,other,first.id)).toThrow()
  expect(()=>review(q,me,peer.id)).toThrow()
  expect(()=>review(q,me,crypto.randomUUID())).toThrow()
  expect(()=>review({...q,status:'draft'},me,first.id)).toThrow()
  expect(JSON.stringify(visible(q,me))).not.toMatch(/"answers"|"pairs"|"key"|"rows"/)
  expect(q).toEqual(before)
  apply(q,teacher,{op:'close',id:q.id})
  expect(review(q,me,first.id)).toEqual(details)
  apply(q,teacher,{op:'trash',id:q.id})
  expect(()=>review(q,me,first.id)).toThrow()
  apply(q,teacher,{op:'restore',id:q.id})
  expect(review(q,me,first.id)).toEqual(details)
})
