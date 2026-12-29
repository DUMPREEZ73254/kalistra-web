<script lang="ts">
  import { onDestroy } from 'svelte'
  import { ArrowRight, ArrowRightLeft, BookOpen, CalendarClock, ChartColumn, Check, ChevronDown, ChevronRight, CircleCheck, Clock3, House, LogOut, Medal, NotebookPen, Play, RefreshCw, RotateCcw, Sparkles, Star, Target, Trophy, UserRound } from 'lucide'
  import { mascots as animals, mascotFor } from '../../backend/mascot'
  import { best, canStart, deadlineFor, lateCap, composition, type Command, type Summary } from '../../backend/quiz'
  import { type Home, readable, dueText, remaining } from './api'
  import { schedule, closingTime, missed, period } from './schedule'
  import Brand from './Brand.svelte'
  import Icon from './Icon.svelte'
  import Buddy from './Buddy.svelte'
  import StudentReview from './StudentReview.svelte'
  import Sky from './Sky.svelte'
  import Messages from './Messages.svelte'
  import type { MailCommand } from '../../backend/mail'
  import { MessageCircle } from 'lucide'
  export let deliver:(cmd:MailCommand)=>Promise<void>
  let messages:Messages

  export let home:Home
  export let page:string
  export let now:number
  export let busy:boolean
  export let error:string
  export let local:boolean
  export let refreshing:boolean
  export let refresh:()=>Promise<void>
  export let send:(cmd:Command)=>Promise<void>
  export let leave:()=>Promise<void>
  export let demoSwitch:()=>void
  const nav=[
    {id:'beranda',label:'Beranda',icon:House},
    {id:'kuis',label:'Kuis Saya',icon:BookOpen},
    {id:'nilai',label:'Nilai Saya',icon:ChartColumn},
    {id:'profil',label:'Profilku',icon:UserRound}
  ]
  export let chooseMascot:(pick:number)=>Promise<void>
  const studentId=home.studentId??home.name
  let saving=false, choiceError='', chosen=-1
  $: pick=mascotFor(home)
  let tab='Semua',happy=false,cheer=0,selectedSticker=-1
  let timer:ReturnType<typeof setTimeout>
  const cheers=['Hebat! Teruslah berlatih, ya!','Baca soalnya pelan-pelan, ya.','Kamu pasti bisa!','Yuk, periksa jawaban sebelum dikirim!']
  function greet(){
    clearTimeout(timer);happy=true;cheer=(cheer+1)%cheers.length
    timer=setTimeout(()=>happy=false,2600)
  }
  onDestroy(()=>clearTimeout(timer))
  async function choose(value:number){
    if(busy||saving)return
    choiceError=''
    saving=true
    try{
      await chooseMascot(value)
      chosen=value
      greet()
    }catch(e){choiceError=readable(e)}
    finally{saving=false}
  }
  const done=(q:Summary)=>q.attempts.filter(a=>a.submitted)
  const ongoing=(q:Summary)=>q.attempts.find(a=>!a.submitted)
  const label=(q:Summary)=>q.makeupOpen?(ongoing(q)?'Lanjutkan susulan':'Mulai susulan'):ongoing(q)?'Lanjutkan kuis':done(q).length?'Coba lagi':'Mulai kuis'
  function begin(q:Summary){
    void send({op:'begin',id:q.id,expected:q.attempts.length,edition:q.edition??1})
  }
  $: ({all,open,finished,due,tabs:filterTabs}=schedule(home.quizzes,now))
  $: scores=finished.map(q=>best(q.attempts)!)
  $: average=scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):null
  $: top=scores.length?Math.max(...scores):null
  $: next=due.find(q=>ongoing(q))??open[0]
  $: overview=page==='beranda'
  $: list=overview?all:filterTabs.find(t=>t.text===tab)?.items??all
  $: missing=all.filter(missed)
  const copy:Record<string,string>={
    'Hari ini':'Tidak ada kuis yang tenggatnya hari ini.',
    'Mendatang':'Belum ada kuis dengan tenggat setelah hari ini.',
    'Terlewat':'Tidak ada kuis yang terlewat.',
    'Susulan':'Belum ada susulan yang bisa kamu kerjakan.',
    'Bisa dikerjakan':'Tidak ada kuis yang bisa dikerjakan sekarang.',
    'Sudah dikirim':'Kamu belum mengirim jawaban.',
    'Ditutup':'Belum ada kuis yang ditutup.'
  }
  $: rewards=[
    {title:'Langkah awal',icon:Star,won:finished.length>=1,hint:'Kumpulkan satu kuis.'},
    {title:'Rajin belajar',icon:BookOpen,won:finished.length>=3,hint:'Kumpulkan tiga kuis berbeda.'},
    {title:'Jago berhitung',icon:Medal,won:top!==null&&top>=80,hint:'Raih nilai 80 atau lebih.'},
    {title:'Sempurna',icon:Trophy,won:top===100,hint:'Jawab semua soal dengan benar dalam satu kuis.'}
  ]
  $: rewardCount=rewards.filter(r=>r.won).length
