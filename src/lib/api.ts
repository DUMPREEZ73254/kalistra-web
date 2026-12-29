import { supabase } from './supabase'
import { newQuiz, apply, review, visible, listed, need, Problem, roster } from '../../backend/quiz'
import { minuteWIB } from '../../backend/quiz'
import type { Command, Result, Role, Student, Quiz, Summary, Review } from '../../backend/quiz'

import type { Account, AccountChange, ChangeResult } from './directory'
export type Home = { serverNow?:number; role:'teacher'|'student'; name:string; studentId?:string; students?:Account[]; quizzes:Summary[] }
const api = (import.meta.env.VITE_API_URL || 'https://kalistra-api.onrender.com').replace(/\/$/,'') + '/api/lms'
const box='kalistra:local:v1'
const key='kalistra:mode'
const studentKey='kalistra:student'
const mode=()=>sessionStorage.getItem(key)
export const demo=()=>mode()?.startsWith('demo') ?? false
const all=():Quiz[]=>JSON.parse(localStorage.getItem(box) || '[]')
function who():Role {
  const name=mode()?.split(':')[1] as Student
  return name && roster.includes(name)?{role:'student',name}:{role:'teacher'}
}
export function invite(){
  const params=new URLSearchParams(location.hash.slice(1))
  return params.get('kelas')?.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,12)||''
}
export function chooseDemo(name?:Student) {
  sessionStorage.setItem(key,name?'demo:'+name:'demo')
  sessionStorage.removeItem(studentKey)
}
async function auth(){
  if(mode()==='student')return 'Student '+sessionStorage.getItem(studentKey)
  const token=(await supabase?.auth.getSession())?.data.session?.access_token
  if(!token)throw new Problem('Sesi sudah berakhir. Silakan masuk kembali.',401)
  return 'Bearer '+token
}
async function request<T>(path:string,body?:object,withLogin=true):Promise<T>{
  const headers:Record<string,string>={}
  if(withLogin)headers.Authorization=await auth()
  if(body)headers['Content-Type']='application/json'
  let r:Response
  try{
    r=await fetch(api+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,
      signal:AbortSignal.timeout(65000),cache:'no-store'})
  }catch { throw new Problem('Server belum terhubung. Periksa internet lalu coba lagi.',503) }
  const data=await r.json().catch(()=>null)
  if(!r.ok||!data){
    if(r.status===401 && withLogin){
      if(mode()==='student')sessionStorage.removeItem(studentKey)
      window.dispatchEvent(new Event('lms-expired'))
    }
    throw new Problem(data?.message||'Layanan belum siap. Coba lagi sebentar.',r.status)
  }
  return data
}
export async function enter(username:string,password:string){
  const result=await request<{token:string}>('/join',{username:username.trim(),password},false)
  sessionStorage.setItem(key,'student')
  sessionStorage.setItem(studentKey,result.token)
  localStorage.removeItem('kalistra:invite')
}
export async function updateStudent(change:AccountChange){
  need(!demo() && mode()!=='student','Masuk sebagai guru untuk mengelola akun siswa.',403)
  return request<ChangeResult>('/students',change)
}
export async function restore(){
  if(invite())return false
  if(new URLSearchParams(location.search).get('demo')==='1')chooseDemo()
  if(mode()==='student')return !!sessionStorage.getItem(studentKey)
  if(demo())return true
  return Boolean((await supabase?.auth.getSession())?.data.session)
}
export function teacher(){
  sessionStorage.setItem(key,'teacher')
  sessionStorage.removeItem(studentKey)
}
export function cleanUrl(){
  if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+(location.hash.startsWith('#/')?location.hash:''))
}
export async function logout(){
  if(mode()==='student')await request('/logout',{}).catch(()=>{})
  else if(!demo())await supabase?.auth.signOut({scope:'local'})
  sessionStorage.removeItem(key)
  sessionStorage.removeItem(studentKey)
  cleanUrl()
}
let offset=0
export const clock=()=>Date.now()+(demo()?0:offset)
export async function loadHome():Promise<Home>{
  if(!demo()){
    const next=await request<Home>('')
    if(next.serverNow)offset=next.serverNow-Date.now()
    return next
  }
  const role=who()
  return {role:role.role,name:role.role==='student'?role.name:'Guru Demo',quizzes:all()
    .filter(q=>listed(q,role)).map(q=>visible(q,role))}
}
export async function command(cmd:Command):Promise<Result>{
  if(!demo())return request<Result>('/quiz',cmd)
  const update=()=>{
    const list=all(), role=who()
    let result:Result
    if(cmd.op==='create'){
      const found=list.find(q=>q.id===cmd.requestId)
      const q=found || newQuiz(cmd,role)
      if(!found)list.unshift(q)
      result={quiz:visible(q,role)}
    }else{
      const q=list.find(t=>t.id===cmd.id)
      need(q,'Kuis tidak ditemukan.')
      result=apply(q,role,cmd)
    }
    localStorage.setItem(box,JSON.stringify(list))
    return result
  }
  return navigator.locks ? navigator.locks.request(box,update):update()
}
export async function getReview(id:string,attempt:string):Promise<Review>{
  if(!demo())return request<Review>('/review/'+id+'/'+attempt)
  const q=all().find(t=>t.id===id);need(q,'Kuis tidak ditemukan.')
  return review(q,who(),attempt)
}
export function readable(error:unknown){
  if(error instanceof Problem)return error.message
  return 'Ada kendala saat menyimpan perubahan. Silakan coba kembali.'
}
export const dateText=(v:string)=>new Date(v).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'})
export const statusText={draft:'Draf',active:'Aktif',closed:'Ditutup'}

export function dueText(dueAt?:string){
  return dueAt?dateText(dueAt)+' · '+minuteWIB(Date.parse(dueAt))+' WIB':'Belum diatur'
}
export function remaining(dueAt:string|undefined,now:number){
  if(!dueAt)return ''
  const seconds=Math.ceil((Date.parse(dueAt)-now)/1000)
  if(seconds<=0)return 'Waktu habis'
  const hours=Math.floor(seconds/3600)
  if(hours>=24)return Math.floor(hours/24)+' hari '+hours%24+' jam'
  const minutes=Math.floor(seconds/60)%60
  if(hours)return hours+' jam '+minutes+' menit'
  return minutes+' menit '+String(seconds%60).padStart(2,'0')+' detik'
}
