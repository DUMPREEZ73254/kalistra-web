<script lang="ts">
  import { tick } from 'svelte'
  import { Trash2, Undo2, Plus, Copy, CalendarClock, Pencil, Layers, ChartColumn, Pause, Send, Play, Inbox } from 'lucide'
  import { composition, defaultDue, lateCap, type Command, type Summary } from '../../backend/quiz'
  import Deadline from './Deadline.svelte'
  import { dateText,dueText,statusText,readable } from './api'
  import { filters, listPath, monitorPath, type Filter } from './navigation'
  import { ListChecks } from 'lucide'
  import Icon from './Icon.svelte'
  import type { Directory } from './directory'
  export let group:Directory
  export let quizzes:Summary[]
  export let now:number
  let extending='',dueAt='',makeupId='',until=''
  let openedFor:string|undefined, previous=''
  function schedule(q:Summary){
    resetActions()
    makeupId=q.id
    previous=q.dueAt!
    openedFor=q.makeup?.openedAt
    until=q.makeupOpen?q.makeup!.until:defaultDue(now)
  }
  function resetActions(){extending='';closing='';makeupId=''}
  async function setMakeup(){
    await send({op:'makeup',id:makeupId,previous,previousWindow:openedFor,until})
    makeupId=''
  }
  export let busy:boolean
  export let purge:(q:Summary)=>Promise<void>
  export let send:(cmd:Command)=>Promise<void>
  export let results:(id:string)=>void
  export let builder:(quiz?:Summary|null,copy?:boolean)=>void
  export let highlight:string
  export let filter:Filter
  let closing='',deleting:Summary|null=null,dialog:HTMLDialogElement
  let confirmed=false, purgeError=''
  async function askDelete(quiz:Summary){
    confirmed=false;purgeError='';deleting=quiz
    await tick()
    dialog.showModal()
  }
  async function removeForever(){
    if(!confirmed||!deleting?.trashedAt||busy)return
    try{await purge(deleting);dialog.close()}
    catch(e){purgeError=readable(e);confirmed=false}
  }
  const options=Object.keys(filters) as Filter[]
  function matches(q:Summary,tab:Filter){
    return tab==='trash'?!!q.trashedAt:!q.trashedAt && (tab==='all'||q.status===tab)
  }
  $: collection=quizzes.filter(q=>matches(q,filter))
  $: filtered=highlight?[...collection].sort((a,b)=>Number(b.id===highlight)-Number(a.id===highlight)):collection
</script>
<div class="page-title">
  <div>
    <h1>Kuis Saya</h1>
    <p>{filter==='trash'?'Pulihkan kuis atau hapus permanen beserta jawaban, nilai, dan pesan terkait.':'Setelah tenggat, buka susulan untuk siswa yang belum mengumpulkan.'}</p>
  </div>
  <button class="btn primary" on:click={()=>builder()}><Icon icon={Plus} size={18}/> Buat kuis</button>
