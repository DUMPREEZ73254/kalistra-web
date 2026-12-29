<script lang="ts">
  import { tick } from 'svelte'
  import { Trash2, Undo2, Plus, Copy, CalendarClock, Pencil, Layers, ChartColumn, Pause, Send, Play, Inbox } from 'lucide'
  import { composition, defaultDue, type Command, type Summary } from '../../backend/quiz'
  import Deadline from './Deadline.svelte'
  import { dateText,dueText,statusText } from './api'
  import { filters, listPath, monitorPath, type Filter } from './navigation'
  import { ListChecks } from 'lucide'
  import Icon from './Icon.svelte'
  import type { Directory } from './directory'
  export let group:Directory
  export let quizzes:Summary[]
  export let now:number
  let extending='',dueAt=''
  export let busy:boolean
  export let send:(cmd:Command)=>Promise<void>
  export let results:(id:string)=>void
  export let builder:(quiz?:Summary|null,copy?:boolean)=>void
  export let highlight:string
  export let filter:Filter
  let closing='',deleting:Summary|null=null,dialog:HTMLDialogElement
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
    <p>Kuis ditutup otomatis sesuai tenggat. Kamu bisa menutupnya lebih awal.</p>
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
  <dialog class="delete-dialog" bind:this={dialog} aria-labelledby="delete-title" on:close={()=>deleting=null}>
    {#if deleting}
      <div class="delete-icon"><Icon icon={Trash2} size={22}/></div>
      <h2 id="delete-title">Pindahkan ke Sampah?</h2>
      <p><strong>{deleting.title}</strong> tidak akan terlihat oleh siswa. Siswa yang sedang mengerjakan perlu menunggu sampai kuis dipulihkan. Draf, jawaban, dan nilai tetap tersimpan.</p>
      <div class="action-row">
        <button class="btn secondary" on:click={()=>dialog.close()}>Batal</button>
        <button class="btn danger" disabled={busy} on:click={()=>{if(deleting){void send({op:'trash',id:deleting.id});dialog.close()}}}>Pindahkan ke Sampah</button>
      </div>
    {/if}
  </dialog>
{#if !filtered.length}
  <section class="panel empty">
    {#if filter==='trash'}
      <Icon icon={Trash2} size={40}/><h2>Sampah kosong</h2><p>Kuis yang dihapus bisa dipulihkan dari sini.</p>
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
  {@const staleDraft=q.status==='draft'&&(!q.dueAt||Date.parse(q.dueAt)<=now)}
  <article class="panel segment quiz-item" class:highlight={q.id===highlight}>
    <div class="item-head">
      <div class="book"><Icon icon={Layers} size={24}/></div>
      <div class="grow"><div class="tags"><span class={'tag '+(q.trashedAt?'closed':q.status)}>{q.trashedAt?'Sampah':statusText[q.status]}</span><span class={'tag '+level}>{level}</span>{#if q.correctedAt}<span class="tag neutral">Versi {q.edition}</span>{/if}</div>
        <h2>{q.title}</h2>
        <div class="meta">{q.size} soal <span>·</span> {q.limit}× kesempatan <span>·</span> Dibuat {dateText(q.created)}</div>
        <div class="deadline-line" class:elapsed={q.expired||staleDraft}>
          <Icon icon={CalendarClock} size={16}/>{q.expired?'Tenggat berakhir':staleDraft?'Perbarui tenggat':'Tenggat'} · {dueText(q.dueAt)}
        </div>
      </div>
      {#if q.status!=='draft'}
        <div class="right"><strong>{count}/{pupils.length}</strong><small>Sudah kirim</small></div>
      {/if}
    </div>
    <div class="qty">{#each q.packs as pack}<span>×{pack}</span>{/each}</div>
    {#if q.note}<p class="note">{q.note}</p>{/if}
    {#if q.trashedAt}
      <div class="action-row">
        <button class="btn primary" disabled={busy} on:click={()=>send({op:'restore',id:q.id})}><Icon icon={Undo2} size={17}/> Pulihkan kuis</button>
        <small>Dihapus {dateText(q.trashedAt)} · Kembali ke status {statusText[q.status].toLowerCase()}</small>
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
          {#if q.status==='active'}
            <button class="btn secondary" disabled={busy} on:click={()=>closing=q.id}><Icon icon={Pause} size={15}/> Tutup lebih awal</button>
          {:else if q.expired}
            <button class="btn secondary" disabled={busy} on:click={()=>{extending=q.id;dueAt=defaultDue(now)}}><Icon icon={CalendarClock} size={16}/> Perpanjang waktu</button>
          {:else}
            <button class="btn secondary" disabled={busy} on:click={()=>send({op:'open',id:q.id})}><Icon icon={Play} size={15}/> Buka kembali</button>
          {/if}
        {/if}
        <button class="btn secondary trash-btn" disabled={busy} on:click={async()=>{deleting=q;await tick();dialog.showModal()}}><Icon icon={Trash2} size={16}/> Hapus</button>
      </div>
      {#if extending===q.id && q.expired}
        <div class="extend-box">
          <Deadline bind:value={dueAt} {now}/>
          <p>Jika diperpanjang, kuis langsung aktif lagi. Jumlah kesempatan dan jawaban yang tersimpan tetap sama.</p>
          <div class="action-row">
            <button class="btn secondary" on:click={()=>extending=''}>Batal</button>
            <button class="btn primary" disabled={busy||!dueAt||Date.parse(dueAt)<=now} on:click={()=>send({op:'extend',id:q.id,previous:q.dueAt!,dueAt})}>Perpanjang dan aktifkan</button>
          </div>
        </div>
      {/if}
      {#if closing===q.id && q.status==='active'}
        <div class="confirm"><p>Siswa yang sedang mengerjakan baru bisa melanjutkan setelah kuis dibuka kembali. Tutup sekarang?</p>
          <button class="btn secondary" on:click={()=>closing=''}>Batal</button>
          <button class="btn primary" disabled={busy} on:click={()=>{closing='';void send({op:'close',id:q.id})}}>Ya, tutup</button>
        </div>
      {/if}
    {/if}
  </article>
{/each}
