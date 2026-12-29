import { Elysia } from 'elysia'
import { cors } from '@elysia/cors'
import { check, join, students, manage, identifyStudent, logoutStudent, saveMascot } from './accounts'
import { supabase as db } from './supabase'
import { apply, newQuiz, review, visible, listed, need, Problem, assigned, uuid, checkPurge } from './quiz'
import type { Quiz, Command, Role, PurgeRequest } from './quiz'

const web = 'https://kalistra-web.onrender.com'
const classrooms='lms_classes', quizzes='lms_quizzes'
type Principal = (Extract<Role,{role:'teacher'}> & {owner:string; email:string|undefined})
  | Awaited<ReturnType<typeof identifyStudent>>
async function classroom(owner:string){
  const {data,error}=await db.from(classrooms).select('teacher_id').eq('teacher_id',owner).maybeSingle()
  check(error)
  if(data)return
  const created=await db.from(classrooms).insert({teacher_id:owner})
  if(created.error?.code!=='23505')check(created.error)
}
async function identify(req:Request):Promise<Principal>{
  const auth=req.headers.get('Authorization')||''
  if(auth.startsWith('Student '))return identifyStudent(auth.slice(8))
  need(auth.startsWith('Bearer ') && auth.length<12000,'Silakan masuk kembali.',401)
  const {data,error}=await db.auth.getUser(auth.slice(7))
  if(error && (error.status||0)>=500)throw new Problem('Layanan akun sedang sibuk.',503)
  need(!error && data.user?.email_confirmed_at && !data.user.is_anonymous,'Masuk dengan akun guru terverifikasi.',401)
  const owner=data.user.id
  return {role:'teacher',owner,email:data.user.email,students:[]}
}

async function home(who:Principal){
  if(who.role==='teacher')await classroom(who.owner)
  const [list,{data,error}]=await Promise.all([
    who.role==='teacher'?students(who.owner):undefined,
    db.from(quizzes).select('data').eq('teacher_id',who.owner).order('created_at',{ascending:false})
  ])
  check(error)
  const items:Quiz[]=(data??[]).map(v=>v.data)
  const serverNow=Date.now()
  return {role:who.role,name:who.role==='student'?who.display:who.email?.split('@')[0],
    ...(who.role==='student'?{studentId:who.name,mascot:who.mascot,hasChoice:who.hasChoice}:{}),
    students:list,serverNow,
    quizzes:items.filter(q=>listed(q,who)).map(q=>visible(q,who,serverNow))}
}
async function lookup(id:string,owner:string){
  need(uuid(id),'ID kuis tidak valid.')
  const {data,error}=await db.from(quizzes).select('data,revision').eq('teacher_id',owner).eq('id',id).maybeSingle()
  check(error)
  need(data,'Kuis tidak ditemukan.',404)
  return {quiz:data.data as Quiz,revision:data.revision as number}
}
async function purge(who:Principal,body:PurgeRequest){
  need(who.role==='teacher','Akses khusus guru.',403)
  need(body && uuid(body.id),'ID kuis tidak valid.')
  const {quiz,revision}=await lookup(body.id,who.owner)
  checkPurge(quiz,who,body)
  // A concurrent restore increments revision. Never retry a permanent delete
  // against a newer revision or a quiz moved to the trash a second time.
  const {data,error}=await db.from(quizzes).delete()
    .eq('teacher_id',who.owner).eq('id',quiz.id).eq('revision',revision)
    .select('id').maybeSingle()
  check(error)
  need(data,'Kuis berubah. Perbarui Sampah dan periksa kembali.',409)
  return {removed:quiz.id}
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
  const directory=who.role==='teacher'&&(cmd.op==='contact'||cmd.op==='read')?await students(who.owner):null
  // Atomic compare-and-swap. Reapply on a newer revision so concurrent
  // students cannot overwrite each other or create extra attempts.
  for(let i=0;i<8;i++) {
    const {quiz,revision}=await lookup(cmd.id,who.owner)
    if(who.role==='teacher' && directory){
      who.students=directory.filter(s=>assigned(quiz,s.id,s.created_at)).map(s=>s.id)
    }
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
  .get('/',()=>({message:'KALISTRA API berhasil dijalankan!',status:'success',version:'lms-7'}))
  .post('/api/lms/join',({request,body})=>join(request,body))
  .post('/api/lms/logout',async({request})=>{
    const key=request.headers.get('Authorization')||''
    if(key.startsWith('Student '))await logoutStudent(key.slice(8))
    return {ok:true}
  })
  .post('/api/lms/mascot',async({request,body})=>{
    const who=await identify(request)
    need(who.role==='student','Hanya siswa yang dapat memilih maskotnya.',403)
    return saveMascot(who,body)
  })
  .post('/api/lms/quiz/purge',async({request,body})=>purge(await identify(request),body as PurgeRequest))
  .post('/api/lms/students',async({request,body})=>{
    const who=await identify(request)
    need(who.role==='teacher','Akses khusus guru.',403)
    await classroom(who.owner)
    return manage(who.owner,body)
  })
  .get('/api/lms',async({request})=>home(await identify(request)))
  .post('/api/lms/quiz',async({request,body})=>command(await identify(request),body as Command))
  .get('/api/lms/review/:quiz/:attempt',async({request,params})=>{
    const who=await identify(request)
    need(who.role==='teacher','Akses khusus guru.',403)
    return review((await lookup(params.quiz,who.owner)).quiz,who,params.attempt)
  })
  .listen({port:Number(Bun.env.PORT || 3000),hostname:'0.0.0.0'})
console.log('KALISTRA LMS API',app.server?.port)
