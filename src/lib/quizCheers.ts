// The companion sees only progress until the server accepts the submission.
export function progressCheer(answered:number, total:number, index:number) {
  const left = total - answered
  if (!left) return 'Semua terisi! Yuk, cek lagi.'
  if (left === 1) return 'Satu soal lagi. Kamu bisa!'
  if (!answered && !index) return 'Yuk, kita hitung bareng!'
  if (index === total - 1 && left > 1) return 'Cek nomor yang kosong, yuk!'
  if (answered === Math.ceil(total / 2)) return 'Setengah jalan! Tos dulu?'
  if (left <= 4) return 'Tinggal ' + left + ' soal lagi. Semangat!'
  if (answered === 1) return 'Satu sudah terisi. Ayo lanjut!'
  const tips = [
    'Aku temani, ya. Pelan-pelan saja.',
    'Baca dulu kedua angkanya, ya.',
    'Coba hitung di kertas, yuk!',
    'Boleh coba nomor lain dulu.',
    'Tarik napas dulu, yuk!'
  ]
  return tips[index % tips.length]!
}

export function resultCheer(name:string, correct:number|null, total:number) {
  const first = name.trim().split(/\s+/)[0]
  const greeting = first && first.length <= 12 ? ', ' + first : ''
  if (correct === total) return 'Hebat' + greeting + '! Semua jawabanmu benar!'
  if (correct !== null && correct / total >= .8) return 'Kerja bagus' + greeting + '! Terus berlatih, ya!'
  if (correct !== null && correct / total >= .5) return 'Kamu sudah berusaha' + greeting + '! Yuk, terus berlatih.'
  return 'Terima kasih sudah mencoba' + greeting + '! Kita belajar lagi bareng, ya.'
}
