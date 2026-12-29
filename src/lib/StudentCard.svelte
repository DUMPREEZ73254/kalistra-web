<script lang="ts">
  import { Check, Copy, Download, Printer, Share2, ShieldCheck } from 'lucide'
  import CardArt from './CardArt.svelte'
  import Icon from './Icon.svelte'
  import { cardImage, downloadCard } from './cardImage'
  import { entrance } from './cards'

  export let name:string
  export let username:string
  export let number:number
  export let pick:number
  export let demo:boolean
  const link=entrance(window.location.origin,demo)
  let image:File|undefined
  let fallback=false, sharing=false, error='', copied=false

  async function ready(face:SVGSVGElement){
    try{ image=await cardImage(face,number,demo) }
    catch{error='Gambar belum bisa dibuat. Coba buka ulang kartu atau gunakan Cetak kartu.'}
  }
  async function shareImage(){
    try{
      if(!image || !navigator.share || !navigator.canShare?.({files:[image]})){
        fallback=!fallback
        return
      }
      sharing=true
      await navigator.share({files:[image]})
    }catch(e){
      if(!(e instanceof Error && e.name==='AbortError'))fallback=true
    }finally{sharing=false}
  }
  async function copyInfo(){
    try{
      const info=[demo?'Kalistra · Kelas demo':'Kalistra · Kelas 3 SD',link,(demo?'Nama demo ':'Username ')+username]
      await navigator.clipboard.writeText(info.join('\n'))
      copied=true
    }catch{error='Salin username dari kartu atau gunakan Unduh PNG.'}
  }
</script>

<CardArt {name} {username} {number} {pick} {link} {demo} {ready}/>
<div class="card-tools">
  <p class="privacy"><Icon icon={ShieldCheck} size={18}/>
    {#if demo}Kartu contoh. Kode QR membuka kelas demo di perangkat pemindai.
    {:else}PNG dan kode QR tanpa sandi. Kirim hanya ke siswa ini atau orang tuanya lewat pesan pribadi.{/if}
  </p>
  <div class="card-actions">
    <button class="btn primary" disabled={!image} on:click={()=>image&&downloadCard(image)}><Icon icon={Download} size={17}/>Unduh PNG</button>
    <button class="btn secondary" disabled={sharing||(!image&&!error)} on:click={shareImage}><Icon icon={Share2} size={17}/>Bagikan</button>
    <button class="btn secondary" on:click={()=>window.print()}><Icon icon={Printer} size={17}/>Cetak kartu</button>
  </div>
  {#if fallback}
    <div class="share-help" role="status">
      <p>Berbagi langsung belum tersedia. Pilih <b>Unduh PNG</b>, lalu lampirkan gambarnya di chat pribadi.</p>
      <button class="text-btn" on:click={copyInfo}><Icon icon={copied?Check:Copy} size={15}/>{copied?'Tersalin tanpa sandi':'Salin tautan dan '+(demo?'nama demo':'username')}</button>
    </div>
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</div>

<style>
  .privacy{display:flex;align-items:start;gap:8px;font-size:13px;color:#4c5471;line-height:1.45;margin:12px 0 16px}
  .privacy :global(svg){color:#14785e;margin-top:1px}
  .card-actions{display:flex;gap:9px}
  .card-actions .btn{flex:1;padding-inline:12px;gap:7px}
  .share-help{margin-top:12px;padding:12px 16px;border-radius:14px;background:#f5f4ff}
  .share-help p{font-size:13px}
  .share-help button{margin-top:8px;font-size:13px;white-space:normal;text-align:left}
  @media(max-width:510px){
    .card-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
    .card-actions .primary{grid-column:1/-1}
    .card-actions .btn{font-size:13px;padding-inline:4px;gap:5px}
    .privacy{font-size:12px}
  }
  @media print{.card-tools{display:none!important}}
</style>
