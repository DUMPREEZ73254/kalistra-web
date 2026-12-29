<script lang="ts">
  import { onMount } from 'svelte'
  import { resultsPath, monitorPath } from './navigation'
  import { ListChecks } from 'lucide'
  import { ArrowLeft, Check, X, Inbox, LockKeyhole, ChevronRight, Download } from 'lucide'
  import { best, lateCap, type Mark, type Summary, type Review } from '../../backend/quiz'
  import { getReview, dateText, dueText, statusText, readable } from './api'
  import Icon from './Icon.svelte'
  import PupilAvatar from './PupilAvatar.svelte'
  import type { Directory } from './directory'
  export let group:Directory
  export let quizzes:Summary[]
  export let initial:string
  export let detail:string
  export let create:()=>void
  let details:Review|null=null, busy=false, error=''
  $: options=quizzes.filter(q=>q.status!=='draft')
  $: quiz=options.find(q=>q.id===initial)??options[0]
  $: active=quiz?group.members(quiz):[]
  $: ids=[...new Set([...active,...(quiz?.attempts.map(a=>a.student)??[]),...Object.keys(quiz?.threads??{})])]
  $: rows=ids.map(name=>{
    const all=quiz?.attempts.filter(a=>a.student===name)??[]
    return {name,all,marks:all.filter(a=>a.submitted),score:best(all),ongoing:all.some(a=>!a.submitted)}
  })
  $: done=rows.filter(row=>active.includes(row.name)&&row.score!==null)
  $: mean=done.length?Math.round(done.reduce((s,r)=>s+r.score!,0)/done.length):'—'
  onMount(()=>{if(quiz && detail)void show(quiz.id,detail)})
  async function show(id:string,attempt:string){
    error='';busy=true
    try{details=await getReview(id,attempt);window.scrollTo(0,0)}
    catch(e){error=readable(e)}
    finally{busy=false}
  }
  function timing(mark?:Mark){
    return !mark?.submitted?'':mark.late?'Terlambat':'Tepat waktu'
  }
  function csv(){
    const content=[
      ['Siswa','Percobaan 1','Percobaan 2','Terbaik','Status 1','Status 2','Nilai asli 1','Nilai asli 2'],
      ...rows.map(r=>[group.label(r.name),r.marks[0]?.score,r.marks[1]?.score,r.score,
        timing(r.marks[0]),timing(r.marks[1]),r.marks[0]?.rawScore??r.marks[0]?.score,r.marks[1]?.rawScore??r.marks[1]?.score])
    ].map(r=>r.join(',')).join('\r\n')
    const anchor=document.createElement('a')
    anchor.href=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/csv;charset=utf-8'}))
    anchor.download='Nilai-'+quiz?.title.replace(/[^A-Za-z0-9-]/g,'_')+'.csv'
    anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)
  }
