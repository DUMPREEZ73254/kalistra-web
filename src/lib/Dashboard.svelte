<script lang="ts">
  import { Plus, ArrowUpRight, ChevronRight, Send, FilePenLine, UsersRound, ChartNoAxesColumn, Layers, ArrowRight, ClipboardList, CalendarDays } from 'lucide'
  import { roster, best, type Summary } from '../../backend/quiz'
  import { resultsPath, editorPath, listPath } from './navigation'
  import { statusText, dueText } from './api'
  import Icon from './Icon.svelte'
  import SchoolFriends from './SchoolFriends.svelte'
  import Art from './Art.svelte'
  export let name:string
  export let quizzes:Summary[]
  const today=new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
  $: active=quizzes.filter(q=>q.status==='active')
  $: drafts=quizzes.filter(q=>q.status==='draft')
  $: published=quizzes.filter(q=>q.status!=='draft')
  $: scores=published.flatMap(q=>roster.map(student=>best(q.attempts.filter(a=>a.student===student)))).filter((n):n is number=>n!==null)
  $: mean=scores.length?Math.round(scores.reduce((s,n)=>s+n,0)/scores.length):'—'
  $: recent=[...quizzes].sort((a,b)=>Date.parse(b.correctedAt??b.created)-Date.parse(a.correctedAt??a.created)).slice(0,4)
  $: progress=roster.map(student=>({student,count:active.filter(q=>q.attempts.some(a=>a.student===student&&a.submitted)).length}))
  $: stats=[
    {name:'Kuis aktif',value:active.length,icon:Send,link:listPath('active'),tone:'violet'},
    {name:'Draf kuis',value:drafts.length,icon:FilePenLine,link:listPath('draft'),tone:'gold'},
    {name:'Siswa',value:roster.length,icon:UsersRound,link:'#/siswa',tone:'teal'},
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
  <div class="overview-columns">
    <section class="panel activity">
      <div class="spread"><h2><Icon icon={Layers} size={19}/>Kuis terbaru</h2><a href="#/kuis" class="text-btn">Lihat semua <Icon icon={ArrowRight} size={15}/></a></div>
      {#if recent.length}
        {#each recent as q (q.id)}
          {@const completed=new Set(q.attempts.filter(a=>a.submitted).map(a=>a.student)).size}
          <a class="recent-row" href={q.status==='draft'?editorPath(q):resultsPath(q.id)}>
            <div class={'mini-book '+q.status}><Icon icon={q.status==='draft'?FilePenLine:ClipboardList} size={19}/></div>
            <div class="grow">
              <b>{q.title}</b>
              <small>{q.size} soal · {q.status==='draft'?'Lanjutkan draf':completed+'/5 mengumpulkan'}</small>
              {#if q.dueAt}<small>Tenggat · {dueText(q.dueAt)}</small>{/if}
            </div>
            <span class={'tag '+q.status}>{statusText[q.status]}</span>
            <Icon icon={ChevronRight} size={16}/>
          </a>
        {/each}
      {:else}
        <div class="first-quiz">
          <Art/>
          <h3>Belum ada kuis</h3>
          <p>Buat kuis pertama untuk lima siswa di kelas ini.</p>
          <a class="text-btn" href="#/deploy"><Icon icon={Plus} size={16}/> Buat kuis pertama</a>
        </div>
      {/if}
    </section>
    <section class="panel activity progress-list">
      <div class="spread"><h2><Icon icon={UsersRound} size={20}/>Progres siswa</h2><a class="text-btn" href="#/siswa">Lihat siswa <Icon icon={ArrowRight} size={15}/></a></div>
      <small>{active.length?'Kuis aktif yang sudah dikumpulkan':'Belum ada kuis aktif'}</small>
      {#each progress as row,i}
        <a href="#/siswa" class="student-progress">
          <div class={'avatar tint'+i}>{row.student[0]?.toUpperCase()}</div>
          <div class="grow">
            <div class="spread"><b>{row.student}</b><small>{active.length?row.count+'/'+active.length:'—'}</small></div>
            <div class="track"><i style:width={(active.length?100*row.count/active.length:0)+'%'}></i></div>
          </div>
        </a>
      {/each}
    </section>
  </div>
</div>
