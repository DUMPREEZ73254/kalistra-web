import { Elysia } from 'elysia'
import { cors } from '@elysia/cors'
import { createHash, randomBytes } from 'node:crypto'
import { supabase as db } from './supabase'
import { apply, newQuiz, review, visible, listed, need, Problem, roster, uuid } from './quiz'
import type { Quiz, Command, Role } from './quiz'

const web = 'https://kalistra-web.onrender.com'
const classrooms='lms_classes', quizzes='lms_quizzes', sessions='lms_sessions'
type Principal = Role & { owner: string; code?: string; email?: string }
type DBError = {code?:string; message:string} | null
function check(error:DBError) {
  if (!error) return
  console.error('LMS database',error.code)
  throw new Problem('Penyimpanan belum tersedia. Coba lagi sebentar.',503)
}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex')
const now=()=>new Date().toISOString()

async function classroom(owner:string):Promise<string> {
  const {data,error}=await db.from(classrooms).select('join_code').eq('teacher_id',owner).maybeSingle()
  check(error)
  if(data)return data.join_code
  const created=await db.from(classrooms).insert({teacher_id:owner}).select('join_code').single()
  if(created.error?.code==='23505'){
    const again=await db.from(classrooms).select('join_code').eq('teacher_id',owner).single()
    check(again.error)
    return again.data!.join_code
  }
  check(created.error)
  return created.data!.join_code
}
async function identify(req:Request,withCode=false):Promise<Principal>{
  const auth=req.headers.get('Authorization')||''
  if(/^Student [0-9a-f]{64}$/.test(auth)){
    const {data,error}=await db.from(sessions).select('teacher_id,student')
      .eq('token_hash',hash(auth.slice(8))).gt('expires_at',now()).maybeSingle()
    check(error)
    need(data,'Sesi siswa berakhir. Silakan masuk lagi.',401)
    return {role:'student',name:data.student,owner:data.teacher_id}
  }
  need(auth.startsWith('Bearer ') && auth.length<12000,'Silakan masuk kembali.',401)
  const {data,error}=await db.auth.getUser(auth.slice(7))
  if(error && (error.status||0)>=500)throw new Problem('Layanan akun sedang sibuk.',503)
  need(!error && data.user?.email_confirmed_at && !data.user.is_anonymous,'Masuk dengan akun guru terverifikasi.',401)
  const owner=data.user.id
  return {role:'teacher',owner,email:data.user.email,code:withCode?await classroom(owner):undefined}
}

