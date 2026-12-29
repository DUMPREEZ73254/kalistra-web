export const mascots = ['Kucing', 'Kelinci', 'Beruang', 'Katak', 'Penguin'] as const
export function validMascot(value:unknown):value is number {
  return typeof value==='number' && Number.isInteger(value) && value>=0 && value<mascots.length
}

export function mascotFor(profile:{mascot?:number|null; initial_mascot?:number}, fallback=0){
  if(validMascot(profile.mascot))return profile.mascot
  return validMascot(profile.initial_mascot)?profile.initial_mascot:fallback
}

// Deal one of each animal per round, in enrolment order. Random UUIDs make
// the draw repeatable across devices, independent of search or roll numbers.
export function dealMascots(classList: readonly {id:string;created_at:string}[]) {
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
