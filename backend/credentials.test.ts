import { expect, test } from 'bun:test'
import { loginName, makePassword, newKey, passwordHash, profile, signSession, verifySession } from './credentials'
import { apply, listed, newQuiz, visible, type Role } from './quiz'
import { directory, type Account } from '../src/lib/directory'
import { overview } from '../src/lib/monitor'

test('username dan absen tidak bergantung pada lima nama demo',()=>{
  expect(profile('  Réna  Putri ',1)).toEqual({name:'Réna Putri',attendance_no:1})
  expect(loginName('Réna Putri',1)).toBe('rena01')
  expect(loginName('Dwi',120)).toBe('dwi120')
  expect(loginName('林',2)).toBe('siswa02')
  for(const n of [0,1.5,-1,1000,'1',null])expect(()=>profile('Rani',n)).toThrow()
  for(const s of ['','   ','=rumus','<nama>','a'.repeat(61)])expect(()=>profile(s,1)).toThrow()
})
test('sandi acak tiga kata, disimpan dengan hash dan salt',async()=>{
  const password=makePassword()
  expect(password).toMatch(/^[a-z]{3,}-[a-z]{3,}-[a-z]{3,}\d{4}$/)
  const hash=await passwordHash(password)
  expect(hash).toStartWith('$argon2id$')
  expect(hash).not.toContain(password)
  expect(hash).not.toBe(await passwordHash(password))
  expect(await Bun.password.verify(password,hash)).toBe(true)
  expect(await Bun.password.verify('rani01',hash)).toBe(false)
})
test('JWT khusus siswa, berbeda per sesi dan tidak berlaku setelah rotasi',async()=>{
  const id=crypto.randomUUID(),secret=newKey()
  const token=await signSession(id,secret)
  await verifySession(token,id,secret)
  expect(token).not.toEqual(await signSession(id,secret))
  await expect(verifySession(token,crypto.randomUUID(),secret)).rejects.toThrow()
  await expect(verifySession(token,id,newKey())).rejects.toThrow()
})
const time=Date.now()
const makeAccount=(i:number):Account=>({name:'Ayu',id:crypto.randomUUID(),username:'ayu0'+i,attendance_no:i,
  created_at:new Date(time).toISOString(),revision:1})
const teacher:Role={role:'teacher',students:[]}
const make=()=>newQuiz({op:'create',requestId:crypto.randomUUID(),publish:true,settings:{
  title:'Kuis',packs:[2],limit:1,size:10,note:'',dueAt:new Date(time+3600000).toISOString()
}},teacher,time)

test('dua nama sama, delapan peserta berbeda, batas percobaan dan pesan per ID',()=>{
  const accounts=Array.from({length:8},(_,i)=>makeAccount(i+1))
  const group=directory(accounts), q=make()
  expect(group.label(accounts[0]!.id)).toBe('Ayu · 01')
  const owner:Role={role:'teacher',students:group.ids}
  for(const name of group.ids){
    const pupil:Role={role:'student',name}
    const attempt=apply(q,pupil,{id:q.id,op:'begin',expected:0}).attempt!
    apply(q,pupil,{id:q.id,op:'submit',attempt:attempt.id,version:0,answers:attempt.pairs.map(([a,b])=>a*b)})
    expect(()=>apply(q,pupil,{id:q.id,op:'begin',expected:1})).toThrow()
    expect(visible(q,pupil).attempts).toHaveLength(1)
  }
  expect(overview(visible(q,owner),group).rows).toHaveLength(8)
  const first=group.ids[0]!,second=group.ids[1]!
  const msg={op:'contact' as const,id:q.id,requestId:crypto.randomUUID(),text:'Selamat!',purpose:'direct' as const}
  expect(()=>apply(q,owner,{...msg,students:[crypto.randomUUID()]})).toThrow()
  expect(()=>apply(q,owner,{...msg,students:['Estesti']})).toThrow()
  apply(q,owner,{...msg,students:[first]})
  expect(visible(q,{role:'student',name:second}).threads).toBeUndefined()
  expect(()=>apply(q,{role:'student',name:second},{op:'read',id:q.id,student:first})).toThrow()
  const next=makeAccount(1)
  const fresh=visible(q,{role:'student',name:next.id})
  expect(fresh.attempts).toHaveLength(0)
  expect(fresh.threads).toBeUndefined()
})
test('siswa baru tidak punya tunggakan lama dan dapat ikut jika dibuka kembali',()=>{
  const q=make(),student=makeAccount(1)
  student.created_at=new Date(time+60000).toISOString()
  const who:Role={role:'student',name:student.id,joined:student.created_at}
  apply(q,teacher,{op:'close',id:q.id},time+30000)
  expect(listed(q,who)).toBe(true)
  expect(visible(q,who,time+65000).beforeJoin).toBe(true)
  expect(directory([student]).members(visible(q,teacher,time+65000))).toHaveLength(0)
  apply(q,teacher,{op:'open',id:q.id},time+90000)
  expect(listed(q,who)).toBe(true)
  expect(directory([student]).members(visible(q,teacher,time+90001))).toHaveLength(1)
  expect(visible(q,{...who,joined:new Date(time+3600001).toISOString()},time+3600002).beforeJoin).toBe(true)
})