</script>

{#snippet stickerShelf()}
  <section class="kid-panel stickers">
    <div class="kid-heading"><h2><Icon icon={Sparkles} size={21}/> Stikerku</h2><b>{rewardCount}/4</b></div>
    <div class="stickers-row">
      {#each rewards as badge,i}
        <button class={'sticker sticker-'+i} class:earned={badge.won} class:picked={selectedSticker===i} aria-pressed={selectedSticker===i}
          aria-label={badge.title+(badge.won?', sudah didapat':', belum didapat')} on:click={()=>selectedSticker=selectedSticker===i?-1:i}>
          <Icon icon={badge.icon} size={26} weight={2.4}/>
          {#if badge.won}<span><Icon icon={Check} size={11} weight={3}/></span>{/if}
        </button>
      {/each}
    </div>
    <div aria-live="polite" class="sticker-tip">
      {#if rewards[selectedSticker]}
        {@const badge=rewards[selectedSticker]!}
        <b>{badge.title}</b><p>{badge.won?'Hore! Kamu sudah punya stiker ini.':'Cara mendapatkannya'} {badge.won?'':badge.hint}</p>
      {:else}
        <p>Ketuk stiker untuk tahu cara mendapatkannya.</p>
      {/if}
    </div>
  </section>
{/snippet}

{#snippet profile()}
  <section class="kid-panel mini-profile">
    <div class="kid-heading"><h2>Profilku</h2>{#if overview}<a class="kid-link" href="#/siswa/profil">Lihat profil <Icon icon={ChevronRight} size={15}/></a>{/if}</div>
    <div class="who"><div class="kid-avatar"><Buddy {pick} {happy}/></div><div><h3>{home.name}</h3><p>Kelas 3 SD · Matematika</p></div></div>
    <div class="profile-stats">
      <a href="#/siswa/kuis" on:click={()=>tab='Bisa dikerjakan'}><Icon icon={NotebookPen} size={19}/><b>{due.length}</b><span>Belum dikirim</span></a>
      <a href="#/siswa/nilai"><Icon icon={CircleCheck} size={19}/><b>{finished.length}</b><span>Terkumpul</span></a>
      <a href="#/siswa/nilai"><Icon icon={Star} size={19}/><b>{top??'–'}</b><span>Nilai terbaik</span></a>
    </div>
  </section>
{/snippet}

{#snippet assignment(q:Summary)}
  {@const marks=done(q)}
  {@const progress=ongoing(q)}
  {@const level=composition(q.packs,q.size).level}
  {@const score=best(marks)}
  {@const closedNow=q.status==='closed'}
  {@const when=period(q,now)}
  {@const late=marks.find(m=>m.late)}
  <article class="kid-panel lesson" class:quiet={closedNow} class:makeup={q.makeupOpen}>
    <div class={'lesson-symbol tone'+(q.packs[0]!%4)} aria-hidden="true">×{q.packs.length===1?q.packs[0]:'?'}</div>
    <div class="lesson-copy">
      <div class="lesson-tags">
        <span class={'tag '+level}>{level}</span>
        {#if q.makeupOpen}<span class="tag makeup-tag">Susulan</span>{/if}
        {#if late}<span class="tag makeup-tag">Terlambat</span>
        {:else if marks.length}<span class="tag Mudah">Sudah dikirim</span>
        {:else if progress && !closedNow}<span class="tag neutral">Sedang dikerjakan</span>{/if}
      </div>
      <h3>{q.title}</h3>
      <p>{progress?.size??q.size} soal · {q.packs.map(n=>'×'+n).join(', ')}</p>
      <p class="lesson-due"><Icon icon={CalendarClock} size={15}/>
        {#if late}Dikirim {dueText(late.submitted!)}
        {:else if closedNow}Ditutup {dueText(closingTime(q))}
        {:else}{q.makeupOpen?'Susulan sampai':'Kirim sebelum'} {dueText(deadlineFor(q))}{/if}
      </p>
      {#if q.beforeJoin}
        <p class="archive-note">Kuis ditutup sebelum kamu bergabung. Kamu tidak perlu mengerjakannya.</p>
      {:else if q.makeupOpen}
        <p class="makeup-note">Kamu boleh mengirim sekali. Nilai paling tinggi {lateCap}.</p>
        <small>Tenggat awal · {dueText(q.dueAt)}</small>
      {:else if missed(q)}
        <p>Kamu belum mengirim jawaban. Tanyakan kepada guru apakah kamu bisa ikut susulan.</p>
      {:else if late}
        <p>Jawaban susulan sudah diterima. Nilai paling tinggi {lateCap}.</p>
      {/if}
      {#if q.note}<p class="teacher-note"><b>Pesan guru</b> {q.note}</p>{/if}
      {#if !q.beforeJoin}
        <button class="kid-link ask-teacher" disabled={busy} on:click={()=>messages.open(q,[studentId])}>
          <Icon icon={MessageCircle} size={16}/>{q.threads?.[studentId]?.messages.length?'Pesan dengan guru':'Hubungi guru'}
        </button>
      {/if}
      {#if !closedNow && progress && (progress.edition??1)!==(q.edition??1)}<p>Kamu melanjutkan versi {progress.edition??1} dengan {progress.size} soal.</p>{/if}
    </div>
    <div class="lesson-action">
      <span class="date-badge" class:today={when==='Hari ini'} class:future={when==='Mendatang'} class:overdue={when==='Terlewat'}>
        <Icon icon={when==='Hari ini'?Clock3:when==='Terlewat'?CalendarClock:closedNow?BookOpen:CalendarClock} size={15}/>{when}
      </span>
      {#if score!==null}<a href="#/siswa/nilai" class="kid-link">Nilai terbaik {score}<Icon icon={ChevronRight} size={14}/></a>{/if}
      {#if canStart(q)}
        <button class="kid-btn" disabled={busy} on:click={()=>begin(q)}>{busy?'Membuka…':label(q)}<Icon icon={marks.length&&!progress?RotateCcw:ArrowRight} size={17}/></button>
        {#if !q.makeupOpen}<small>{q.limit-marks.length} kesempatan tersisa</small>{/if}
      {:else if q.beforeJoin}
        <small>Sebelum kamu bergabung</small>
      {:else if !closedNow}
        <strong>Sudah selesai</strong>
      {:else if missed(q)}
        <small>Belum dikirim</small>
      {/if}
    </div>
  </article>
{/snippet}

<div class="kid">
  <header class="kid-header">
    <div class="kid-toolbar">
      <Brand/>
      <nav class="kid-nav" aria-label="Menu siswa">
        {#each nav as item}
          <a href={'#/siswa/'+item.id} aria-current={page===item.id?'page':undefined} on:click={()=>tab='Semua'}><Icon icon={item.icon} size={19} weight={2.3}/>{item.label}</a>
        {/each}
      </nav>
      <div class="kid-actions">
        <Messages bind:this={messages} quizzes={all} student={studentId} {busy} {deliver} {begin}/>
        <button aria-label="Perbarui kuis" class="kid-icon" on:click={refresh} disabled={busy||refreshing}><span class:turning={refreshing}><Icon icon={RefreshCw} size={18}/></span></button>
        <button class="kid-icon" on:click={leave} disabled={busy}><Icon icon={LogOut} size={17}/> Keluar</button>
      </div>
    </div>
  </header>
  <main class="kid-main">
    {#if local}<div class="kid-demo"><span>Kelas demo · Data di browser ini</span><button disabled={busy} on:click={demoSwitch}><Icon icon={ArrowRightLeft} size={15}/> Kembali ke guru</button></div>{/if}
    {#if error}<div class="error" role="alert">{error} <button class="text-btn" on:click={refresh}>Muat ulang</button></div>{/if}
    {#if overview}
      <div class="kid-grid">
        <section class="kid-welcome">
          <div class="hello-copy">
            <span class="kid-label"><Icon icon={Star} size={15} weight={2.5}/> KELAS PERKALIAN</span>
            <h1>Halo, {home.name}!</h1>
            <p aria-live="polite">{happy?cheers[cheer]:next?.makeupOpen?'Ada susulan untukmu. Kirim sekali, nilai paling tinggi '+lateCap+'.':due.length?'Ada '+due.length+' kuis menunggumu. Ayo kita coba!':next?'Masih ada kesempatan untuk berlatih lagi.':finished.length?'Kerja bagus! Yuk, lihat hasil belajarmu.':'Siap belajar perkalian hari ini?'}</p>
            {#if next}
              <button class="kid-btn sunshine" disabled={busy} on:click={()=>begin(next)}><Icon icon={Play} size={17} weight={2.6}/>{next.makeupOpen?label(next):ongoing(next)?'Lanjutkan':done(next).length?'Latihan lagi':'Mulai belajar'}</button>
            {:else}
              <a class="kid-btn sunshine" href={finished.length?'#/siswa/nilai':'#/siswa/kuis'}>{finished.length?'Lihat nilai':'Lihat kuis'}<Icon icon={ArrowRight} size={18}/></a>
            {/if}
          </div>
          <button class="sky-button" on:click={greet} aria-label={'Sapa teman belajar '+animals[pick]} title="Ketuk aku!"><Sky {pick} {happy}/></button>
        </section>
        {@render profile()}
      </div>
    {/if}
    {#if overview||page==='kuis'}
      <div class="kid-grid below" class:full-list={!overview}>
        <section class="learning">
          {#if overview}
            <div class="kid-heading"><h2><Icon icon={BookOpen}/> Kuis untukmu</h2><a class="kid-link" on:click={()=>tab='Semua'} href="#/siswa/kuis">Lihat semua ({all.length}) <Icon icon={ArrowRight} size={16}/></a></div>
            {#if missing.length}
              <a class="missed-link" href="#/siswa/kuis" on:click={()=>tab='Terlewat'}><Icon icon={CalendarClock} size={17}/>{missing.length} kuis terlewat <Icon icon={ArrowRight} size={15}/></a>
            {/if}
          {:else}
            <h1>Kuis Saya</h1>
            <p>Lihat kapan kuismu harus dikirim. Kuis mendatang bisa kamu mulai dari sekarang.</p>
            <div class="kid-tabs" role="group" aria-label="Saring kuis">{#each filterTabs as t}<button aria-pressed={tab===t.text} on:click={()=>tab=t.text}>{t.text} <span>{t.items.length}</span></button>{/each}</div>
          {/if}
          {#if !list.length}
            <div class="kid-panel kid-empty">
              <Icon icon={all.length?CircleCheck:BookOpen} size={35}/>
              <h3>{all.length?copy[tab]:'Belum ada kuis di sini'}</h3>
              <p>{all.length?'Pilih Semua untuk melihat daftar lengkap.':'Kuis dari gurumu akan muncul di sini.'}</p>
              {#if all.length}<a href="#/siswa/kuis" class="kid-link" on:click={()=>tab='Semua'}>Lihat semua kuis <Icon icon={ArrowRight} size={16}/></a>
              {:else}<button class="kid-link" disabled={refreshing} on:click={refresh}><Icon icon={RefreshCw} size={16}/> Cek lagi</button>{/if}
            </div>
          {/if}
          {#each list as q (q.id)}{@render assignment(q)}{/each}
        </section>
        {#if overview}
          <aside class="kid-side">
            {@render stickerShelf()}
            {#if due.length}
              {@const nearest=due[0]!}
              <section class="kid-panel reminder"><h3><Icon icon={Clock3} size={18}/> Paling dekat</h3><b>{nearest.title}</b>
                <p>{dueText(deadlineFor(nearest))}</p>
                <span>Sisa {remaining(deadlineFor(nearest),now)}</span>
              </section>
            {/if}
          </aside>
        {/if}
      </div>
    {:else if page==='nilai'}
      <h1>Nilai Saya</h1>
      <p>Nilai terbaikmu yang dihitung. Ketuk judul kuis, lalu pilih <b>Lihat jawaban</b>.</p>
      <div class="kid-results">
        <div><Icon icon={CircleCheck}/><span>Kuis terkumpul</span><strong>{finished.length}</strong></div>
        <div><Icon icon={Target}/><span>Rata-rata</span><strong>{average??'–'}</strong></div>
        <div><Icon icon={Trophy}/><span>Nilai terbaik</span><strong>{top??'–'}</strong></div>
      </div>
      {#if !finished.length}
        <section class="kid-panel kid-empty"><Icon icon={Star} size={38}/><h3>Nilai pertamamu menunggu!</h3><p>Kumpulkan kuis dari gurumu untuk melihat hasilnya.</p>
          <a class="kid-btn" href="#/siswa/kuis">Lihat kuis <Icon icon={ArrowRight} size={18}/></a>
        </section>
      {/if}
      {#each finished as q (q.id)}
        <details class="kid-panel kid-mark">
          <summary><Icon icon={Medal} size={25}/><div class="grow"><h3>{q.title}</h3><small>{done(q).length} dari {q.limit} percobaan dikirim</small></div><b>{best(q.attempts)}</b><Icon icon={ChevronDown}/></summary>
          {#each done(q) as a (a.id)}
            <div class="kid-attempt"><div class="attempt-info"><b>Percobaan {a.number} · {a.correct} dari {a.size??q.size} benar</b>
              <small>{a.late?'Terlambat':'Tepat waktu'} · {dueText(a.submitted!)} · Versi {a.edition??1}</small>
              {#if a.late}<small>Nilai asli {a.rawScore} · Maksimal {lateCap} untuk susulan</small>{/if}</div>
              <b>Nilai {a.score}</b>
              <StudentReview quizId={q.id} attemptId={a.id} {pick}/>
            </div>
          {/each}
          {#if canStart(q)}<button class="kid-link" disabled={busy} on:click={()=>begin(q)}>{label(q)} <Icon icon={ArrowRight} size={16}/></button>{/if}
        </details>
      {/each}
    {:else if page==='profil'}
      <div class="kid-grid profile-screen">
        <div class="kid-panel picker">
          <h1>Teman belajarku</h1><p>Pilih hewan favoritmu. Ia akan muncul di Beranda dan kartu siswamu.</p>
          <div class="animal-row">
            {#each animals as animal,i}
              <button disabled={busy||saving} on:click={()=>choose(i)} aria-pressed={pick===i}>
                <Buddy pick={i} happy={pick===i}/>
                {animal}
                {#if pick===i}<span><Icon icon={Check} size={14}/></span>{/if}
              </button>
            {/each}
          </div>
          <p class="picker-hint" aria-live="polite">
            {#if saving}Menyimpan pilihanmu…
            {:else if choiceError}{choiceError}
            {:else if local}{animals[pick]} dipilih. Kelas demo menyimpan pilihan di browser ini.
            {:else if chosen===pick||home.hasChoice}{animals[pick]} dipilih! Gurumu juga bisa melihatnya.
            {:else}{animals[pick]} adalah teman pertamamu. Kamu boleh menggantinya kapan saja.{/if}
          </p>
          <a href="#/siswa/beranda" class="kid-btn">Kembali ke Beranda <Icon icon={ArrowRight} size={16}/></a>
        </div>
        <div class="kid-side">{@render profile()}{@render stickerShelf()}</div>
      </div>
    {/if}
  </main>
</div>
