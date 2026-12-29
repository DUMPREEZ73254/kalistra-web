import { canStart, dayWIB, deadlineFor, type Summary } from '../../backend/quiz'

export const sent=(q:Summary)=>q.attempts.some(a=>!!a.submitted)
export const missed=(q:Summary)=>q.status==='closed' && !q.beforeJoin && !sent(q)
export const closingTime=(q:Summary)=>q.makeup?.stoppedAt??q.makeup?.until??q.closedAt??q.dueAt
const timestamp=(q:Summary)=>Date.parse(closingTime(q)!)

export function period(q:Summary,now:number){
  if(q.beforeJoin)return 'Arsip'
  if(q.status==='closed')return missed(q)?'Terlewat':'Ditutup'
  return dayWIB(Date.parse(deadlineFor(q)!))===dayWIB(now)?'Hari ini':'Mendatang'
}

// Put unfinished work first and show the newest closed assignments first.
// The date is the due date in the class time zone, not the device's date.
export function schedule(quizzes:Summary[],now:number){
  const rank=(q:Summary)=>q.beforeJoin?3:sent(q)?2:canStart(q)?0:1
  const all=quizzes.filter(q=>!q.trashedAt&&q.status!=='draft').sort((a,b)=>
    rank(a)-rank(b)||(rank(a)===0?timestamp(a)-timestamp(b):timestamp(b)-timestamp(a)))
  const open=all.filter(canStart)
  const finished=all.filter(sent)
  const due=open.filter(q=>!sent(q))
  const tabs=[
    {text:'Semua',items:all},
    {text:'Hari ini',items:all.filter(q=>period(q,now)==='Hari ini')},
    {text:'Mendatang',items:all.filter(q=>period(q,now)==='Mendatang')},
    {text:'Terlewat',items:all.filter(missed)},
    {text:'Susulan',items:all.filter(q=>q.makeupOpen&&canStart(q))},
    {text:'Bisa dikerjakan',items:open},
    {text:'Sudah dikirim',items:finished},
    {text:'Ditutup',items:all.filter(q=>q.status==='closed')}
  ]
  return {all,open,finished,due,tabs}
}
