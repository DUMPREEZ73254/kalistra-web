import { expect, test } from 'bun:test'
import { progressCheer, resultCheer } from '../src/lib/quizCheers'

test('maskot mengikuti jumlah isian untuk kuis 10 hingga 25 soal', () => {
  for (let n=10; n<=25; n++) {
    expect(progressCheer(0,n,0)).toContain('hitung')
    expect(progressCheer(Math.ceil(n/2),n,1)).toContain('Setengah')
    expect(progressCheer(n-4,n,0)).toContain('4 soal')
    expect(progressCheer(n-1,n,0)).toContain('Satu soal')
    expect(progressCheer(n,n,0)).toContain('Semua terisi')
    expect(progressCheer(0,n,n-1)).toContain('kosong')
  }
})

test('pesan kuis tidak menilai jawaban selama masih bisa diedit', () => {
  for (let n=0; n<=25; n++) {
    for (let i=0;i<25;i++) {
      const message=progressCheer(n,25,i)
      expect(message).not.toMatch(/benar|salah|nilai|terkumpul/i)
    }
  }
})

test('sambutan akhir memakai jumlah benar, termasuk hasil sempurna pada susulan', () => {
  expect(resultCheer('Ayu Putri',10,10)).toBe('Hebat, Ayu! Semua jawabanmu benar!')
  expect(resultCheer('Ayu',8,10)).toContain('Kerja bagus')
  expect(resultCheer('Ayu',6,10)).toContain('terus berlatih')
  expect(resultCheer('Ayu',0,10)).toContain('belajar lagi bareng')
  expect(resultCheer('NamaPanjangSekali',0,10)).not.toContain('NamaPanjangSekali')
  expect(resultCheer('',null,10)).not.toContain('Semua jawabanmu benar')
})
