// Domain kuis murni. Server menjalankan semua aturan untuk kelas daring.
// Mode demo lokal menggunakan aturan yang sama di peramban.
import { messageLimit, type Mail, type MailCommand, type Message } from './mail'
// Names are keys only in the offline demo. Online keys are server-issued UUIDs.
export const roster:readonly string[] = ['Estesti', 'Dumpreez', 'Masp', 'Fizh', 'dinda'] as const
export type Student = string
export type Level = 'Mudah' | 'Sedang' | 'Sulit'
export type Status = 'draft' | 'active' | 'closed'
export type Settings = { title: string; packs: number[]; size: number; limit: number; note: string; dueAt?: string }
export type Pair = [number, number]
export type Inputs = (number | null)[]
export type Role = { role: 'teacher'; students?:readonly Student[] } | { role: 'student'; name: Student; joined?:string }
export type Mark = {
  id: string; student: Student; number: number; started: string
  submitted: string | null; score: number | null; correct: number | null
  edition?: number; size?: number; answered?:number
  late?: boolean; rawScore?: number
}
export type Attempt = Mark & { pairs: Pair[]; answers: Inputs; version: number; snapshot?: Settings }
export type Quiz = Settings & Mail & {
  id: string; status: Status; created: string; attempts: Attempt[]
  makeup?: { openedAt:string; until:string; stoppedAt?:string }
  closedAt?: string; edition?: number; correctedAt?: string; trashedAt?: string
}
export type Summary = Omit<Quiz, 'attempts'> & { attempts: Mark[]; expired?: boolean; manualClosed?:boolean; makeupOpen?:boolean; beforeJoin?:boolean }
export type Review = Mark & { title: string; rows: { a: number; b: number; answer: number; key: number }[] }
export type Command =
  | MailCommand
  | { op: 'create'; settings: Settings; publish: boolean; requestId: string }
  | { op: 'edit'; id: string; settings: Settings; publish: boolean }
  | { op: 'revise'; id: string; settings: Settings; edition: number }
  | { op: 'makeup'; id:string; previous:string; until:string; previousWindow?:string }
  | { op: 'stopMakeup'; id:string; previousWindow:string }
  | { op: 'extend'; id: string; dueAt: string; previous: string }
  | { op: 'close' | 'open' | 'trash' | 'restore'; id: string }
  | { op: 'begin'; id: string; expected: number; edition?:number }
  | { op: 'save' | 'submit'; id: string; attempt: string; version: number; answers: Inputs }
export type PurgeRequest={id:string; trashedAt:string; confirm:true}

export function checkPurge(q:Quiz,who:Role,request:PurgeRequest){
  need(who.role==='teacher','Hanya guru yang dapat menghapus kuis.',403)
  need(request?.confirm===true && request.id===q.id,'Konfirmasi penghapusan kuis terlebih dahulu.')
  need(q.trashedAt && q.trashedAt===request.trashedAt,
    'Kuis tidak lagi berada di Sampah atau sudah berubah. Perbarui daftar.',409)
}
export type Result = { quiz: Summary; attempt?: Attempt }
export class Problem extends Error {
  status: number
  constructor(message: string, status = 400) { super(message); this.status = status }
}
export function need(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new Problem(message, status)
}

