import {test,expect} from 'bun:test'
import { apply, newQuiz, visible, type Role, type Student, type Quiz } from './quiz'
import { studentState, replies, messageLimit, type MailCommand } from './mail'
import { overview, teacherAlerts, studentAlerts } from '../src/lib/monitor'

import {directory} from '../src/lib/directory'
const demo=directory([],true)
const teacher:Role={role:'teacher'}
const me:Role={role:'student',name:'Estesti'}
const second:Role={role:'student',name:'Masp'}
const time=Date.parse('2026-12-28T06:00:00+07:00')
const due=time+60_000
const settings={title:'Kuis',packs:[5],limit:2,size:10,note:'',dueAt:new Date(due).toISOString()}
const make=(publish=true)=>newQuiz({op:'create',settings,requestId:crypto.randomUUID(),publish},teacher,time)
const contact=(q:Quiz,students:Student[]=['Estesti'],text='Ada kesulitan?')=>({
  op:'contact' as const,id:q.id,requestId:crypto.randomUUID(),text,students,purpose:'remind' as const
})
const reply=(q:Quiz,text:string=replies[0])=>({op:'reply' as const,id:q.id,requestId:crypto.randomUUID(),text})
const cards=(q:Quiz,now=time)=>studentAlerts([visible(q,me,now)],'Estesti')
const notifications=(q:Quiz,now=time)=>teacherAlerts([visible(q,teacher,now)],demo)

test('notifikasi saat draf dibagikan, bacaan tiap siswa terpisah, perpanjangan menghasilkan kabar baru',()=>{
  const q=make(false)
  expect(q.notice).toBeUndefined()
  expect(notifications(q).count).toBe(0)
  expect(()=>apply(q,teacher,contact(q),time)).toThrow()
  expect(()=>apply(q,me,reply(q),time)).toThrow()
  apply(q,teacher,{op:'edit',id:q.id,publish:true,settings},time+1000)
  expect(cards(q,time+1000).count).toBe(1)
  expect(cards(q,time+1000).items[0]!.at).toBe(new Date(time+1000).toISOString())
  const read={op:'read',id:q.id,student:'Estesti',noticeAt:q.notice!.at} as const
  apply(q,me,read,time+2000)
  expect(cards(q,time+2000).count).toBe(0)
  expect(studentAlerts([visible(q,second,time+2000)],'Masp').count).toBe(1)
  expect(cards(q,due).items).toHaveLength(0)
  apply(q,teacher,{op:'extend',id:q.id,previous:settings.dueAt,dueAt:new Date(due+60000).toISOString()},due+1)
  apply(q,me,read,due+2)
  expect(q.notice?.kind).toBe('reopened')
  expect(cards(q,due+2).count).toBe(1)
  apply(q,teacher,{op:'trash',id:q.id},due+3)
  expect(notifications(q,due+3).count).toBe(0)
  expect(()=>apply(q,me,reply(q),due+4)).toThrow()
  expect(()=>apply(q,teacher,contact(q),due+4)).toThrow()
})

test('pesan pribadi di setiap respons, balasan sesuai sesi, baca hanya sampai pesan yang ditampilkan',()=>{
  const q=make()
  const first=contact(q)
  apply(q,teacher,first,time)
  apply(q,teacher,first,time)
  expect(q.threads!.Estesti!.messages).toHaveLength(1)
  expect(cards(q).count).toBe(2)
  expect(JSON.stringify(visible(q,second,time))).not.toContain(first.text)
  expect(()=>apply(q,second,{op:'read',id:q.id,student:'Estesti',through:first.requestId},time)).toThrow()
  const newer=contact(q,['Estesti'],'Sudah bisa?')
  apply(q,teacher,newer,time+1)
  apply(q,me,{op:'read',id:q.id,student:'Estesti',through:first.requestId,noticeAt:q.notice!.at},time+2)
  expect(cards(q,time+2).count).toBe(1)
  expect(q.threads!.Estesti!.messages[0]!.readAt).toBeTruthy()
  expect(q.threads!.Estesti!.messages[1]!.readAt).toBeUndefined()
  const forged={...reply(q),student:'Masp',from:'teacher'}
  apply(q,me,forged,time+3)
  const other=apply(q,second,{op:'begin',id:q.id,expected:0},time+4)
  expect(JSON.stringify(other)).not.toContain('Estesti')
  expect(JSON.stringify(other)).not.toContain(replies[0])
  expect(notifications(q).incoming[0]!.row.name).toBe('Estesti')
  const state=studentState(visible(q,teacher,time+4),'Estesti')
  expect(state.lastReply!.from).toBe('student')
  expect(state.unreadReplies).toBe(1)
  apply(q,teacher,{op:'read',id:q.id,student:'Estesti',through:state.lastReply!.id},time+5)
  expect(notifications(q).incoming).toHaveLength(0)
  expect(cards(q).count).toBe(1)
  expect(q.attempts).toHaveLength(1)
})

