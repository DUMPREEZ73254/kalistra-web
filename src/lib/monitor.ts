import type { Directory } from './directory'
import { deadlineFor, type Summary, type Student } from '../../backend/quiz'
import { studentState } from '../../backend/mail'
export type Talk = (q:Summary,names:Student[],batch?:boolean)=>void

export function overview(q:Summary,group:Directory){
  const rows=group.members(q).map(name=>studentState(q,name))
  const missing=rows.filter(row=>row.status!=='done')
  const unanswered=missing.filter(row=>!row.contacted)
  const unread=rows.filter(row=>row.unreadReplies)
  return {q,rows,missing,unanswered,unread}
}
export function classActivity(quizzes:Summary[],group:Directory){
  return quizzes.filter(q=>!q.trashedAt && q.status!=='draft').map(q=>overview(q,group))
}
export function teacherAlerts(quizzes:Summary[],group:Directory){
  const activities=classActivity(quizzes,group)
  const incoming=activities.flatMap(({q,unread})=>unread.map(row=>({q,row})))
    .sort((a,b)=>b.row.lastReply!.at.localeCompare(a.row.lastReply!.at))
  const pending=activities.filter(a=>a.unanswered.length)
    .sort((a,b)=>Number(b.q.status==='closed')-Number(a.q.status==='closed')||deadlineFor(a.q)!.localeCompare(deadlineFor(b.q)!))
  return {incoming,pending,count:incoming.length+pending.length}
}
export function studentAlerts(quizzes:Summary[],name:Student){
  const items=quizzes.filter(q=>!q.trashedAt&&q.status!=='draft').map(q=>{
    const row=studentState(q,name)
    const latest=row.last?.at??''
    const event=q.status==='active'?q.notice?.at??'':''
    const at=latest>=event?latest:event
    const unread=row.unreadMessages+Number(row.unreadNotice)
    return {q,row,at,unread}
  }).filter(item=>item.at)
    .sort((a,b)=>Number(!!b.unread)-Number(!!a.unread)||b.at.localeCompare(a.at))
  return {items,count:items.reduce((n,item)=>n+item.unread,0)}
}
export function statusLabel(q:Summary,status:string){
  if(status==='done')return 'Sudah mengumpulkan'
  if(status==='started')return q.status==='active'?'Sedang mengerjakan':'Belum dikirim'
  return 'Belum mulai'
}
export const shortTime=(iso:string)=>new Date(iso).toLocaleString('id-ID',{
  day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'
})+' WIB'
