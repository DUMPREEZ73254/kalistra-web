import type { Summary } from '../../backend/quiz'

export const filters={all:'Semua',active:'Aktif',draft:'Draf',closed:'Ditutup',trash:'Sampah'} as const
export type Filter=keyof typeof filters
export const listPath=(tab:Filter)=>tab==='all'?'#/kuis':'#/kuis/'+tab
export const resultsPath=(id:string,attempt='')=>'#/hasil/'+id+(attempt?'/'+attempt:'')
export const monitorPath=(id='')=>'#/monitoring'+(id?'/'+id:'')
export const editorPath=(q:Summary,copy=false)=>'#/kuis/'+q.id+'/'+(copy?'duplikat':q.status==='draft'?'edit':'ralat')

export function teacherPage(hash:string,quizzes:Summary[]){
  const [root,id,action]=hash.slice(2).split('/')
  let page='dashboard', filter:Filter='all', copy=false, selected='', detail=''
  let seed:Summary|null=null
  const quiz=quizzes.find(q=>q.id===id && !q.trashedAt)
  if(root==='deploy')page='build'
  if(root==='siswa')page='students'
  if(root==='monitoring'){
    page='monitor'
    if(quiz && quiz.status!=='draft')selected=quiz.id
  }
  if(root==='kuis'){
    page='list'
    if(id && Object.hasOwn(filters,id))filter=id as Filter
    if(quiz && action && ['edit','duplikat','ralat'].includes(action)){
      page='build';seed=quiz;copy=action==='duplikat'
    }
  }
  if(root==='hasil'){
    page='results'
    if(quiz && quiz.status!=='draft'){
      selected=quiz.id
      if(action && quiz.attempts.some(a=>a.id===action&&a.submitted))detail=action
    }
  }
  return {page,filter,copy,selected,detail,seed}
}
type Crumb={text:string;href?:string}
export function breadcrumbs(page:string,filter:Filter,seed:Summary|null,copy:boolean,quiz:Summary|undefined,detail:string,label:(id:string)=>string){
  const links:Crumb[]=[{text:'Kelas 3 SD',href:'#/dashboard'}]
  if(page==='dashboard')links.push({text:'Dashboard'})
  if(page==='students')links.push({text:'Siswa'})
  if(page==='monitor'){
    links.push({text:'Monitoring',href:quiz?monitorPath():undefined})
    if(quiz)links.push({text:quiz.title})
  }
  if(page==='build'&&!seed)links.push({text:'Deploy Kuis'})
  if(page==='list'||seed){
    links.push({text:'Kuis Saya',href:seed||filter!=='all'?'#/kuis':undefined})
    if(seed)links.push({text:copy?'Duplikat kuis':seed.status==='draft'?'Edit draf':'Ralat kuis'})
    else if(filter!=='all')links.push({text:filters[filter]})
  }
  if(page==='results'){
    links.push({text:'Hasil Kuis',href:quiz?'#/hasil':undefined})
    if(quiz){
      const attempt=quiz.attempts.find(a=>a.id===detail)
      links.push({text:quiz.title,href:attempt?resultsPath(quiz.id):undefined})
      if(attempt)links.push({text:label(attempt.student)+' · Ke-'+attempt.number})
    }
  }
  return links
}
