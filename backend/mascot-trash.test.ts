import { test, expect } from 'bun:test'
import { checkPurge, apply, newQuiz, type Role, type PurgeRequest } from './quiz'
import { validMascot, mascotFor } from './mascot'
import { directory } from '../src/lib/directory'

const teacher:Role={role:'teacher'}
const student:Role={role:'student',name:'Masp'}
const make=()=>newQuiz({op:'create',requestId:crypto.randomUUID(),publish:true,
  settings:{title:'Kuis latihan',packs:[4],size:10,limit:2,note:''}},teacher)

test('profil dan tampilan guru mengikuti pilihan murid termasuk kucing dengan indeks nol',()=>{
  expect(mascotFor({initial_mascot:4,mascot:null})).toBe(4)
  expect(mascotFor({initial_mascot:4,mascot:2})).toBe(2)
  expect(mascotFor({initial_mascot:4,mascot:0})).toBe(0)
  const id=crypto.randomUUID()
  const entry={id,attendance_no:1,name:'Siswa',username:'siswa01',created_at:new Date().toISOString(),revision:1,initial_mascot:4}
  expect(directory([entry]).animal(id)).toBe(4)
  expect(directory([{...entry,mascot:2}]).animal(id)).toBe(2)
  expect(directory([],true,[4,1,0,3,2]).animal('Masp')).toBe(0)
  expect(directory([]).animal(id)).toBeUndefined()
})

test('hanya lima maskot tersedia',()=>{
  for(const n of [0,1,2,3,4])expect(validMascot(n)).toBe(true)
  for(const n of [5,-1,1.2,true,NaN,'1',undefined,null,{}])expect(validMascot(n)).toBe(false)
})

test('penghapusan permanen perlu guru, konfirmasi eksplisit dan stempel waktu Sampah yang sama',()=>{
  const q=make(), id=q.id, now=Date.now()
  const req:PurgeRequest={id,trashedAt:new Date(now).toISOString(),confirm:true}
  expect(()=>checkPurge(q,teacher,req)).toThrow()
  apply(q,teacher,{op:'trash',id},now)
  expect(()=>checkPurge(q,student,req)).toThrow()
  expect(()=>checkPurge(q,teacher,{...req,id:crypto.randomUUID()})).toThrow()
  expect(()=>checkPurge(q,teacher,{...req,confirm:false} as unknown as PurgeRequest)).toThrow()
  expect(()=>checkPurge(q,teacher,req)).not.toThrow()
  apply(q,teacher,{op:'restore',id},now+1)
  expect(()=>checkPurge(q,teacher,req)).toThrow()
  apply(q,teacher,{op:'trash',id},now+2)
  expect(()=>checkPurge(q,teacher,req)).toThrow()
  expect(()=>checkPurge(q,teacher,{...req,trashedAt:q.trashedAt!})).not.toThrow()
})
