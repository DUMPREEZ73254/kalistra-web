import { expect, test } from 'bun:test'
import { apply, assigned, atTime, canStart, deadlineFor, listed, newQuiz, review, visible, type Quiz, type Role } from './quiz'
import { directory, type Account } from '../src/lib/directory'
import { overview, studentAlerts } from '../src/lib/monitor'
import { schedule, period } from '../src/lib/schedule'

const due=Date.parse('2026-12-28T23:59:00+07:00')
const time=(offset:number)=>new Date(due+offset).toISOString()
const teacher:Role={role:'teacher'}
const pupil={role:'student' as const,name:crypto.randomUUID(),joined:time(-1000)}
const fresh={role:'student' as const,name:crypto.randomUUID(),joined:time(1000)}
const make=(publish=true)=>newQuiz({op:'create',requestId:crypto.randomUUID(),publish,
  settings:{title:'Tugas 1',packs:[1,2,5],size:10,limit:2,note:'Catatan',dueAt:time(0)}},teacher,due-10000)
const windowFor=(q:Quiz)=>({op:'makeup' as const,id:q.id,previous:time(0),until:time(200000)})
const begin=(q:Quiz,who:Role,now:number,expected=0)=>apply(q,who,{op:'begin',id:q.id,expected},now).attempt!
const submit=(q:Quiz,a:Quiz['attempts'][number],n=10)=>({
  op:'submit' as const,id:q.id,attempt:a.id,version:a.version,answers:a.pairs.map(([x,y],i)=>i<n?x*y:0)
})
const roster=directory([pupil,fresh].map((person,i):Account=>({
  name:'Siswa',username:'siswa0'+i,attendance_no:i+1,id:person.name,created_at:person.joined,revision:1
})))

test('kuis lama tetap terlihat tanpa tunggakan, pesan pribadi, kunci atau akses pengerjaan',()=>{
  const q=make()
  const a=begin(q,pupil,due-500)
  apply(q,pupil,submit(q,a),due-1)
  apply(q,pupil,{op:'reply',id:q.id,text:'Halo',requestId:crypto.randomUUID()},due+10)
  const old=visible(q,fresh,due+5000)
  expect(listed(q,fresh)).toBe(true)
  expect(old.beforeJoin).toBe(true)
  expect(old.attempts).toHaveLength(0)
  expect(old.threads).toBeUndefined()
  expect(old.notice).toBeUndefined()
  expect(old.note).toBe('')
  expect(canStart(old)).toBe(false)
  expect(overview(visible(q,teacher,due+5000),roster).rows.map(r=>r.name)).toEqual([pupil.name])
  expect(studentAlerts([old],fresh.name).count).toBe(0)
  expect(()=>begin(q,fresh,due+5000)).toThrow()
  expect(()=>apply(q,fresh,{op:'reply',id:q.id,text:'Halo',requestId:crypto.randomUUID()},due+2000)).toThrow()
  expect(listed(make(false),fresh)).toBe(false)
  apply(q,teacher,{op:'trash',id:q.id},due+6000)
  expect(listed(q,fresh)).toBe(false)
  expect(()=>visible(q,fresh)).toThrow()
})

test('susulan hanya dibuka guru setelah tenggat dengan waktu yang valid dan tidak otomatis',()=>{
  const q=make(),cmd=windowFor(q)
  expect(()=>apply(q,pupil,cmd,due+2000)).toThrow()
  expect(()=>apply(q,teacher,cmd,due-1)).toThrow()
  expect(()=>apply(q,teacher,{...cmd,previous:time(-10)},due+1)).toThrow()
  for(const until of [time(0),time(10),'besok','']){
    expect(()=>apply(q,teacher,{...cmd,until},due+10)).toThrow()
  }
  expect(()=>begin(q,pupil,due)).toThrow()
  const draft=make(false)
  expect(()=>apply(draft,teacher,windowFor(draft),due+1)).toThrow()
  const result=apply(q,teacher,cmd,due+2000)
  expect(q.dueAt).toBe(time(0))
  expect(result.quiz.makeupOpen).toBe(true)
  expect(deadlineFor(result.quiz)).toBe(cmd.until)
  expect(()=>apply(q,teacher,cmd,due+2001)).toThrow()
  expect(assigned(q,fresh.name,fresh.joined)).toBe(true)
  expect(studentAlerts([visible(q,fresh,due+3000)],fresh.name).count).toBe(1)
  expect(overview(result.quiz,roster).missing).toHaveLength(2)
  expect(visible(q,fresh,due+200000).status).toBe('closed')
  expect(()=>begin(q,fresh,due+200000)).toThrow()
})