// WIB is UTC+07 all year. Store UTC instants even when the teacher is abroad.
const WIB=7*3600000
export const dayWIB=(time:number)=>new Date(time+WIB).toISOString().slice(0,10)
export const minuteWIB=(time:number)=>new Date(time+WIB).toISOString().slice(11,16)
export const fromWIB=(day:string,minute:string)=>Date.parse(day+'T'+minute+':00+07:00')
export function defaultDue(now=Date.now()){
  const end=fromWIB(dayWIB(now),'23:59')
  return new Date(end<=now?end+86400000:end).toISOString()
}
type Schedule=Pick<Quiz,'created'|'dueAt'|'status'>
// Legacy quizzes had only a creation time. Never write or erase old rows on a read.
export function dueOf(q:Schedule){
  if(q.dueAt)return q.dueAt
  if(q.status==='draft')return undefined
  return new Date(fromWIB(dayWIB(Date.parse(q.created)),'23:59')).toISOString()
}
export const lateCap=80
// The original deadline never moves when a teacher opens a makeup window.
// Database state and student/teacher views use the same half-open time interval.
export function makeupActive(q:Quiz|Summary,now:number){
  const window=q.makeup
  return !!window && q.status!=='draft' && !window.stoppedAt &&
    now>=Date.parse(dueOf(q)!) && now>=Date.parse(window.openedAt) && now<Date.parse(window.until)
}
export const deadlineFor=(q:Summary)=>q.makeupOpen?q.makeup!.until:q.dueAt
export function atTime(q:Summary,now=Date.now()):Summary{
  const dueAt=dueOf(q)
  const expired=q.status!=='draft' && !!dueAt && now>=Date.parse(dueAt)
  const manualClosed=q.manualClosed??(q.status==='closed')
  const makeupOpen=makeupActive(q,now)
  const status:Status=q.status==='draft'?'draft':makeupOpen?'active':(expired||manualClosed?'closed':'active')
  return {...q,dueAt,expired,manualClosed,makeupOpen,status}
}
// Only call this on an individual student's projection, never the whole class.
export function canStart(q:Summary){
  const sent=q.attempts.filter(a=>a.submitted)
  return !q.beforeJoin && q.status==='active' && !sent.some(a=>a.late) &&
    sent.length<(q.makeupOpen?1:q.limit)
}
function checkedDue(value:unknown,now:number,requireFuture=true){
  need(typeof value==='string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString()===value,'Isi tanggal dan jam tenggat yang benar.')
  need(!requireFuture||Date.parse(value)>now,'Tenggat sudah lewat. Pilih waktu yang akan datang.')
  return value
}
function guardDeadline(q:Quiz,now:number){
  const dueAt=dueOf(q)
  need(!dueAt||Date.parse(dueAt)>now,'Waktu kuis sudah habis. Kuis ini sudah ditutup.',409)
}
export function packLevel(pack: number): Level {
  return [1,2,5,10].includes(pack) ? 'Mudah' : [3,4,6].includes(pack) ? 'Sedang' : 'Sulit'
}
export const maxSize = (packs: number[]) => Math.min(25, packs.length * 10)
export function composition(packs: number[], size: number) {
  const sorted = [...packs].sort((a,b) => a-b)
  const counts: Record<Level,number> = { Mudah:0, Sedang:0, Sulit:0 }
  const parts = sorted.map((pack, i) => {
    const n = Math.floor(size/sorted.length) + Number(i < size % sorted.length)
    counts[packLevel(pack)] += n
    return {pack,n}
  })
  // Campuran mudah + sulit yang masih didominasi mudah naik satu tingkat.
  const level: Level = counts.Sulit > 0
    ? (counts.Mudah * 2 >= size ? 'Sedang' : 'Sulit')
    : (counts.Sedang > counts.Mudah ? 'Sedang' : 'Mudah')
  const levels: Level[] = ['Mudah','Sedang','Sulit']
  const exact = levels.map(k => size ? counts[k] * 100 / size : 0)
  const pct = exact.map(Math.floor)
  const order = [0,1,2].sort((a,b)=>(exact[b]!%1)-(exact[a]!%1))
  let remaining = 100 - pct.reduce((a,b) => a+b,0)
  for (const i of order) if (parts.length && remaining-- > 0) pct[i] = pct[i]! + 1
  return {parts, level, counts, bars: levels.map((key,i)=>({key, count:counts[key], percent:pct[i]!}))}
}
export const uuid = (v: unknown): v is string => typeof v === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v)
function validate(input: Settings): Settings {
  need(input && typeof input.title === 'string' && input.title.trim() && input.title.trim().length <= 80,
    'Isi nama kuis dengan 1–80 karakter.')
  const { packs, size, limit, note } = input
  need(Array.isArray(packs) && packs.length && packs.length<=10 &&
    packs.every(n=>Number.isInteger(n) && n>=1 && n<=10) && new Set(packs).size===packs.length,
    'Pilih paket ×1 sampai ×10 tanpa duplikat.')
  need(Number.isInteger(size) && size >= 10 && size <= maxSize(packs), 'Jumlah soal tidak sesuai paket.')
  need(limit === 1 || limit === 2, 'Pilih satu atau dua kesempatan.')
  need(typeof note === 'string' && note.length<=350, 'Maksimal 350 karakter untuk catatan.')
  return {title:input.title.trim(),packs:[...packs].sort((a,b)=>a-b),size,limit,note:note.trim()}
}
function shuffle<T>(list:T[]): T[] {
  for(let i=list.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]]=[list[j]!,list[i]!]
  }
  return list
}
export function generate(settings: Settings): Pair[] {
  const pairs:Pair[] = []
  for (const {pack,n} of shuffle(composition(settings.packs,settings.size).parts)) {
    const pool=shuffle(Array.from({length:10},(_,i)=>i+1))
    // Utamakan pasangan yang belum pernah muncul dalam urutan terbalik.
    const swapped=(x:number)=>Number(pairs.some(([a,b])=>a===pack && b===x))
    pool.sort((a,b)=>swapped(a)-swapped(b))
    for (const factor of pool.slice(0,n)) pairs.push([factor,pack])
  }
  return shuffle(pairs)
}
export function newQuiz(cmd:Extract<Command,{op:'create'}>,who:Role,now=Date.now()):Quiz {
  need(who.role==='teacher','Hanya guru yang dapat membuat kuis.',403)
  need(typeof cmd.publish==='boolean' && uuid(cmd.requestId),'Permintaan tidak valid.')
  return {...validate(cmd.settings), id:cmd.requestId, status:cmd.publish?'active':'draft',
    dueAt:checkedDue(cmd.settings.dueAt??defaultDue(now),now,cmd.publish),
    ...(cmd.publish?{notice:{kind:'new' as const,at:new Date(now).toISOString()}}:{}),
    created:new Date(now).toISOString(), attempts:[]}
}
// New pupils join open quizzes, without overdue work from before enrolment.
export function assigned(q:Quiz|Summary,id:string,joined?:string){
  if(!joined || q.status==='draft' || q.attempts.some(a=>a.student===id) || q.threads?.[id])return true
  const manual=q.status==='closed' && (!('manualClosed' in q) || q.manualClosed!==false)
  const end=q.makeup?(q.makeup.stoppedAt??q.makeup.until):manual?q.closedAt??q.created:dueOf(q)
  return !end || Date.parse(end)>Date.parse(joined)
}
export const listed=(q:Quiz,who:Role)=>who.role==='teacher'||(!q.trashedAt&&q.status!=='draft')

