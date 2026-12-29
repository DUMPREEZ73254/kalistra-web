<script lang="ts">
  import { Plus, ArrowUpRight, ChevronRight, Send, FilePenLine, UsersRound, ChartNoAxesColumn, Layers, ArrowRight, ClipboardList, CalendarDays } from 'lucide'
  import { deadlineFor, best, type Summary } from '../../backend/quiz'
  import { resultsPath, editorPath, listPath, monitorPath } from './navigation'
  import { classActivity } from './monitor'
  import { BellRing, CircleCheck } from 'lucide'
  import { statusText, dueText } from './api'
  import Icon from './Icon.svelte'
  import PupilAvatar from './PupilAvatar.svelte'
  import SchoolFriends from './SchoolFriends.svelte'
  import Art from './Art.svelte'
  export let name:string
  import type { Directory } from './directory'
  export let group:Directory
  export let quizzes:Summary[]
  const today=new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
  $: active=quizzes.filter(q=>q.status==='active')
  $: drafts=quizzes.filter(q=>q.status==='draft')
  $: published=quizzes.filter(q=>q.status!=='draft')
  $: scores=published.flatMap(q=>group.members(q).map(student=>best(q.attempts.filter(a=>a.student===student)))).filter((n):n is number=>n!==null)
  $: mean=scores.length?Math.round(scores.reduce((s,n)=>s+n,0)/scores.length):'—'
  $: recent=[...quizzes].sort((a,b)=>Date.parse(b.correctedAt??b.created)-Date.parse(a.correctedAt??a.created)).slice(0,4)
  $: tracked=classActivity(published,group)
  $: progress=group.ids.map(student=>{
    const missing=tracked.filter(item=>item.missing.some(r=>r.name===student))
    const incoming=tracked.filter(item=>item.unread.some(r=>r.name===student))
    const total=tracked.filter(item=>item.rows.some(r=>r.name===student)).length
    return {student,total,count:total-missing.length,missing,incoming}
  })
  $: waiting=progress.filter(row=>row.missing.length)
  $: missingCount=tracked.filter(item=>item.missing.length).length
  $: incomingCount=tracked.reduce((n,item)=>n+item.unread.length,0)
  $: focus=tracked.find(item=>item.unread.length)??tracked.find(item=>item.missing.length)
  $: stats=[
    {name:'Kuis aktif',value:active.length,icon:Send,link:listPath('active'),tone:'violet'},
    {name:'Draf kuis',value:drafts.length,icon:FilePenLine,link:listPath('draft'),tone:'gold'},
    {name:'Siswa',value:group.ids.length,icon:UsersRound,link:'#/siswa',tone:'teal'},
    {name:'Rata-rata nilai',value:mean,icon:ChartNoAxesColumn,link:'#/hasil',tone:'blue'}
  ]
</script>

