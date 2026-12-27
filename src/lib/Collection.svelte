<script lang="ts">
  import { tick } from 'svelte'
  import { Trash2, Undo2, Plus, Copy, ArrowRight, Pencil, Layers, BookOpen, ChartColumn, RotateCcw, CheckCircle2, Pause, Send, Play, Inbox } from 'lucide'
  import { composition, best, type Command, type Summary } from '../../backend/quiz'
  import { dateText,statusText,type Home } from './api'
  import { filters, listPath, type Filter } from './navigation'
  import Icon from './Icon.svelte'
  export let home:Home
  export let teacher:boolean
  export let busy:boolean
  export let send:(cmd:Command)=>Promise<void>
  export let results:(id:string)=>void
  export let builder:(quiz?:Summary|null,copy?:boolean)=>void
  export let history:boolean
  export let highlight:string
  export let filter:Filter
  let closing='',deleting:Summary|null=null,dialog:HTMLDialogElement
  const options=Object.keys(filters) as Filter[]
  function matches(q:Summary,tab:Filter){
    return tab==='trash'?!!q.trashedAt:!q.trashedAt && (tab==='all'||q.status===tab)
  }
  $: collection=home.quizzes.filter(q=>history?best(q.attempts)!==null:!teacher||matches(q,filter))
  $: quizzes=highlight?[...collection].sort((a,b)=>Number(b.id===highlight)-Number(a.id===highlight)):collection
