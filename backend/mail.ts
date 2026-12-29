import type { Student, Summary } from './quiz'

export const messageLimit = 240
// Optional starters. Students can edit these or write their own message.
export const replies = [
  'Aku belum paham caranya.',
  'Internetku bermasalah.',
  'Aku butuh waktu lagi.',
  'Aku ingin bicara dengan guru.',
  'Aku akan segera mengerjakan.',
  'Terima kasih, aku sudah paham!'
] as const

export type Notice = { kind:'new'|'reopened'|'deadline'|'makeup'; at:string }
export type Message = {
  id:string; from:'teacher'|'student'; at:string; text:string; readAt?:string
}
export type Thread = { messages:Message[]; readNotice?:string }
export type Mail = { notice?:Notice; threads?:Partial<Record<Student,Thread>> }
export type MailCommand =
  | { op:'contact'; id:string; students:Student[]; text:string; purpose:'remind'|'followup'|'direct'; requestId:string }
  | { op:'reply'; id:string; text:string; requestId:string }
  | { op:'read'; id:string; student:Student; through?:string; noticeAt?:string }

export function studentState(q:Summary,name:Student){
  const attempts=q.attempts.filter(a=>a.student===name)
  const sent=attempts.filter(a=>a.submitted)
  const current=attempts.find(a=>!a.submitted)
  const status=sent.length?'done':current?'started':'new'
  const thread=q.threads?.[name]
  const messages=thread?.messages??[]
  const last=messages.at(-1)
  const incoming=messages.filter(m=>m.from==='student')
  const outgoing=messages.filter(m=>m.from==='teacher')
  const unreadReplies=incoming.filter(m=>!m.readAt).length
  const unreadMessages=outgoing.filter(m=>!m.readAt).length
  const unreadNotice=!!q.notice && q.status==='active' && thread?.readNotice!==q.notice.at &&
    (q.notice.kind==='makeup'?!sent.length:q.notice.kind==='new'?!attempts.length:sent.length<q.limit&&!sent.some(a=>a.late))
  // After expiry, an earlier reminder is no longer a follow-up about the missed deadline.
  const since=q.makeupOpen?q.makeup?.openedAt:q.expired?(q.makeup?.stoppedAt??q.makeup?.until??q.dueAt):q.notice?.at
  const contacted=!!last && (!since||last.at>=since)
  return {name,status,current,sent,messages,last,lastReply:incoming.at(-1),lastSent:outgoing.at(-1),
    unreadReplies,unreadMessages,unreadNotice,contacted}
}