export function visible(q:Quiz,who:Role,now=Date.now()):Summary {
  need(listed(q,who),'Kuis tidak ditemukan.',404)
  const {attempts,threads,...info}=q
  // Visibility of a class assignment is separate from participation. Older
  // quizzes are listed read-only and cannot create reminders or missing grades.
  if(who.role==='student'){
    if(!assigned(q,who.name,who.joined)){
      return atTime({...info,note:'',notice:undefined,beforeJoin:true,attempts:[]},now)
    }
    if(info.makeup && attempts.some(a=>a.student===who.name && a.submitted)){
      delete info.makeup
      if(info.notice?.kind==='makeup')delete info.notice
    }
  }
  // Never include the rest of the class in a student's response, including command results.
  const inbox=who.role==='teacher'?threads:threads?.[who.name]?{[who.name]:threads[who.name]}:undefined
  return atTime({...info,threads:inbox,attempts:attempts
    .filter(a=>who.role==='teacher'||a.student===who.name)
    .map(({id,student,number,started,submitted,score,correct,late,rawScore,edition,pairs,answers})=>
      ({id,student,number,started,submitted,score,correct,late,rawScore,edition:edition??1,size:pairs.length,
        answered:answers.filter(n=>n!==null).length}))},now)
}
export function review(q:Quiz,who:Role,id:string):Review {
  // Use the same class and student visibility rules as the results list.
  // Missing, unfinished and other pupils' attempts share the same response.
  need(!q.trashedAt,'Pulihkan kuis untuk melihat hasil.',409)
  const mark=visible(q,who).attempts.find(t=>t.id===id)
  need(mark?.submitted,'Pembahasan belum tersedia untuk percobaan ini.',404)
  const a=q.attempts.find(t=>t.id===mark.id && t.student===mark.student)!
  return {...mark,title:a.snapshot?.title??q.title,rows:a.pairs.map(([x,y],i)=>({a:x,b:y,answer:a.answers[i]!,key:x*y}))}
}
function mail(q:Quiz,who:Role,cmd:MailCommand,now:number){
  need(q.status!=='draft','Bagikan kuis terlebih dahulu.',409)
  const at=new Date(now).toISOString()
  const recipients=who.role==='teacher'?(who.students??roster):[who.name]
  if(cmd.op==='read'){
    need(recipients.includes(cmd.student),'Kotak pesan tidak tersedia.',403)
    const thread=q.threads?.[cmd.student]
    if(cmd.through){
      const index=thread?.messages.findIndex(m=>m.id===cmd.through)??-1
      need(thread && index>=0,'Daftar pesan berubah. Muat ulang terlebih dahulu.',409)
      // Only acknowledge messages already displayed, even on a concurrent retry.
      for(const m of thread.messages.slice(0,index+1)){
        if(m.from!==who.role) m.readAt??=at
      }
    }
    if(who.role==='student' && cmd.noticeAt && cmd.noticeAt===q.notice?.at){
      q.threads??={}
      const mine=q.threads[who.name]??={messages:[]}
      mine.readNotice=cmd.noticeAt
    }
    return
  }
  let targets:Student[]
  if(cmd.op==='contact'){
    need(who.role==='teacher','Hanya guru yang dapat mengirim pengingat.',403)
    const names=cmd.students
    need(Array.isArray(names) && names.length>0 && names.length<=recipients.length &&
      names.every(n=>recipients.includes(n)) && new Set(names).size===names.length,'Penerima tidak valid.')
    need(['direct','remind','followup'].includes(cmd.purpose),'Pilih jenis pesan.')
    if(cmd.purpose==='direct')need(names.length===1,'Pilih satu penerima.')
    targets=names
  }else{
    need(who.role==='student','Hanya siswa yang dapat memberi kabar.',403)
    targets=[who.name]
  }
  need(uuid(cmd.requestId) && typeof cmd.text==='string' && cmd.text.trim() && cmd.text.length<=messageLimit &&
    !cmd.text.includes('\u0000'),'Tulis pesan berisi 1–'+messageLimit+' karakter.')
  const text=cmd.text.trim()
  const existing=targets.map(n=>q.threads?.[n]?.messages.find(m=>m.id===cmd.requestId))
  if(existing.some(Boolean)){
    need(existing.every(m=>m?.from===who.role&&m.text===text),'Pesan berubah. Coba lagi.',409)
    return
  }
  if(cmd.op==='contact' && cmd.purpose!=='direct'){
    const open=makeupActive(q,now)||(q.status==='active'&&Date.parse(dueOf(q)!)>now)
    need(open===(cmd.purpose==='remind'),'Status kuis berubah. Periksa kembali sebelum mengirim.',409)
    need(!q.attempts.some(a=>a.submitted&&targets.includes(a.student)),
      'Ada siswa yang sudah mengumpulkan. Perbarui daftar sebelum mengirim.',409)
  }
  for(const n of targets){
    const history=q.threads?.[n]?.messages??[]
    const last=history.at(-1)
    need(!last||last.from!==who.role||last.readAt||last.text!==text,
      'Pesan yang sama masih belum dibaca.',409)
    need(history.filter(m=>m.from===who.role&&!m.readAt).length<8,
      'Tunggu sampai pesan sebelumnya dibaca.',409)
  }
  q.threads??={}
  for(const n of targets){
    const thread=q.threads[n]??={messages:[]}
    const message:Message={id:cmd.requestId,from:who.role,at,text}
    // Bound each individual thread. Never remove an unread message.
    if(thread.messages.length>=40){
      const i=thread.messages.findIndex(m=>m.readAt)
      if(i>=0)thread.messages.splice(i,1)
    }
    thread.messages.push(message)
  }
}

