import { dealMascots, mascotFor } from '../../backend/mascot'
import { assigned, roster, type Summary } from '../../backend/quiz'

export type Account = {
  initial_mascot?:number; mascot?:number|null
  id:string; name:string; username:string; attendance_no:number; created_at:string; revision:number
}
export type AccountChange =
  | {op:'create';name:string;attendance_no:number}
  | {op:'edit';id:string;revision:number;name:string;attendance_no:number}
  | {op:'remove'|'reset';id:string;revision:number}
export type ChangeResult = {student:Account;password?:string}|{removed:string}
export const numberLabel=(n:number)=>String(n).padStart(2,'0')

// Keep stable IDs in messages, grades and commands. Format names only for display.
export function directory(accounts:Account[],demo=false,demoPicks?:number[]){
  const ids=demo?[...roster]:accounts.map(s=>s.id)
  // The fallback displays cards from older API responses during deployment.
  const draws=accounts.some(s=>s.initial_mascot===undefined)?dealMascots(accounts):undefined
  const animals=new Map<string,number>()
  if(demo)ids.forEach((id,i)=>animals.set(id,demoPicks?.[i]??i))
  else for(const s of accounts)animals.set(s.id,mascotFor(s,draws?.get(s.id)))
  const animal=(id:string)=>animals.get(id)
  const labels=new Map<string,string>()
  const counts=new Map<string,number>()
  for(const {name} of accounts){
    const key=name.toLowerCase()
    counts.set(key,(counts.get(key)??0)+1)
  }
  for(const student of accounts){
    const duplicate=(counts.get(student.name.toLowerCase())??0)>1
    labels.set(student.id,student.name+(duplicate?' · '+numberLabel(student.attendance_no):''))
  }
  function label(id:string){
    if(demo)return id
    if(roster.includes(id))return 'Arsip '+numberLabel(roster.indexOf(id)+1)
    return labels.get(id)??'Arsip '+id.slice(0,8)
  }
  function members(q:Summary){
    return demo?ids:accounts.filter(s=>assigned(q,s.id,s.created_at)).map(s=>s.id)
  }
  return {ids,label,members,animal}
}
export type Directory=ReturnType<typeof directory>
