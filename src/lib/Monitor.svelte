<script lang="ts">
  import { ArrowRight, BellRing, BookOpen, CheckCheck, CircleCheck, Clock3, Hourglass, Inbox, MessageCircle, MessagesSquare, Send } from 'lucide'
  import { lateCap, type Summary } from '../../backend/quiz'
  import { monitorPath, resultsPath } from './navigation'
  import { dueText, statusText } from './api'
  import { classActivity, shortTime, statusLabel, type Talk } from './monitor'
  import Icon from './Icon.svelte'

  import type { Directory } from './directory'
  export let group:Directory
  export let quizzes:Summary[]
  export let initial:string
  export let busy:boolean
  export let talk:Talk

  const choices=classActivity(quizzes,group)
  const first=initial||choices.find(a=>a.unread.length)?.q.id||
    choices.find(a=>a.q.status==='active'&&a.missing.length)?.q.id||
    choices.find(a=>a.missing.length)?.q.id||choices[0]?.q.id
  let filter='all'
  $: options=classActivity(quizzes,group)
  $: item=options.find(a=>a.q.id===first)??options[0]
  $: rows=item?.rows??[]
  $: missing=item?.missing??[]
  $: q=item?.q
  $: excluded=q?group.ids.filter(id=>!rows.some(r=>r.name===id)):[]
  $: closed=q?.status==='closed'
  $: counts=[
    {id:'all',icon:BookOpen,text:'Semua siswa',n:rows.length},
    {id:'new',icon:Hourglass,text:'Belum mulai',n:rows.filter(r=>r.status==='new').length},
    {id:'started',icon:Clock3,text:closed?'Belum dikirim':'Sedang mengerjakan',n:rows.filter(r=>r.status==='started').length},
    {id:'done',icon:CircleCheck,text:'Sudah mengumpulkan',n:rows.length-missing.length}
  ]
  $: shown=rows.filter(row=>filter==='all'||filter===row.status||(filter==='unread'&&row.unreadReplies))
</script>