<div class="overview">
  <div class="greeting">
    <div class="welcome-copy">
      <span class="today"><Icon icon={CalendarDays} size={16}/>{today}</span>
      <h1>Halo, {name}!</h1>
      <p>{active.length?active.length+' kuis aktif di kelas perkalian.':drafts.length?'Ada '+drafts.length+' draf yang bisa dilanjutkan.':'Siap membagikan kuis perkalian hari ini?'}</p>
      <a href="#/deploy" class="btn add-quiz"><Icon icon={Plus} size={19} weight={2.6}/> Buat kuis</a>
    </div>
    <div class="banner-art"><SchoolFriends compact/></div>
  </div>
  <div class="stats-grid">
    {#each stats as stat}
      <a href={stat.link} class="panel stat" title={stat.tone==='blue'?'Rata-rata nilai terbaik per siswa dan kuis yang sudah dikumpulkan':stat.name}>
        <div class={'metric-icon '+stat.tone}><Icon icon={stat.icon} size={21}/></div>
        <div><span>{stat.name}</span><b>{stat.value}</b></div>
        <Icon icon={ArrowUpRight} size={16}/>
      </a>
    {/each}
  </div>
  {#if focus}
    <a class="dashboard-watch" class:has-replies={incomingCount>0} href={monitorPath(focus.q.id)}>
      <span><Icon icon={BellRing} size={20}/></span>
      <div class="grow">
        <strong>{incomingCount?incomingCount+' percakapan dengan pesan baru':waiting.length+' siswa masih punya kuis yang belum dikumpulkan'}</strong>
        <small>{incomingCount?focus.unread.map(r=>group.label(r.name)).join(', ')+' · '+focus.q.title:waiting.map(r=>group.label(r.student)).join(', ')+' · '+missingCount+' kuis perlu dicek'}</small>
      </div>
      <b>Buka Monitoring <Icon icon={ArrowRight} size={16}/></b>
    </a>
  {/if}
  <div class="overview-columns">
    <section class="panel activity">
      <div class="spread"><h2><Icon icon={Layers} size={19}/>Kuis terbaru</h2><a href="#/kuis" class="text-btn">Lihat semua <Icon icon={ArrowRight} size={15}/></a></div>
      {#if recent.length}
        {#each recent as q (q.id)}
          {@const pupils=group.members(q)}
          {@const completed=new Set(q.attempts.filter(a=>a.submitted && pupils.includes(a.student)).map(a=>a.student)).size}
          <a class="recent-row" href={q.status==='draft'?editorPath(q):resultsPath(q.id)}>
            <div class={'mini-book '+q.status}><Icon icon={q.status==='draft'?FilePenLine:ClipboardList} size={19}/></div>
            <div class="grow">
              <b>{q.title}</b>
              <small>{q.size} soal · {q.status==='draft'?'Lanjutkan draf':pupils.length?completed+'/'+pupils.length+' mengumpulkan':'Tanpa peserta aktif'}</small>
              {#if q.dueAt}<small>{q.makeupOpen?'Susulan sampai':'Tenggat'} · {dueText(deadlineFor(q))}</small>{/if}
            </div>
            <span class={'tag '+q.status}>{q.makeupOpen?'Susulan':statusText[q.status]}</span>
            <Icon icon={ChevronRight} size={16}/>
          </a>
        {/each}
      {:else}
        <div class="first-quiz">
          <Art/>
          <h3>Belum ada kuis</h3>
          <p>Buat kuis pertama untuk kelas ini.</p>
          <a class="text-btn" href="#/deploy"><Icon icon={Plus} size={16}/> Buat kuis pertama</a>
        </div>
      {/if}
    </section>
    <section class="panel activity progress-list">
      <div class="spread"><h2><Icon icon={UsersRound} size={20}/>Progres siswa</h2><a class="text-btn" href="#/siswa">Lihat siswa <Icon icon={ArrowRight} size={15}/></a></div>
      <small>{published.length?'Semua kuis yang dibagikan, termasuk yang ditutup':'Belum ada kuis yang dibagikan'}</small>
      {#each progress as row}
        {@const target=row.incoming[0]??row.missing[0]}
        <a href={target?monitorPath(target.q.id):'#/siswa'} class="student-progress">
          <PupilAvatar {group} id={row.student}/>
          <div class="grow">
            <div class="spread"><b>{group.label(row.student)}</b><small>{row.total?row.count+'/'+row.total:'—'}</small></div>
            <div class="track"><i style:width={(row.total?100*row.count/row.total:0)+'%'}></i></div>
            {#if row.incoming.length}<small class="row-alert reply-alert">Pesan baru</small>
            {:else if row.missing.length}<small class="row-alert">{row.missing.length} kuis belum dikumpulkan</small>
            {:else if row.total}<small class="row-alert complete"><Icon icon={CircleCheck} size={13}/> Semua terkumpul</small>{/if}
          </div>
        </a>
      {:else}
        <div class="first-quiz">
          <Icon icon={UsersRound} size={36}/><h3>Siapa saja di kelasmu?</h3>
          <p>Cukup isi nama dan nomor absen. Kami siapkan akun untuk tiap siswa.</p>
          <a class="btn primary" href="#/siswa"><Icon icon={Plus} size={17}/> Tambah siswa</a>
        </div>
      {/each}
    </section>
  </div>
</div>
