import { mascotFor, validMascot } from './mascot'
import { randomInt } from 'node:crypto'
import { supabase as db } from './supabase'
import { need, Problem, uuid } from './quiz'
import { digest, loginName, makePassword, newKey, passwordHash, profile, sessionEnded, signSession, verifySession } from './credentials'

const accounts='lms_students', sessions='lms_student_sessions'
// The public projection is the only account data ever returned to a teacher.
const fields='id,name,username,attendance_no,created_at,revision,initial_mascot,mascot'
type Account = { id:string; name:string; username:string; attendance_no:number; created_at:string; revision:number; initial_mascot:number; mascot:number|null }
export function check(error:{code?:string; message:string}|null) {
  if (!error) return
  console.error('LMS database',error.code)
  throw new Problem('Penyimpanan belum tersedia. Coba lagi sebentar.',503)
}

export async function students(owner:string){
  const {data,error}=await db.from(accounts).select(fields).eq('teacher_id',owner)
    .is('removed_at',null).order('attendance_no')
  check(error)
  return (data??[]) as Account[]
}
const duplicate='Nomor absen sudah dipakai di kelas ini. Pilih nomor lain.'
async function available(owner:string,number:number,except?:string){
  const {data,error}=await db.from(accounts).select('id').eq('teacher_id',owner)
    .eq('attendance_no',number).is('removed_at',null).maybeSingle()
  check(error)
  need(!data||data.id===except,duplicate,409)
}

export async function manage(owner:string,input:unknown){
  need(input && typeof input==='object','Permintaan tidak valid.')
  const b=input as Record<string,unknown>
  if(b.op==='create'){
    const info=profile(b.name,b.attendance_no)
    await available(owner,info.attendance_no)
    const base=loginName(info.name,info.attendance_no)
    const password=makePassword()
    const record={teacher_id:owner,...info,password_hash:await passwordHash(password),signing_key:newKey()}
    // A uniqueness constraint covers races and identical names in different classes.
    for(let i=0;i<5;i++){
      const username=i===0?base:base+randomInt(1000,10000)
      const {data,error}=await db.from(accounts).insert({...record,username}).select(fields).single()
      if(error?.code==='23505'){
        await available(owner,info.attendance_no)
        continue
      }
      check(error)
      return {student:data,password}
    }
    throw new Problem('Username belum tersedia. Coba lagi.',409)
  }
  need(b.op==='edit'||b.op==='reset'||b.op==='remove','Pilihan tidak valid.')
  need(typeof b.id==='string' && uuid(b.id) && typeof b.revision==='number' &&
    Number.isSafeInteger(b.revision) && b.revision>0,'Periksa data siswa.')
  const patch:Record<string,unknown>={revision:b.revision+1}
  let password:string|undefined
  if(b.op==='edit'){
    const info=profile(b.name,b.attendance_no)
    await available(owner,info.attendance_no,b.id)
    Object.assign(patch,info)
  }else if(b.op==='reset'){
    password=makePassword()
    Object.assign(patch,{password_hash:await passwordHash(password),signing_key:newKey()})
  }else{
    Object.assign(patch,{removed_at:new Date().toISOString(),password_hash:null,signing_key:null})
  }
  // Rotation and password replacement are atomic. Even a token from a
  // concurrent login using the old key cannot pass the next verification.
  const {data,error}=await db.from(accounts).update(patch).eq('teacher_id',owner)
    .eq('id',b.id).eq('revision',b.revision).is('removed_at',null).select(fields).maybeSingle()
  if(error?.code==='23505')throw new Problem(duplicate,409)
  check(error)
  need(data,'Data siswa sudah berubah. Perbarui daftar lalu coba lagi.',409)
  return b.op==='remove'?{removed:b.id}:{student:data,password}
}

const failures=new Map<string,{until:number;count:number}>()
function throttle(key:string,max:number){
  const now=Date.now()
  if(failures.size>4000){
    for(const [k,v] of failures)if(v.until<=now)failures.delete(k)
    need(failures.size<=4000,'Tunggu sebentar sebelum masuk lagi.',429)
  }
  const prior=failures.get(key)
  const entry=prior && prior.until>now?prior:{until:now+60000,count:0}
  need(entry.count<max,'Terlalu banyak percobaan. Tunggu satu menit.',429)
  entry.count++
  failures.set(key,entry)
  return ()=>{if(--entry.count===0 && failures.get(key)===entry)failures.delete(key)}
}
const fallbackHash=passwordHash(newKey())
export async function join(req:Request,body:unknown){
  const b=body as {username?:unknown; password?:unknown}
  const ip=req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  const successIP=throttle('ip:'+ip,30)
  const msg='Cek lagi username dan kata sandi dari gurumu.'
  need(b && typeof b.username==='string' && typeof b.password==='string' && b.password.length<=128,msg,401)
  const username=b.username.trim().toLowerCase()
  need(/^[a-z][a-z0-9]{2,31}$/.test(username),msg,401)
  const successUser=throttle('user:'+username,8)
  const {data,error}=await db.from(accounts).select('id,password_hash,signing_key')
    .eq('username',username).is('removed_at',null).maybeSingle()
  check(error)
  const valid=await Bun.password.verify(b.password,data?.password_hash??await fallbackHash)
  need(data && valid,msg,401)
  successIP();successUser()
  const token=await signSession(data.id,data.signing_key)
  const created=await db.from(sessions).insert({student_id:data.id,token_hash:digest(token)})
  check(created.error)
  await db.from(sessions).delete().lt('expires_at',new Date().toISOString())
  return {token}
}
type Identity=Omit<Account,'attendance_no'|'username'> & {teacher_id:string; signing_key:string; removed_at:string|null}
export async function identifyStudent(token:string){
  need(token.length<1024 && token.split('.').length===3,sessionEnded,401)
  // Lookup by digest first. No identity or class is taken from unverified claims.
  const {data,error}=await db.from(sessions)
    .select('student:lms_students!inner(id,teacher_id,name,signing_key,created_at,removed_at,revision,initial_mascot,mascot)')
    .eq('token_hash',digest(token)).gt('expires_at',new Date().toISOString())
    .maybeSingle<{student:Identity}>()
  check(error)
  const user=data?.student
  need(user && user.signing_key && !user.removed_at,sessionEnded,401)
  await verifySession(token,user.id,user.signing_key)
  return {role:'student' as const,name:user.id,display:user.name,owner:user.teacher_id,joined:user.created_at,
    revision:user.revision,mascot:mascotFor(user),hasChoice:user.mascot!==null}
}

export async function saveMascot(who:Awaited<ReturnType<typeof identifyStudent>>, input:unknown){
  const b=input as {mascot?:unknown; importLocal?:boolean}
  need(b && validMascot(b.mascot),'Pilih salah satu dari lima maskot.')
  // Only the current student's session supplies the identity. Do not let a
  // browser importing an old local preference replace a newer device's choice.
  let write=db.from(accounts).update({mascot:b.mascot})
    .eq('id',who.name).eq('teacher_id',who.owner).eq('revision',who.revision).is('removed_at',null)
  if(b.importLocal===true)write=write.is('mascot',null)
  const {data,error}=await write.select('mascot').maybeSingle()
  check(error)
  need(data,'Profil berubah. Muat ulang profilmu, ya.',409)
  return {mascot:data.mascot as number}
}
export async function logoutStudent(token:string){
  check((await db.from(sessions).delete().eq('token_hash',digest(token))).error)
}