<div class="page-title">
  <div><h1>Monitoring</h1><p>Pantau pengumpulan kuis dan tanyakan kendala siswa.</p></div>
  {#if q}<a class="btn secondary" href={resultsPath(q.id)}>Lihat hasil <Icon icon={ArrowRight} size={16}/></a>{/if}
</div>

{#if !group.ids.length}
  <section class="panel empty">
    <Icon icon={Inbox} size={42}/><h2>Belum ada siswa</h2>
    <p>Tambahkan siswa untuk memantau pengumpulan kuis.</p>
    <a class="btn primary" href="#/siswa">Tambah siswa</a>
  </section>
{:else if q && item}
  <section class="panel monitor-top">
    <div class="field-line">
      <label for="monitor-quiz">Pilih kuis</label>
      <span class={'tag '+q.status}>{q.makeupOpen?'Susulan':statusText[q.status]}</span>
    </div>
    <select id="monitor-quiz" disabled={busy} value={q.id} on:change={e=>location.hash=monitorPath(e.currentTarget.value)}>
      {#each options as option}
        <option value={option.q.id}>{option.q.title} · {option.q.makeupOpen?'Susulan':statusText[option.q.status]} · {!option.rows.length?'Tanpa peserta':option.missing.length?option.missing.length+' belum mengumpulkan':'Semua terkumpul'}{option.unread.length?' · Pesan baru':''}</option>
      {/each}
    </select>
    <p class="monitor-time"><Icon icon={Clock3} size={15}/>{q.expired?'Tenggat berakhir':'Tenggat'} · {dueText(q.dueAt)}</p>
    {#if q.makeupOpen}<p class="monitor-time"><Icon icon={Clock3} size={15}/>Susulan sampai {dueText(q.makeup?.until)} · Nilai maksimal {lateCap}</p>{/if}
    {#if excluded.length}
      <p class="hint"><b>Bergabung setelah kuis ditutup</b> · {excluded.map(group.label).join(', ')}. Kuis ini tidak dihitung sebagai tunggakan mereka.</p>
      {#if q.expired}<a class="text-btn" href="#/kuis/closed">Buka Kuis Saya untuk mengatur susulan <Icon icon={ArrowRight} size={15}/></a>{/if}
    {/if}
    <div class="watch-counts" role="group" aria-label="Saring berdasarkan progres">
      {#each counts as c}
        <button class={'watch-filter watch-'+c.id} aria-pressed={filter===c.id} on:click={()=>filter=c.id}>
          <span><Icon icon={c.icon} size={18}/>{c.text}</span><b>{c.n}</b>
        </button>
      {/each}
    </div>
  </section>

  <section class="panel roster-panel">
    <div class="monitor-toolbar">
      <div class="grow">
        <h2>{!rows.length?'Tidak ada peserta aktif':missing.length?missing.length+' siswa belum mengumpulkan':'Semua siswa sudah mengumpulkan'}</h2>
        <p>{!rows.length?'Buka Hasil Kuis untuk melihat arsip nilai.':missing.length?(closed?'Kuis sudah ditutup. Kamu masih bisa menanyakan kendala siswa.':'Pengingat hanya untuk siswa yang belum mengumpulkan.'):'Setiap siswa sudah mengirim setidaknya satu percobaan.'}</p>
      </div>
      {#if missing.length}
        <button class="btn primary" disabled={busy} on:click={()=>talk(q!,missing.map(r=>r.name),true)}>
          <Icon icon={closed?MessagesSquare:BellRing} size={17}/>{closed?'Tanya kendala':'Ingatkan siswa'} ({missing.length})
        </button>
      {/if}
    </div>
    {#if item.unread.length||filter==='unread'}
      <button class="reply-chip" aria-pressed={filter==='unread'} on:click={()=>filter=filter==='unread'?'all':'unread'}>
        <Icon icon={MessageCircle} size={15}/>{filter==='unread'?'Tampilkan semua siswa':item.unread.length+' siswa mengirim pesan baru'}
      </button>
    {/if}
    {#each shown as row (row.name)}
      <div class="monitor-row">
        <div class="monitor-person">
          <span class={'avatar tint'+group.ids.indexOf(row.name)%5}>{group.label(row.name)[0]?.toUpperCase()}</span>
          <div class="grow"><b>{group.label(row.name)}</b>
            {#if row.sent.length}
              <small>{row.sent.length}× kirim{row.current?' · Percobaan kedua belum dikirim':''}</small>
            {:else if row.current}
              <small>{row.current.answered??0} dari {row.current.size??q.size} terisi</small>
            {:else}<small>Belum ada percobaan</small>{/if}
          </div>
        </div>
        <span class={'watch-state watch-'+row.status}><i></i> {row.sent.some(m=>m.late)?'Terlambat':closed&&row.status!=='done'?'Terlewat':q.makeupOpen&&row.status!=='done'?'Bisa ikut susulan':statusLabel(q,row.status)}</span>
        <div class="last-contact">
          {#if row.last}
            {#if row.last.from==='student'}
              <b class:unseen={row.unreadReplies>0}>{row.unreadReplies?'Pesan baru':'Dari '+group.label(row.name)}</b>
              <p>{row.last.text}</p>
            {:else}
              <b><Icon icon={row.last.readAt?CheckCheck:Send} size={14}/>{row.last.readAt?'Sudah dibaca':'Pesan terkirim'}</b>
              <small>{shortTime(row.last.readAt??row.last.at)}</small>
            {/if}
          {:else}
            <small>{row.status==='done'?'Belum ada pesan':'Belum ada kabar'}</small>
          {/if}
        </div>
        <button class="btn secondary" class:respond={!!row.unreadReplies} disabled={busy}
          on:click={()=>talk(q!,[row.name])}>
          <Icon icon={MessageCircle} size={16}/>
          {row.unreadReplies?'Baca pesan':row.last?'Percakapan':row.status==='done'?'Kirim pesan':closed?'Tanya kendala':'Ingatkan'}
        </button>
      </div>
    {:else}
      {#if rows.length}<div class="monitor-empty"><p>Belum ada siswa di kategori ini.</p><button class="text-btn" on:click={()=>filter='all'}>Tampilkan semua siswa</button></div>{/if}
    {/each}
    <small class="watch-foot">Progres dihitung dari jawaban tersimpan. Siswa yang sudah mengirim satu percobaan tetap dihitung selesai.</small>
  </section>
{:else}
  <section class="panel empty">
    <Icon icon={Inbox} size={42}/><h2>Belum ada kuis yang dibagikan</h2>
    <p>Setelah kuis dibagikan, progres siswa akan muncul di sini.</p>
    <a class="btn primary" href="#/deploy">Buat kuis</a>
  </section>
{/if}