export function apply(q: Quiz, who:Role, cmd:Exclude<Command,{op:'create'}>,now=Date.now()):Result {
  need(cmd.id===q.id,'Kuis tidak ditemukan.',404)
  if(who.role==='student')need(assigned(q,who.name,who.joined),'Kuis tidak tersedia.',404)
  if(q.trashedAt)need(who.role==='teacher'&&cmd.op==='restore','Kuis tidak tersedia. Muat ulang daftar kuis.',409)
  if(cmd.op==='read'||cmd.op==='contact'||cmd.op==='reply'){
    mail(q,who,cmd,now)
    return {quiz:visible(q,who,now)}
  }
  if (who.role==='teacher'){
    switch(cmd.op){
      case 'makeup': {
        const due=dueOf(q)
        need(q.status!=='draft' && due && now>=Date.parse(due),'Susulan baru bisa dibuka setelah tenggat kuis.',409)
        need(cmd.previous===due && cmd.previousWindow===q.makeup?.openedAt,'Jadwal berubah. Perbarui daftar kuis.',409)
        const until=checkedDue(cmd.until,now)
        const openedAt=new Date(now).toISOString()
        q.makeup={openedAt,until}
        q.notice={kind:'makeup',at:openedAt}
        break
      }
      case 'stopMakeup': {
        need(q.makeup && makeupActive(q,now) && q.makeup.openedAt===cmd.previousWindow,
          'Jadwal susulan sudah berubah. Perbarui daftar kuis.',409)
        q.makeup.stoppedAt=new Date(now).toISOString()
        break
      }
      case 'extend': {
        need(!makeupActive(q,now),'Tutup susulan sebelum mengubah tenggat kuis.',409)
        const before=dueOf(q)
        need(before&&before===cmd.previous&&q.status!=='draft','Tenggat berubah. Muat ulang daftar kuis.',409)
        const next=checkedDue(cmd.dueAt,now)
        need(Date.parse(next)>Date.parse(before),'Pilih waktu setelah tenggat sebelumnya.')
        q.dueAt=next
        delete q.makeup
        q.status='active'
        delete q.closedAt
        q.notice={kind:'reopened',at:new Date(now).toISOString()}
        break
      }
      case 'trash':
        q.trashedAt=new Date(now).toISOString()
        break
      case 'restore':
        need(q.trashedAt,'Kuis ini tidak ada di Sampah.',409)
        delete q.trashedAt
        break
      case 'revise': {
        need(q.status!=='draft','Gunakan edit draf untuk kuis ini.',409)
        need(cmd.edition===(q.edition??1),'Ada ralat yang lebih baru. Buka kembali kuis sebelum mengedit.',409)
        const revised=validate(cmd.settings)
        const previous=dueOf(q)
        const due=cmd.settings.dueAt??previous
        need(due===previous || !makeupActive(q,now),'Tutup susulan sebelum mengubah tenggat kuis.',409)
        revised.dueAt=checkedDue(due,now,due!==previous)
        need(q.attempts.every(a=>a.number<=revised.limit),
          'Percobaan kedua sudah dimulai. Pertahankan dua kesempatan.',409)
        // Backfill the settings of attempts created before quiz versioning.
        const original=validate(q)
        for(const a of q.attempts){
          a.snapshot??=original
          a.edition??=q.edition??1
        }
        if(due!==previous)delete q.makeup
        Object.assign(q,revised)
        q.edition=cmd.edition+1
        q.correctedAt=new Date(now).toISOString()
        if(due!==previous && q.status==='active')q.notice={kind:'deadline',at:q.correctedAt}
        break
      }
      case 'edit':
        need(q.status==='draft' && typeof cmd.publish==='boolean','Hanya draf yang dapat diubah.',409)
        Object.assign(q,validate(cmd.settings),{
          dueAt:checkedDue(cmd.settings.dueAt??q.dueAt??defaultDue(now),now,cmd.publish)
        })
        if(cmd.publish){
          q.status='active'
          q.notice={kind:'new',at:new Date(now).toISOString()}
        }
        break
      case 'open':
        guardDeadline(q,now)
        need(q.status==='closed','Kuis belum ditutup.',409)
        q.status='active'
        delete q.closedAt
        q.notice={kind:'reopened',at:new Date(now).toISOString()}
        break
      case 'close':
        guardDeadline(q,now)
        need(q.status==='active','Kuis tidak aktif.',409)
        q.status='closed'; q.closedAt=new Date(now).toISOString(); break
      default: throw new Problem('Guru tidak bisa mengerjakan kuis siswa.',403)
    }
    return {quiz:visible(q,who,now)}
  }
  need(cmd.op==='begin'||cmd.op==='save'||cmd.op==='submit','Akses khusus guru.',403)
  const mine=q.attempts.filter(a=>a.student===who.name)
  // A duplicate delivery is harmless, including at the closing boundary.
  if(cmd.op==='submit' && mine.some(a=>a.id===cmd.attempt && a.submitted))return {quiz:visible(q,who,now)}
  const late=makeupActive(q,now)
  if(late){
    need(!mine.some(a=>a.submitted),'Susulan hanya untuk siswa yang belum mengumpulkan.',409)
  }else{
    need(q.status==='active','Kuis sudah ditutup atau belum diterbitkan.',409)
    guardDeadline(q,now)
  }
  need(!mine.some(a=>a.late),'Jawaban susulan sudah dikumpulkan.',409)
  const active=mine.find(a=>!a.submitted)
  if(cmd.op==='begin'){
    if(active) return {quiz:visible(q,who,now),attempt:active}
    need(cmd.edition===undefined || cmd.edition===(q.edition??1),'Guru baru meralat kuis. Muat ulang sebelum memulai.',409)
    need(mine.length < q.limit,'Kesempatan mengerjakan sudah habis.',409)
    need(cmd.expected===mine.length,'Daftar kuis berubah. Muat ulang terlebih dahulu.',409)
    const pairs=generate(q)
    if(mine[0] && JSON.stringify(mine[0].pairs)===JSON.stringify(pairs)) pairs.reverse()
    const attempt:Attempt={id:crypto.randomUUID(),student:who.name,number:mine.length+1,
      started:new Date(now).toISOString(),submitted:null,score:null,correct:null,
      pairs,answers:Array(q.size).fill(null),version:0,snapshot:validate(q),edition:q.edition??1}
    q.attempts.push(attempt)
    return {quiz:visible(q,who,now),attempt}
  }
  const a=mine.find(a=>a.id===cmd.attempt)
  need(a,'Pengerjaan tidak ditemukan.',404)
  need(!a.submitted && a.version===cmd.version,'Jawaban berubah di perangkat lain. Buka kembali kuis.',409)
  need(Array.isArray(cmd.answers) && cmd.answers.length===a.pairs.length && cmd.answers.every(x=>
    (x===null && cmd.op==='save') || (typeof x==='number' && Number.isInteger(x) && x>=0 && x<=999)),
    'Lengkapi jawaban dengan angka sebelum mengumpulkan.')
  a.answers=[...cmd.answers]
  a.version++
  if(cmd.op==='submit'){
    a.correct=a.pairs.filter(([x,y],i)=>a.answers[i]===x*y).length
    a.rawScore=Math.round(a.correct*100/a.pairs.length)
    a.late=late
    a.score=late?Math.min(a.rawScore,lateCap):a.rawScore
    a.submitted=new Date(now).toISOString()
    return {quiz:visible(q,who,now)}
  }
  return {quiz:visible(q,who,now),attempt:a}
}
export function best(list:Mark[]):number|null {
  const scores=list.filter(a=>a.submitted).map(a=>a.score!)
  return scores.length?Math.max(...scores):null
}