</script>
{#if details && quiz}
  <a class="text-btn back" href={resultsPath(quiz.id)}><Icon icon={ArrowLeft} size={17}/> Kembali ke hasil</a>
  <div class="page-title">
    <div><h1>{group.label(details.student)} · Percobaan {details.number}</h1>
      <p>{details.title} · Versi {details.edition??1} · {timing(details)} · {dueText(details.submitted!)}</p>
    </div>
    <div class="class-pill">{details.correct}/{details.rows.length} benar · Nilai {details.score}</div>
  </div>
  {#if details.late}
    <p class="late-grade">Nilai asli {details.rawScore} · Batas susulan {lateCap} · Nilai akhir {details.score}</p>
  {/if}
  <section class="panel sheet">
    <table>
      <thead><tr><th>No.</th><th>Soal</th><th>Jawaban siswa</th><th>Kunci</th><th>Hasil</th></tr></thead>
      <tbody>
        {#each details.rows as item,i}
          {@const correct=item.answer===item.key}
          <tr><td>{i+1}</td><td><b>{item.a} × {item.b}</b></td><td>{item.answer}</td><td>{item.key}</td>
            <td><span class={'tag '+(correct?'Mudah':'Sulit')}><Icon icon={correct?Check:X} size={14}/>{correct?'Benar':'Salah'}</span></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
{:else if detail && busy}
  <div class="panel empty"><div class="spin"></div><p>Memuat pembahasan…</p></div>
{:else}
  <div class="page-title">
    <div><h1>Hasil Kuis</h1><p>Pilih nilai percobaan untuk melihat jawaban dan kunci.</p></div>
    {#if quiz}<button class="btn secondary" on:click={csv}><Icon icon={Download} size={16}/> Unduh CSV</button>{/if}
  </div>
  {#if quiz}
    <div class="panel segment">
      <div class="field-line"><label for="quiz">Pilih kuis</label><span class={'tag '+quiz.status}>{quiz.makeupOpen?'Susulan':statusText[quiz.status]}</span></div>
      <select id="quiz" value={quiz.id} disabled={busy} on:change={e=>location.hash=resultsPath(e.currentTarget.value)}>
        {#each options as q}<option value={q.id}>{q.title} · {q.size} soal · Dibuat {dateText(q.created)}</option>{/each}
      </select>
      <p class="hint">Tenggat · {dueText(quiz.dueAt)}{#if quiz.makeup} · Susulan {quiz.makeupOpen?'sampai':'berakhir'} {dueText(quiz.makeup.stoppedAt??quiz.makeup.until)}{/if}</p>
      <div class="scores">
        <div><small>Mengumpulkan</small><strong>{active.length?done.length+'/'+active.length:'—'}</strong></div>
        <div><small>Rata-rata terbaik</small><strong>{mean}</strong></div>
        <div><small>Nilai tertinggi</small><strong>{done.length?Math.max(...done.map(r=>r.score!)):'—'}</strong></div>
      </div>
    </div>
    <div class="panel segment">
      <div class="spread"><h2>Hasil per siswa</h2><a class="text-btn" href={monitorPath(quiz.id)}><Icon icon={ListChecks} size={17}/> Monitoring</a></div>
      <p class="hint"><Icon icon={LockKeyhole} size={15}/> Pembahasan terbuka per percobaan sesudah dikumpulkan.</p>
      {#if rows.length>active.length}<p class="hint">Nilai arsip tetap bisa dilihat dan tidak masuk ringkasan kelas.</p>{/if}
      {#if error}<p role="alert" class="error">{error}</p>{/if}
      {#each rows as row}
        <div class="learner report">
          <PupilAvatar {group} id={row.name}/>
          <div class="grow"><strong>{group.label(row.name)}</strong><small>{active.includes(row.name)?'':'Arsip · '}{row.marks.length?timing(row.marks[0]):quiz.status==='closed'?'Terlewat':row.ongoing?'Sedang mengerjakan':quiz.makeupOpen?'Bisa ikut susulan':'Belum mulai'}</small></div>
          {#if row.marks.length}
            <div class="grades">{#each row.marks as m}
              <button class="btn secondary" disabled={busy} aria-label={group.label(row.name)+' percobaan '+m.number+', nilai '+m.score} on:click={()=>location.hash=resultsPath(quiz!.id,m.id)}>
                {m.late?'Susulan':'Ke-'+m.number} · {m.score}{#if (quiz.edition??1)>1} · v{m.edition??1}{/if}<Icon icon={ChevronRight} size={14}/>
              </button>
            {/each}</div>
          {/if}
          <div class="right"><strong>{row.score??'—'}</strong><small>Terbaik</small></div>
        </div>
        {#if !active.includes(row.name) && quiz.threads?.[row.name]?.messages.length}
          <details class="history">
            <summary>Riwayat pesan · {group.label(row.name)}</summary>
            {#each quiz.threads[row.name]!.messages as m}
              <p><b>{m.from==='student'?'Siswa':'Guru'} · {dateText(m.at)}</b> {m.text}</p>
            {/each}
          </details>
        {/if}
      {:else}
        <p class="hint">Belum ada peserta untuk kuis ini.</p>
      {/each}
    </div>
  {:else}
    <section class="panel empty"><Icon icon={Inbox} size={42}/><h2>Belum ada kuis yang dibagikan</h2><p>Bagikan kuis pertama untuk mulai memantau kelasmu.</p>
      <button class="btn primary" on:click={create}>Deploy Kuis</button></section>
  {/if}
{/if}

<style>
  .late-grade{background:#fff1d7;margin-bottom:15px;color:#825111;font-weight:700;padding:13px 17px;border-radius:12px}
  .history{padding:10px 0;font-size:14px;overflow-wrap:anywhere}
  .history summary{color:var(--accent);cursor:pointer;font-weight:700}
</style>