// Prototype passwords identify a demo seat, never an Auth account.
// A random, classroom-specific code is also required to access the five seats.
const failures=new Map<string,{time:number;count:number}>()
async function join(req:Request,body:unknown) {
  const b=body as {code:string;name:string;password:string}
  const ip=req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  const prior=failures.get(ip)
  const entry=prior && prior.time>Date.now()?prior:{time:Date.now()+60000,count:0}
  need(entry.count<20,'Terlalu banyak percobaan. Tunggu satu menit.',429)
  if(failures.size>4000) failures.clear()
  entry.count++
  failures.set(ip,entry)
  const msg='Periksa kode kelas, nama siswa, dan kata sandi.'
  need(b && typeof b.code==='string' && typeof b.name==='string' && typeof b.password==='string',msg)
  const code=b.code.toUpperCase().replace(/[\s-]/g,'')
  const name=roster.find(n=>n.toLowerCase()===b.name.trim().toLowerCase())
  need(/^[A-F0-9]{12}$/.test(code) && name && b.password===name,msg)
  const {data,error}=await db.from(classrooms).select('teacher_id').eq('join_code',code).maybeSingle()
  check(error)
  need(data,msg)
  const token=randomBytes(32).toString('hex')
  const created=await db.from(sessions).insert({teacher_id:data.teacher_id,student:name,token_hash:hash(token)})
  check(created.error)
  failures.delete(ip)
  await db.from(sessions).delete().eq('teacher_id',data.teacher_id).lt('expires_at',now())
  return {token,name}
}
async function home(who:Principal){
  const {data,error}=await db.from(quizzes).select('data').eq('teacher_id',who.owner).order('created_at',{ascending:false})
  check(error)
  const items:Quiz[]=(data??[]).map(v=>v.data)
  const serverNow=Date.now()
  return {role:who.role,name:who.role==='student'?who.name:who.email?.split('@')[0],code:who.code,serverNow,
    quizzes:items.filter(q=>listed(q,who)).map(q=>visible(q,who,serverNow))}
}
async function lookup(id:string,owner:string){
  need(uuid(id),'ID kuis tidak valid.')
  const {data,error}=await db.from(quizzes).select('data,revision').eq('teacher_id',owner).eq('id',id).maybeSingle()
  check(error)
  need(data,'Kuis tidak ditemukan.',404)
  return {quiz:data.data as Quiz,revision:data.revision as number}
}
async function command(who:Principal,cmd:Command){
  need(cmd && typeof cmd.op==='string','Permintaan tidak valid.')
  if(cmd.op==='create'){
    const q=newQuiz(cmd,who)
    const {error}=await db.from(quizzes).insert({id:q.id,teacher_id:who.owner,data:q})
    if(error?.code==='23505')return {quiz:visible((await lookup(q.id,who.owner)).quiz,who)}
    check(error)
    return {quiz:visible(q,who)}
  }
  // Atomic compare-and-swap. Reapply on a newer revision so concurrent
  // students cannot overwrite each other or create extra attempts.
  for(let i=0;i<8;i++) {
    const {quiz,revision}=await lookup(cmd.id,who.owner)
    const snapshot=JSON.stringify(quiz)
    const result=apply(quiz,who,cmd)
    if(snapshot===JSON.stringify(quiz))return result
    const {data,error}=await db.from(quizzes).update({data:quiz,revision:revision+1})
      .eq('teacher_id',who.owner).eq('id',quiz.id).eq('revision',revision).select('id').maybeSingle()
    check(error)
    if(data)return result
    await Bun.sleep(20+Math.random()*100)
  }
  throw new Problem('Ada pembaruan lain. Coba simpan kembali.',409)
}
const app = new Elysia({serve:{maxRequestBodySize:32768}})
  .use(cors({origin:['http://localhost:5173','http://localhost:4173',web],
    methods:['GET','POST'],allowedHeaders:['Authorization','Content-Type'],credentials:false}))
  .onRequest(({set})=>{set.headers['cache-control']='no-store'})
  .onError(({error,code,set})=>{
    if(error instanceof Problem){set.status=error.status;return {message:error.message}}
    if(code==='NOT_FOUND'){set.status=404;return {message:'Rute tidak tersedia.'}}
    if(code==='PARSE'||code==='VALIDATION'){set.status=400;return {message:'Permintaan tidak valid.'}}
    console.error('KALISTRA API',code)
    set.status=500
    return {message:'Server belum dapat memproses permintaan.'}
  })
  .get('/',()=>({message:'KALISTRA API berhasil dijalankan!',status:'success',version:'lms-3'}))
  .post('/api/lms/join',({request,body})=>join(request,body))
  .post('/api/lms/logout',async({request})=>{
    const key=request.headers.get('Authorization')||''
    if(/^Student [0-9a-f]{64}$/.test(key)){
      check((await db.from(sessions).delete().eq('token_hash',hash(key.slice(8)))).error)
    }
    return {ok:true}
  })
  .get('/api/lms',async({request})=>home(await identify(request,true)))
  .post('/api/lms/quiz',async({request,body})=>command(await identify(request),body as Command))
  .get('/api/lms/review/:quiz/:attempt',async({request,params})=>{
    const who=await identify(request)
    need(who.role==='teacher','Akses khusus guru.',403)
    return review((await lookup(params.quiz,who.owner)).quiz,who,params.attempt)
  })
  .listen({port:Number(Bun.env.PORT || 3000),hostname:'0.0.0.0'})
console.log('KALISTRA LMS API',app.server?.port)