</script>
<div class="page-title">
  <div>
    <h1>{history?'Nilai Saya':teacher?'Kuis Saya':'Halo, '+home.name+'!'}</h1>
    <p>{teacher?'Kelola kuis, buka hasil, atau lanjutkan draf.':history?'Nilai tertinggimu dari setiap kuis.':'Pilih kuis perkalian untuk mulai belajar.'}</p>
  </div>
  {#if teacher}<button class="btn primary" on:click={()=>builder()}><Icon icon={Plus} size={18}/> Buat kuis</button>{/if}
</div>
{#if teacher}
  <nav class="tabs" aria-label="Filter kuis">
    {#each options as key}
      <a class:chosen={filter===key} class:trash-tab={key==='trash'} aria-current={filter===key?'page':undefined} href={listPath(key)}>
        {#if key==='trash'}<Icon icon={Trash2} size={15}/>{/if}
        {filters[key]} <span>{home.quizzes.filter(q=>matches(q,key)).length}</span>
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
{/if}
{#if !quizzes.length}
  {#if teacher&&filter==='trash'}
    <section class="panel empty"><Icon icon={Trash2} size={40}/><h2>Sampah kosong</h2><p>Kuis yang dihapus bisa dipulihkan dari sini.</p></section>
  {:else}
  <section class="panel empty"><Icon icon={Inbox} size={42}/>
    <h2>{history?'Belum ada nilai':'Belum ada kuis'}</h2>
    <p>{teacher?'Buat kuis baru atau lihat kategori lain.':history?'Kumpulkan kuis pertamamu untuk melihat nilai.':'Kuis dari gurumu akan muncul di sini. Gunakan tombol perbarui untuk mengecek lagi.'}</p>
    {#if teacher}<button class="btn primary" on:click={()=>builder()}>Deploy Kuis</button>{/if}
  </section>
  {/if}
{/if}
{#each quizzes as q (q.id)}
  {@const level=composition(q.packs,q.size).level}
  {@const marks=q.attempts.filter(a=>a.submitted)}
  {@const count=new Set(marks.map(a=>a.student)).size}
  {@const progress=q.attempts.find(a=>!a.submitted)}
  {@const score=best(marks)}
  <article class="panel segment quiz-item" class:highlight={q.id===highlight}>
    <div class="item-head">
      <div class="book"><Icon icon={teacher?Layers:BookOpen} size={24}/></div>
      <div class="grow"><div class="tags"><span class={'tag '+(q.trashedAt?'closed':q.status)}>{q.trashedAt?'Sampah':statusText[q.status]}</span><span class={'tag '+level}>{level}</span>{#if q.correctedAt}<span class="tag neutral">Versi {q.edition}</span>{/if}</div>
        <h2>{q.title}</h2>
        <div class="meta">{q.size} soal <span>·</span> {q.limit}× kesempatan <span>·</span> {dateText(q.created)}</div>
      </div>
      {#if teacher && q.status!=='draft'}
        <div class="right"><strong>{count}/5</strong><small>Sudah kirim</small></div>
      {:else if !teacher && score!==null}
        <div class="right"><strong class="points">{score}</strong><small>Nilai terbaik</small></div>
      {/if}
    </div>
    <div class="qty">{#each q.packs as pack}<span>×{pack}</span>{/each}</div>
    {#if q.note}<p class="note">{q.note}</p>{/if}
    {#if teacher && q.trashedAt}
      <div class="action-row">
        <button class="btn primary" disabled={busy} on:click={()=>send({op:'restore',id:q.id})}><Icon icon={Undo2} size={17}/> Pulihkan kuis</button>
        <small>Dihapus {dateText(q.trashedAt)} · Kembali ke status {statusText[q.status].toLowerCase()}</small>
      </div>
    {:else if teacher}
      <div class="action-row manage">
        {#if q.status==='draft'}
          <button class="btn primary" disabled={busy} on:click={()=>send({op:'edit',id:q.id,settings:{title:q.title,size:q.size,packs:q.packs,limit:q.limit,note:q.note},publish:true})}><Icon icon={Send} size={16}/> Deploy kuis</button>
          <button class="btn secondary" disabled={busy} on:click={()=>builder(q)}><Icon icon={Pencil} size={16}/> Edit draf</button>
        {:else}
          <button class="btn primary" disabled={busy} on:click={()=>results(q.id)}><Icon icon={ChartColumn} size={17}/> Lihat hasil</button>
          <button class="btn secondary" disabled={busy} on:click={()=>builder(q)}><Icon icon={Pencil} size={16}/> Ralat kuis</button>
          <button class="btn secondary" disabled={busy} on:click={()=>builder(q,true)}><Icon icon={Copy} size={16}/> Duplikat</button>
          {#if q.status==='active'}
            <button class="btn secondary" disabled={busy} on:click={()=>closing=q.id}><Icon icon={Pause} size={15}/> Tutup kuis</button>
          {:else}
            <button class="btn secondary" disabled={busy} on:click={()=>send({op:'open',id:q.id})}><Icon icon={Play} size={15}/> Buka kembali</button>
          {/if}
        {/if}
        <button class="btn secondary trash-btn" disabled={busy} on:click={async()=>{deleting=q;await tick();dialog.showModal()}}><Icon icon={Trash2} size={16}/> Hapus</button>
      </div>
      {#if closing===q.id && q.status==='active'}
        <div class="confirm"><p>Siswa yang sedang mengerjakan baru bisa melanjutkan setelah kuis dibuka kembali. Tutup sekarang?</p>
          <button class="btn secondary" on:click={()=>closing=''}>Batal</button>
          <button class="btn primary" disabled={busy} on:click={()=>{closing='';void send({op:'close',id:q.id})}}>Ya, tutup</button>
        </div>
      {/if}
    {:else}
      {#each marks as a}
        <div class="mark-row"><Icon icon={CheckCircle2} size={17}/> Percobaan {a.number} · {a.correct} dari {a.size??q.size} benar <b>Nilai {a.score}</b></div>
      {/each}
      {#if progress && (progress.edition??1)!==(q.edition??1)}<p class="hint">Percobaanmu tetap memakai versi {progress.edition??1} dengan {progress.size} soal.</p>{/if}
      {#if !history}
        <div class="action-row">
          {#if q.status==='active' && marks.length<q.limit}
            <button class="btn primary" disabled={busy} on:click={()=>send({op:'begin',id:q.id,expected:q.attempts.length,edition:q.edition??1})}>
              {busy?'Membuka…':progress?'Lanjutkan kuis':marks.length?'Coba lagi':'Mulai kuis'}<Icon icon={marks.length&&!progress?RotateCcw:ArrowRight} size={17}/></button>
            <small>{q.limit-marks.length} kesempatan tersisa</small>
          {:else}
            <small>{q.status==='closed'?'Kuis ini sudah ditutup.':'Selesai · Semua kesempatan sudah digunakan.'}</small>
          {/if}
        </div>
      {/if}
    {/if}
  </article>
{/each}