</div>
  <nav class="tabs" aria-label="Filter kuis">
    {#each options as key}
      <a class:chosen={filter===key} class:trash-tab={key==='trash'} aria-current={filter===key?'page':undefined} href={listPath(key)}>
        {#if key==='trash'}<Icon icon={Trash2} size={15}/>{/if}
        {filters[key]} <span>{quizzes.filter(q=>matches(q,key)).length}</span>
      </a>
    {/each}
  </nav>
  <dialog class="delete-dialog" bind:this={dialog} aria-labelledby="delete-title" on:close={()=>deleting=null} on:cancel={e=>{if(busy)e.preventDefault()}}>
    {#if deleting}
      <div class="delete-icon"><Icon icon={Trash2} size={22}/></div>
      {#if deleting.trashedAt}
        <h2 id="delete-title">Hapus kuis permanen?</h2>
        <p><strong>{deleting.title}</strong> akan dihapus bersama seluruh jawaban, nilai, dan pesan untuk kuis ini. Akun siswa dan kuis lain tetap ada.</p>
        <label class="acknowledge">
          <input type="checkbox" bind:checked={confirmed} disabled={busy}/>
          Saya paham kuis ini tidak bisa dipulihkan.
        </label>
        {#if purgeError}<p class="error" role="alert">{purgeError}</p>{/if}
        <div class="action-row">
          <button class="btn secondary" disabled={busy} on:click={()=>dialog.close()}>Batal</button>
          <button class="btn danger" disabled={busy||!confirmed} on:click={removeForever}>{busy?'Menghapus…':'Ya, hapus permanen'}</button>
        </div>
      {:else}
        <h2 id="delete-title">Pindahkan ke Sampah?</h2>
        <p><strong>{deleting.title}</strong> tidak akan terlihat oleh siswa. Siswa yang sedang mengerjakan perlu menunggu sampai kuis dipulihkan. Draf, jawaban, dan nilai tetap tersimpan.</p>
        <div class="action-row">
          <button class="btn secondary" on:click={()=>dialog.close()}>Batal</button>
          <button class="btn danger" disabled={busy} on:click={()=>{if(deleting){void send({op:'trash',id:deleting.id});dialog.close()}}}>Pindahkan ke Sampah</button>
        </div>
      {/if}
    {/if}
  </dialog>
{#if !filtered.length}
  <section class="panel empty">
    {#if filter==='trash'}
      <Icon icon={Trash2} size={40}/><h2>Sampah kosong</h2><p>Kuis yang dipindahkan ke Sampah akan muncul di sini.</p>
    {:else}
      <Icon icon={Inbox} size={42}/><h2>Belum ada kuis</h2><p>Buat kuis baru atau lihat kategori lain.</p>
      <button class="btn primary" on:click={()=>builder()}>Deploy Kuis</button>
    {/if}
  </section>
{/if}
{#each filtered as q (q.id)}
  {@const level=composition(q.packs,q.size).level}
  {@const pupils=group.members(q)}
  {@const marks=q.attempts.filter(a=>a.submitted && pupils.includes(a.student))}
  {@const count=new Set(marks.map(a=>a.student)).size}
  {@const eligible=group.ids.length-count}
  {@const excluded=group.ids.length-pupils.length}
  {@const staleDraft=q.status==='draft'&&(!q.dueAt||Date.parse(q.dueAt)<=now)}
  <article class="panel segment quiz-item" class:highlight={q.id===highlight}>
    <div class="item-head">
      <div class="book"><Icon icon={Layers} size={24}/></div>
      <div class="grow"><div class="tags"><span class={'tag '+(q.trashedAt?'closed':q.status)}>{q.trashedAt?'Sampah':q.makeupOpen?'Susulan':statusText[q.status]}</span><span class={'tag '+level}>{level}</span>{#if q.correctedAt}<span class="tag neutral">Versi {q.edition}</span>{/if}</div>
        <h2>{q.title}</h2>
        <div class="meta">{q.size} soal <span>·</span> {q.limit}× kesempatan <span>·</span> Dibuat {dateText(q.created)}</div>
        <div class="deadline-line" class:elapsed={q.expired||staleDraft}>
          <Icon icon={CalendarClock} size={16}/>{q.makeup?'Tenggat awal':q.expired?'Tenggat berakhir':staleDraft?'Perbarui tenggat':'Tenggat'} · {dueText(q.dueAt)}
        </div>
        {#if q.makeup}
          <div class="deadline-line" class:elapsed={!q.makeupOpen}>
            <Icon icon={CalendarClock} size={16}/>{q.makeupOpen?'Susulan sampai':'Susulan berakhir'} · {dueText(q.makeup.stoppedAt??q.makeup.until)}
          </div>
        {/if}
      </div>
      {#if q.status!=='draft'}
        <div class="right">
          {#if pupils.length}<strong>{count}/{pupils.length}</strong><small>Sudah kirim</small>
          {:else}<small>Belum ada peserta</small>{/if}
        </div>
      {/if}
    </div>
    <div class="qty">{#each q.packs as pack}<span>×{pack}</span>{/each}</div>
    {#if excluded && q.status!=='draft' && !q.trashedAt}
      <p class="enrolled">{excluded} siswa bergabung setelah kuis ditutup. Mereka bisa melihat kuis ini tanpa mendapat tunggakan.</p>
    {/if}
    {#if q.note}<p class="note">{q.note}</p>{/if}
    {#if q.trashedAt}
      <div class="action-row">
        <button class="btn primary" disabled={busy} on:click={()=>send({op:'restore',id:q.id})}><Icon icon={Undo2} size={17}/> Pulihkan kuis</button>
        <small>Dipindahkan {dateText(q.trashedAt)}</small>
        <button class="btn secondary permanent" disabled={busy} on:click={()=>askDelete(q)}><Icon icon={Trash2} size={16}/> Hapus permanen</button>
      </div>
    {:else}
      <div class="action-row manage">
        {#if q.status==='draft'}
          <button class="btn primary" disabled={busy||staleDraft} on:click={()=>send({op:'edit',id:q.id,settings:{title:q.title,size:q.size,packs:q.packs,limit:q.limit,note:q.note,dueAt:q.dueAt},publish:true})}><Icon icon={Send} size={16}/> Deploy kuis</button>
          <button class="btn secondary" disabled={busy} on:click={()=>builder(q)}><Icon icon={Pencil} size={16}/> Edit draf</button>
        {:else}
          <button class="btn primary" disabled={busy} on:click={()=>results(q.id)}><Icon icon={ChartColumn} size={17}/> Lihat hasil</button>
          <a class="btn secondary" href={monitorPath(q.id)}><Icon icon={ListChecks} size={17}/> Monitoring</a>
          <button class="btn secondary" disabled={busy} on:click={()=>builder(q)}><Icon icon={Pencil} size={16}/> Ralat kuis</button>
          <button class="btn secondary" disabled={busy} on:click={()=>builder(q,true)}><Icon icon={Copy} size={16}/> Duplikat</button>
          {#if q.makeupOpen}
            <button class="btn secondary" disabled={busy} on:click={()=>schedule(q)}><Icon icon={CalendarClock} size={16}/> Atur susulan</button>
            <button class="btn secondary" disabled={busy} on:click={()=>{resetActions();closing=q.id}}><Icon icon={Pause} size={15}/> Tutup susulan</button>
          {:else if q.status==='active'}
            <button class="btn secondary" disabled={busy} on:click={()=>{resetActions();closing=q.id}}><Icon icon={Pause} size={15}/> Tutup lebih awal</button>
          {:else if q.expired}
            <button class="btn secondary open-makeup" disabled={busy} on:click={()=>schedule(q)}><Icon icon={CalendarClock} size={16}/> Buka susulan</button>
            <button class="btn secondary" disabled={busy} on:click={()=>{resetActions();extending=q.id;dueAt=defaultDue(now)}}><Icon icon={CalendarClock} size={16}/> Perpanjang waktu</button>
          {:else}
            <button class="btn secondary" disabled={busy} on:click={()=>send({op:'open',id:q.id})}><Icon icon={Play} size={15}/> Buka kembali</button>
          {/if}
        {/if}
        <button class="btn secondary trash-btn" disabled={busy} on:click={()=>askDelete(q)}><Icon icon={Trash2} size={16}/> Hapus</button>
      </div>
      {#if makeupId===q.id && q.expired}
        <div class="extend-box makeup" role="group" aria-label="Jadwal susulan">
          <h3>Susulan · {q.title}</h3>
          <p>Hanya siswa yang belum mengumpulkan bisa mengirim satu kali, termasuk siswa baru. Nilai maksimal <b>{lateCap}</b>. Nilai 70 tetap 70.</p>
          <p>{eligible?eligible+' siswa saat ini bisa mengikuti susulan.':'Saat ini tidak ada siswa yang perlu susulan.'}</p>
          <Deadline bind:value={until} {now} makeup/>
          <div class="action-row">
            <button class="btn secondary" disabled={busy} on:click={resetActions}>Batal</button>
            <button class="btn primary" disabled={busy||!until||Date.parse(until)<=now||!!(q.makeupOpen&&until===q.makeup?.until)} on:click={setMakeup}>{q.makeupOpen?'Simpan jadwal':'Konfirmasi susulan'}</button>
          </div>
        </div>
      {/if}
      {#if extending===q.id && q.expired && !q.makeupOpen}
        <div class="extend-box">
          <Deadline bind:value={dueAt} {now}/>
          <p>Perpanjangan menggeser tenggat untuk seluruh kelas. Nilai maksimal tetap 100 untuk pengumpulan biasa. Pilih Buka susulan untuk membatasi nilai siswa yang terlambat.</p>
          <div class="action-row">
            <button class="btn secondary" on:click={()=>extending=''}>Batal</button>
            <button class="btn primary" disabled={busy||!dueAt||Date.parse(dueAt)<=now} on:click={()=>send({op:'extend',id:q.id,previous:q.dueAt!,dueAt})}>Perpanjang dan aktifkan</button>
          </div>
        </div>
      {/if}
      {#if closing===q.id && q.status==='active'}
        <div class="confirm"><p>{q.makeupOpen?'Tutup susulan sekarang? Jawaban yang belum dikirim tidak akan dinilai.':'Siswa yang sedang mengerjakan baru bisa melanjutkan setelah kuis dibuka kembali. Tutup sekarang?'}</p>
          <button class="btn secondary" on:click={()=>closing=''}>Batal</button>
          <button class="btn primary" disabled={busy} on:click={()=>{closing='';void send(q.makeupOpen?{op:'stopMakeup',id:q.id,previousWindow:q.makeup!.openedAt}:{op:'close',id:q.id})}}>Ya, tutup</button>
        </div>
      {/if}
    {/if}
  </article>
{/each}

<style>
  .permanent{color:#ad3344;border-color:#efc8ca}
  .permanent:hover:not(:disabled){color:#912633;background:#fff2f3}
  .acknowledge{display:flex;align-items:flex-start;gap:10px;cursor:pointer;line-height:1.45;color:#842538}
  .acknowledge input{flex:none;width:18px;height:18px;padding:0;margin:1px 0 0;accent-color:#ae3141}
  .delete-dialog strong{overflow-wrap:anywhere}
  .open-makeup{background:#f1eeff;color:#5134bb;border-color:#d6cef8}
  .quiz-item .enrolled{font-size:13px;margin:12px 0 0}
  .extend-box.makeup{padding-top:18px}
  .makeup h3{margin:0 0 8px}
  .makeup p{color:#4f5572;line-height:1.5}
</style>
