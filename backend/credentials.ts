import { createHash, randomBytes, randomInt } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { need, Problem } from './quiz'

// Three familiar words, in lower case, followed by four digits. No personal data.
const words = ('apel awan ayam air angin api akar adik anggur alam angsa angkot bambu batu bola bunga buku '+
  'burung bulan bintang botol bebek biru balon bumi bayam belut buaya badak baju buah busur becak bantal '+
  'cokelat cicak cabai ceri cabang cermin cumi ceria catur cangkir cahaya daun dadu danau domba donat '+
  'dapur durian dahan dusun desa elang embun emas ekor gajah gula garam gunung gitar garis gasing '+
  'gelas gelang gigi gembira gurita hujan hijau harimau hutan hari hitam indah ikan itik istana jambu '+
  'jeruk jagung jalan jam jamur jari jerapah jendela kapal kuda kaki kucing kelinci kertas kebun katak '+
  'kue kupu kunci kelereng kursi kota kereta kakak karet kecil kelapa kain kolam kayu kuning kotak '+
  'kepala kura kerang kuku lampu langit laut lucu lebah lembut lobak layang lilin '+
  'madu merah mawar monyet mangga meja mata melon mobil malam pagi padi paku panda pisang peta pohon '+
  'putih payung pulau perahu pasir pensil pita papan pelangi pintu pot roti roda rusa rumah '+
  'rumput robot rambut ruang rak rapi sapi susu saku sepatu sayur singa sepeda salak salju sendok sisir '+
  'suara senyum sabun tas tikus topi telur tali tangan taman tanah tomat tari terang timun tukang '+
  'ubi ular ungu udang wortel zebra').split(' ')

export function makePassword(){
  const picks = new Set<string>()
  while(picks.size<3)picks.add(words[randomInt(words.length)]!)
  return [...picks].join('-') + String(randomInt(10000)).padStart(4,'0')
}
export const passwordHash=(password:string)=>Bun.password.hash(password,{
  algorithm:'argon2id', memoryCost:24576, timeCost:3
})
export const newKey=()=>randomBytes(32).toString('hex')
export const digest=(token:string)=>createHash('sha256').update(token).digest('hex')
export function profile(name:unknown,number:unknown){
  need(typeof name==='string','Isi nama siswa.')
  const clean=name.normalize('NFC').trim().replace(/\s+/gu,' ')
  need(/^\p{L}[\p{L}\p{M} .’'-]{0,59}$/u.test(clean),'Gunakan nama siswa sepanjang 1–60 karakter.')
  need(typeof number==='number' && Number.isInteger(number) && number>=1 && number<=999,
    'Nomor absen harus berupa bilangan bulat 1–999.')
  return {name:clean,attendance_no:number}
}
export function loginName(name:string,number:number){
  const first=name.split(' ')[0]!.normalize('NFKD').toLowerCase().replace(/[^a-z]/g,'').slice(0,18)
  return (first||'siswa')+String(number).padStart(2,'0')
}

const issuer='kalistra-api', audience='kalistra-student'
export const sessionEnded='Sesi siswa berakhir. Silakan masuk lagi.'
export async function signSession(id:string,secret:string){
  return new SignJWT({role:'student'}).setProtectedHeader({alg:'HS256',typ:'JWT'})
    .setSubject(id).setIssuer(issuer).setAudience(audience).setJti(crypto.randomUUID())
    .setIssuedAt().setExpirationTime('12h').sign(Buffer.from(secret,'hex'))
}
export async function verifySession(token:string,id:string,secret:string){
  try{
    const {payload}=await jwtVerify(token,Buffer.from(secret,'hex'),{
      algorithms:['HS256'],issuer,audience,subject:id,requiredClaims:['exp','iat','jti']
    })
    need(payload.role==='student',sessionEnded,401)
  } catch { throw new Problem(sessionEnded,401) }
}