test('pengingat massal tidak pernah mengenai siswa yang sudah mengumpulkan walaupun mengulang',()=>{
  const q=make()
  const batch=contact(q,['Masp','Estesti'])
  const first=apply(q,me,{op:'begin',id:q.id,expected:0},time).attempt!
  apply(q,me,{op:'save',id:q.id,attempt:first.id,version:0,answers:[0,...Array(9).fill(null)]},time+1)
  const summary=visible(q,teacher,time+2)
  expect(overview(summary,demo).rows[0]!.status).toBe('started')
  expect(summary.attempts[0]!.answered).toBe(1)
  expect(JSON.stringify(summary)).not.toMatch(/"answers"|"pairs"|"snapshot"/)
  apply(q,me,{op:'submit',id:q.id,attempt:first.id,version:1,answers:Array(10).fill(0)},time+2)
  apply(q,me,{op:'begin',id:q.id,expected:1},time+3)
  expect(overview(visible(q,teacher,time+4),demo).rows[0]!.status).toBe('done')
  expect(notifications(q).pending[0]!.missing).toHaveLength(4)
  expect(()=>apply(q,teacher,batch,time+4)).toThrow('sudah mengumpulkan')
  expect(q.threads).toBeUndefined()
  apply(q,teacher,contact(q,['Masp','dinda']),time+5)
  expect(Object.keys(q.threads!).sort()).toEqual(['Masp','dinda'])
  expect(notifications(q,time+6).pending[0]!.unanswered).toHaveLength(2)
  expect(notifications(q,due).pending[0]!.unanswered).toHaveLength(4)
})

test('kuis lama dan ditutup bisa dibahas tanpa membuka kembali akses soal',()=>{
  const q=make()
  delete q.notice
  delete q.dueAt
  const after=time+86400000
  expect(cards(q,after).items).toHaveLength(0)
  expect(notifications(q,after).count).toBe(1)
  expect(()=>apply(q,teacher,contact(q),after)).toThrow()
  apply(q,teacher,{...contact(q),purpose:'followup'},after)
  expect(cards(q,after).count).toBe(1)
  apply(q,me,reply(q),after+2000)
  expect(()=>apply(q,me,{op:'begin',id:q.id,expected:0},after+3000)).toThrow()
  expect(visible(q,me,after).status).toBe('closed')
  expect(q.attempts).toHaveLength(0)
  expect(notifications(q,after+4000).incoming).toHaveLength(1)
})

test('siswa dapat menulis dan mengedit balasan cepat, termasuk setelah tenggat',()=>{
  const q=make()
  const text='Bu, kenapa 3 × 4 sama dengan 4 × 3?\nTerima kasih 🙏'
  const send=reply(q,'  '+text+'  ')
  apply(q,me,send,time)
  apply(q,me,send,time+1)
  const edited=replies[2]+' Boleh dikumpulkan besok, Bu?'
  const result=apply(q,me,reply(q,edited),due+1)
  expect(result.quiz.status).toBe('closed')
  expect(result.quiz.attempts).toHaveLength(0)
  expect(notifications(q,due+1).incoming[0]!.row.messages.map(m=>m.text)).toEqual([text,edited])
  expect(visible(q,second,due+1).threads).toBeUndefined()
  expect(()=>apply(q,me,{op:'begin',id:q.id,expected:0},due+1)).toThrow()
  expect(apply(q,me,reply(q,'a'.repeat(messageLimit)),due+2).quiz.threads!.Estesti!.messages).toHaveLength(3)
})

test('validasi peran, isi, penerima, pesan berulang dan riwayat',()=>{
  const q=make()
  expect(()=>apply(q,me,contact(q),time)).toThrow()
  expect(()=>apply(q,teacher,reply(q),time)).toThrow()
  for(const invalid of ['', '  \n ', 'halo\u0000', 'a'.repeat(messageLimit+1), 3 as unknown as string]){
    expect(()=>apply(q,me,reply(q,invalid),time)).toThrow()
  }
  const invalid:MailCommand[]=[contact(q,[]),contact(q,['Masp','Masp']),contact(q,['unknown' as Student]),
    contact(q,['Fizh'],'  '),contact(q,['dinda'],'a'.repeat(241)),{...contact(q,['Fizh','dinda']),purpose:'direct'}]
  for(const cmd of invalid)expect(()=>apply(q,teacher,cmd,time)).toThrow()
  apply(q,teacher,contact(q),time)
  expect(()=>apply(q,teacher,contact(q),time)).toThrow()
  for(let i=1;i<46;i++){
    const a=reply(q)
    apply(q,me,a,time+i)
    apply(q,teacher,{op:'read',id:q.id,student:'Estesti',through:a.requestId},time+i)
  }
  expect(q.threads!.Estesti!.messages).toHaveLength(40)
  expect(cards(q).count).toBe(2)
})
