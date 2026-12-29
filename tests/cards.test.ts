import { expect, test } from 'bun:test'
import { dealMascots, entrance, mascots, nameLayout, qrShape } from '../src/lib/cards'

const pupils = Array.from({length:999},(_,i)=>({
  id:crypto.randomUUID(),
  created_at:new Date(Date.UTC(2026,11,1)+i).toISOString(),
  attendance_no:999-i
}))

test('setiap lima pendaftaran mendapat lima maskot berbeda, termasuk untuk kelas besar',()=>{
  expect(mascots).toEqual(['Kucing','Kelinci','Beruang','Katak','Penguin'])
  const picks=dealMascots(pupils)
  const counts=mascots.map(()=>0)
  for(const student of pupils){
    const pick=picks.get(student.id)!
    counts[pick] = counts[pick]!+1
    expect(Math.max(...counts)-Math.min(...counts)).toBeLessThanOrEqual(1)
  }
  expect(picks.size).toBe(999)
})

test('undian konsisten meski urutan, nama, dan nomor absen berubah atau siswa baru masuk',()=>{
  const first=dealMascots(pupils.slice(0,12))
  const edited=dealMascots(pupils.slice(0,22).reverse().map((s,i)=>({...s,name:'Siswa',attendance_no:i+1})))
  for (const [id,pick] of first) expect(edited.get(id)).toBe(pick)
  expect(dealMascots([]).size).toBe(0)
  const counts=mascots.map((_,i)=>[...first.values()].filter(p=>p===i).length)
  expect(counts.sort()).toEqual([2,2,2,3,3])
})

test('akun aktif tetap seimbang setelah penghapusan dan tanggal yang sama menghasilkan urutan tetap',()=>{
  const list=pupils.slice(0,31).filter((_,i)=>i%3).map(p=>({...p,created_at:pupils[0]!.created_at}))
  const a=dealMascots(list), b=dealMascots([...list].reverse())
  expect([...a]).toEqual([...b])
  for(const i of mascots.keys())expect([...a.values()].filter(v=>v===i)).toHaveLength(4)
})

test('QR hanya membawa alamat masuk publik tanpa identitas, query atau hash asal',()=>{
  const origin='https://kalistra-web.onrender.com'
  const page=origin+'/kelas?username=contoh&token=rahasia#/siswa'
  const link=entrance(page)
  expect(link).toBe(origin+'/?siswa=1')
  expect(entrance(page,true)).toBe(origin+'/?demo=siswa')
  expect(qrShape(link).path).toBe(qrShape(entrance(origin)).path)
  expect(qrShape(link).size).toBeGreaterThan(20)
})

test('kartu menampilkan nama singkat dan panjang tanpa memotong huruf',()=>{
  for (const name of ['Ayu','Rani Putri','Rara Widya Putri Ratna Indah Rachmawati Dewi Safira','W'.repeat(60)]) {
    const {lines,size}=nameLayout(name,442,s=>s.length)
    expect(lines.join('').replaceAll(' ','')).toBe(name.replaceAll(' ',''))
    expect(lines.length*size).toBeLessThanOrEqual(90)
    expect(lines.every(s=>s.length*size<=442)).toBe(true)
  }
})