test('nilai susulan dibatasi 80, nilai asli tetap tersedia, hanya satu kiriman',()=>{
  for(const score of [0,70,80,90,100]){
    const q=make()
    apply(q,teacher,windowFor(q),due+2000)
    const attempt=begin(q,fresh,due+3000)
    const cmd=submit(q,attempt,score/10)
    const result=apply(q,fresh,cmd,due+5000)
    expect(result.quiz.attempts[0]).toMatchObject({late:true,score:Math.min(score,80),rawScore:score})
    expect(canStart(result.quiz)).toBe(false)
    expect(result.quiz.makeupOpen).toBe(false)
    expect(studentAlerts([result.quiz],fresh.name).count).toBe(0)
    expect(()=>begin(q,fresh,due+6000,1)).toThrow()
    apply(q,fresh,cmd,due+7000)
    expect(q.attempts).toHaveLength(1)
    expect(review(q,teacher,attempt.id).score).toBe(Math.min(score,80))
    expect(review(q,fresh,attempt.id)).toMatchObject({late:true,score:Math.min(score,80),rawScore:score})
    expect(()=>review(q,pupil,attempt.id)).toThrow()
    expect(overview(visible(q,teacher,due+6000),roster).missing.map(r=>r.name)).toEqual([pupil.name])
  }
})

test('tepat waktu tetap 100, percobaan kedua yang belum selesai juga tidak boleh dikirim saat susulan',()=>{
  const q=make(),a=begin(q,pupil,due-900)
  apply(q,pupil,submit(q,a),due-500)
  const second=begin(q,pupil,due-10,1)
  apply(q,teacher,windowFor(q),due+2000)
  const own=visible(q,pupil,due+2200)
  expect(own.attempts[0]).toMatchObject({late:false,score:100,rawScore:100})
  expect(own.status).toBe('closed')
  expect(own.notice).toBeUndefined()
  expect(canStart(own)).toBe(false)
  expect(()=>apply(q,pupil,submit(q,second),due+2300)).toThrow()
  expect(()=>begin(q,pupil,due+2400,1)).toThrow()
  expect(visible(q,fresh,due+2400).attempts).toHaveLength(0)
})

test('lanjutkan jawaban tersimpan, ubah jadwal, tutup manual, buka lagi dan tolak tepat pada batas waktu',()=>{
  const q=make(),first=begin(q,pupil,due-500)
  const answers=first.pairs.map(([x,y],i)=>i===0?x*y:null)
  const save={op:'save' as const,id:q.id,attempt:first.id,answers,version:0}
  apply(q,pupil,save,due-400)
  expect(()=>apply(q,pupil,submit(q,first),due)).toThrow()
  apply(q,teacher,windowFor(q),due+500)
  const resumed=begin(q,pupil,due+1000)
  expect(resumed.id).toBe(first.id)
  expect(resumed.answers).toEqual(answers)
  apply(q,pupil,{...save,version:1},due+1200)
  const change={...windowFor(q),previousWindow:time(500),until:time(250000)}
  apply(q,teacher,change,due+1800)
  const close={op:'stopMakeup' as const,id:q.id,previousWindow:time(1800)}
  expect(()=>apply(q,pupil,close,due+1900)).toThrow()
  expect(()=>apply(q,teacher,{...close,previousWindow:time(500)},due+2000)).toThrow()
  apply(q,teacher,close,due+2200)
  expect(()=>apply(q,pupil,submit(q,resumed),due+2300)).toThrow()
  apply(q,teacher,{...change,previousWindow:time(1800)},due+2500)
  const before=visible(q,pupil,due+249999)
  expect(canStart(before)).toBe(true)
  expect(canStart(atTime(before,due+250000))).toBe(false)
  expect(()=>apply(q,pupil,{...save,version:2},due+250000)).toThrow()
  expect(()=>apply(q,pupil,submit(q,resumed),due+250000)).toThrow()
  expect(resumed.submitted).toBeNull()
})

test('semua kuis terbit ada di jadwal, termasuk sebelum bergabung, dan hari berganti menurut WIB',()=>{
  const now=due+2000,q=make(),archive=visible(q,fresh,now),missed=visible(q,pupil,now)
  const today=visible({...make(),dueAt:time(59000)},pupil,now)
  const tomorrow=visible({...make(),dueAt:time(120000)},pupil,now)
  const items=schedule([archive,missed,today,tomorrow,visible(make(false),teacher,now)],now)
  expect(items.all).toEqual([today,tomorrow,missed,archive])
  expect(period(today,now)).toBe('Hari ini')
  expect(period(tomorrow,now)).toBe('Mendatang')
  expect(period(tomorrow,due+60000)).toBe('Hari ini')
  expect(period(archive,now)).toBe('Arsip')
  expect(items.tabs.find(t=>t.text==='Terlewat')!.items).toEqual([missed])
})
