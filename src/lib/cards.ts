import { encode } from 'uqr'
import type { Account } from './directory'

export const mascots = ['Kucing', 'Kelinci', 'Beruang', 'Katak', 'Penguin'] as const

// Deal one of each animal per round, in enrolment order. Random UUIDs make
// the draw repeatable across devices, independent of search or roll numbers.
export function dealMascots(classList: readonly Pick<Account,'id'|'created_at'>[]) {
  const ordered = [...classList].sort((a,b) =>
    a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
  const picks = new Map<string,number>()
  const remaining: number[] = []
  for (const { id } of ordered) {
    if (!remaining.length) remaining.push(...mascots.keys())
    const random = Number.parseInt(id.slice(0,8),16)
    const index = Math.floor(random / 2**32 * remaining.length)
    picks.set(id, remaining.splice(index,1)[0]!)
  }
  return picks
}

// Only the public entrance is encoded. Do not accept arbitrary links, user
// details or sign-in tokens from the current page, including its hash.
export function entrance(origin:string, demo=false) {
  return new URL(demo ? '/?demo=siswa' : '/?siswa=1', new URL(origin).origin).href
}

export function qrShape(link:string) {
  const { data, size } = encode(link,{ ecc:'M', border:4 })
  let path = ''
  data.forEach((row,y) => row.forEach((dark,x) => {
    if (dark) path += 'M'+x+' '+y+'h1v1h-1z'
  }))
  return { path, size }
}

// Fit even a single long name without cutting off its ending.
export function nameLayout(name:string, width:number, measure:(s:string)=>number) {
  for (let size=52; size>=18; size-=2) {
    const lines:string[] = []
    let line = ''
    for (const word of name.split(' ')) {
      const joined = line ? line+' '+word : word
      if (measure(joined)*size<=width) { line=joined; continue }
      if (line) lines.push(line)
      line=''
      for (const char of word) {
        if (line && measure(line+char)*size>width) { lines.push(line); line='' }
        line+=char
      }
    }
    if (line) lines.push(line)
    if (lines.length*size<=90 || size===18) return { lines,size }
  }
  return { lines:[name],size:18 }
}
