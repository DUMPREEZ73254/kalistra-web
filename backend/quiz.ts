// Domain kuis murni. Server menjalankan semua aturan untuk kelas daring.
// Mode demo lokal menggunakan aturan yang sama di peramban.
export const roster = ['Estesti', 'Dumpreez', 'Masp', 'Fizh', 'dinda'] as const
export type Student = typeof roster[number]
export type Level = 'Mudah' | 'Sedang' | 'Sulit'
export type Status = 'draft' | 'active' | 'closed'
export type Settings = { title: string; packs: number[]; size: number; limit: number; note: string }
export type Pair = [number, number]
export type Inputs = (number | null)[]
export type Role = { role: 'teacher' } | { role: 'student'; name: Student }
export type Mark = {
  id: string; student: Student; number: number; started: string
  submitted: string | null; score: number | null; correct: number | null
}
export type Attempt = Mark & { pairs: Pair[]; answers: Inputs; version: number }
export type Quiz = Settings & { id: string; status: Status; created: string; attempts: Attempt[] }
export type Summary = Omit<Quiz, 'attempts'> & { attempts: Mark[] }
export type Review = Mark & { rows: { a: number; b: number; answer: number; key: number }[] }
export type Command =
  | { op: 'create'; settings: Settings; publish: boolean; requestId: string }
  | { op: 'edit'; id: string; settings: Settings; publish: boolean }
  | { op: 'close' | 'open' | 'begin'; id: string; expected?: number }
  | { op: 'save' | 'submit'; id: string; attempt: string; version: number; answers: Inputs }
export type Result = { quiz: Summary; attempt?: Attempt }
export class Problem extends Error {
  status: number
  constructor(message: string, status = 400) { super(message); this.status = status }
}
export function need(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new Problem(message, status)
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
export function newQuiz(cmd:Extract<Command,{op:'create'}>,who:Role):Quiz {
  need(who.role==='teacher','Hanya guru yang dapat membuat kuis.',403)
  need(typeof cmd.publish==='boolean' && uuid(cmd.requestId),'Permintaan tidak valid.')
  return {...validate(cmd.settings), id:cmd.requestId, status:cmd.publish?'active':'draft',
    created:new Date().toISOString(), attempts:[]}
}
export function visible(q:Quiz,who:Role):Summary {
  need(who.role==='teacher'||q.status!=='draft','Kuis tidak ditemukan.',404)
  const {attempts,...info}=q
  return {...info,attempts:attempts
    .filter(a=>who.role==='teacher'||a.student===who.name)
    .map(({id,student,number,started,submitted,score,correct})=>
      ({id,student,number,started,submitted,score,correct}))}
}
export function review(q:Quiz,who:Role,id:string):Review {
  need(who.role==='teacher','Hanya guru yang dapat membuka pembahasan.',403)
  const a=q.attempts.find(t=>t.id===id)
  need(a?.submitted,'Pembahasan tersedia setelah siswa mengumpulkan kuis.',404)
  const mark=visible(q,who).attempts.find(t=>t.id===id)!
  return {...mark,rows:a.pairs.map(([x,y],i)=>({a:x,b:y,answer:a.answers[i]!,key:x*y}))}
}
export function apply(q: Quiz, who:Role, cmd:Exclude<Command,{op:'create'}>):Result {
  need(cmd.id===q.id,'Kuis tidak ditemukan.',404)
  if (who.role==='teacher'){
    switch(cmd.op){
      case 'edit':
        need(q.status==='draft' && typeof cmd.publish==='boolean','Hanya draf yang dapat diubah.',409)
        Object.assign(q,validate(cmd.settings))
        if(cmd.publish) q.status='active'
        break
      case 'open':
        need(q.status==='closed','Kuis belum ditutup.',409)
        q.status='active'; break
      case 'close':
        need(q.status==='active','Kuis tidak aktif.',409)
        q.status='closed'; break
      default: throw new Problem('Guru tidak bisa mengerjakan kuis siswa.',403)
    }
    return {quiz:visible(q,who)}
  }
  need(q.status==='active','Kuis sudah ditutup atau belum diterbitkan.',409)
  const mine=q.attempts.filter(a=>a.student===who.name)
  const active=mine.find(a=>!a.submitted)
  if(cmd.op==='begin'){
    if(active) return {quiz:visible(q,who),attempt:active}
    need(mine.length < q.limit,'Kesempatan mengerjakan sudah habis.',409)
    need(cmd.expected===mine.length,'Daftar kuis berubah. Muat ulang terlebih dahulu.',409)
    const pairs=generate(q)
    if(mine[0] && JSON.stringify(mine[0].pairs)===JSON.stringify(pairs)) pairs.reverse()
    const attempt:Attempt={id:crypto.randomUUID(),student:who.name,number:mine.length+1,
      started:new Date().toISOString(),submitted:null,score:null,correct:null,
      pairs,answers:Array(q.size).fill(null),version:0}
    q.attempts.push(attempt)
    return {quiz:visible(q,who),attempt}
  }
  need(cmd.op==='save'||cmd.op==='submit','Akses khusus guru.',403)
  const a=mine.find(a=>a.id===cmd.attempt)
  need(a,'Pengerjaan tidak ditemukan.',404)
  if(a.submitted && cmd.op==='submit')return {quiz:visible(q,who)}
  need(!a.submitted && a.version===cmd.version,'Jawaban berubah di perangkat lain. Buka kembali kuis.',409)
  need(Array.isArray(cmd.answers) && cmd.answers.length===q.size && cmd.answers.every(x=>
    (x===null && cmd.op==='save') || (typeof x==='number' && Number.isInteger(x) && x>=0 && x<=999)),
    'Lengkapi jawaban dengan angka sebelum mengumpulkan.')
  a.answers=[...cmd.answers]
  a.version++
  if(cmd.op==='submit'){
    a.correct=a.pairs.filter(([x,y],i)=>a.answers[i]===x*y).length
    a.score=Math.round(a.correct*100/q.size)
    a.submitted=new Date().toISOString()
    return {quiz:visible(q,who)}
  }
  return {quiz:visible(q,who),attempt:a}
}
export function best(list:Mark[]):number|null {
  const scores=list.filter(a=>a.submitted).map(a=>a.score!)
  return scores.length?Math.max(...scores):null
}
