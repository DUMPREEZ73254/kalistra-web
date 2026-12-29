<script lang="ts">
  import { onMount } from 'svelte'
  import { LayoutDashboard, Send, Layers, ChartColumn, UsersRound, LogOut, ArrowRightLeft, ChevronRight, RefreshCw, Check, X, School, Copy } from 'lucide'
  import { atTime, type Command, type Attempt, type Result, type Summary } from '../backend/quiz'
  import * as api from './lib/api'
  import Auth from './lib/Auth.svelte'
  import Students from './lib/Students.svelte'
  import { directory, type AccountChange } from './lib/directory'
  import Brand from './lib/Brand.svelte'
  import Icon from './lib/Icon.svelte'
  import Builder from './lib/Builder.svelte'
  import Collection from './lib/Collection.svelte'
  import Reports from './lib/Reports.svelte'
  import Work from './lib/Work.svelte'
  import { mascotFor } from '../backend/mascot'

  import Student from './lib/Student.svelte'
  import Dashboard from './lib/Dashboard.svelte'
  import { ListChecks } from 'lucide'
  import Monitor from './lib/Monitor.svelte'
  import Messages from './lib/Messages.svelte'
  import { teacherAlerts } from './lib/monitor'
  import type { MailCommand } from '../backend/mail'
  let messages:Messages
  import { teacherPage, breadcrumbs, editorPath, resultsPath, type Filter } from './lib/navigation'
  let filter:Filter='all',detail='',path='',undo=''
  let home:api.Home|null=null, starting=true, error='', notice='', busy=false, refreshing=false
  let page='build', localStudent=false, local=false, seed:Summary|null=null, copy=false
  let selected='', playing:Attempt|null=null, version=0, timer:ReturnType<typeof setTimeout>
  const tutor=[
    {id:'dashboard',text:'Dashboard',icon:LayoutDashboard,href:'#/dashboard'},
    {id:'build',text:'Deploy Kuis',icon:Send,href:'#/deploy'},
    {id:'list',text:'Kuis Saya',icon:Layers,href:'#/kuis'},
    {id:'monitor',text:'Monitoring',icon:ListChecks,href:'#/monitoring'},
    {id:'results',text:'Hasil Kuis',icon:ChartColumn,href:'#/hasil'},
    {id:'students',text:'Siswa',icon:UsersRound,href:'#/siswa'}
  ]
  let now=Date.now()
  const publicTitle=document.title
  const guide=document.getElementById('tentang-kalistra')
  const alternateEntry=['demo','siswa'].some(key=>new URLSearchParams(location.search).has(key))
  $: if(guide)guide.hidden=starting||!!home||localStudent
  $: view=home?{...home,quizzes:home.quizzes.map(q=>atTime(q,now))}:null
  $: teacher=home?.role==='teacher'
  $: activeTab=seed?'list':page
  $: availableWithTrash=view?.quizzes??[]
  $: available=availableWithTrash.filter(q=>!q.trashedAt)
  $: current=view?.quizzes.find(q=>q.id===selected)
  $: group=directory(home?.students??[],local,home?.demoPicks)
  $: crumbs=breadcrumbs(page,filter,seed,copy,page==='results'||page==='monitor'?current:undefined,detail,group.label)
  $: unread=teacher?teacherAlerts(available,group).incoming.length:0
  const link=window.location.origin+'/?siswa=1'
  async function changeAccount(change:AccountChange){
    if(busy||!home||!teacher||local)throw new Error('busy')
    busy=true
    const prior=version
    try{
      const result=await api.updateStudent(change)
      if(!home||version!==prior)throw new Error('session')
      version++
      const id='removed' in result?result.removed:result.student.id
      const entries=(home.students??[]).filter(s=>s.id!==id)
      if('student' in result)entries.push(result.student)
      home={...home,students:entries.sort((a,b)=>a.attendance_no-b.attendance_no)}
      if(change.op==='edit')notify('Data siswa diperbarui.')
      if(change.op==='remove')notify('Akun siswa dihapus dari kelas. Hasil kuis tetap tersimpan.')
      return result
    }finally{busy=false}
  }
  async function chooseMascot(pick:number){
    if(busy||home?.role!=='student')throw new Error('busy')
    const prior=version
    busy=true
    try{
      const result=await api.saveMascot(pick)
      if(!home||prior!==version)throw new Error('session')
      version++
      home={...home,mascot:result.mascot,hasChoice:true}
    }finally{busy=false}
  }
  async function purge(quiz:Summary){
    if(busy||home?.role!=='teacher'||!quiz.trashedAt)throw new Error('busy')
    const prior=version
    busy=true;error=''
    try{
      const {removed}=await api.purgeQuiz({id:quiz.id,trashedAt:quiz.trashedAt,confirm:true})
      if(!home||prior!==version||removed!==quiz.id)throw new Error('session')
      version++
      home={...home,quizzes:home.quizzes.filter(q=>q.id!==removed)}
      if(selected===removed)selected=''
      notify('Kuis dihapus permanen.')
    }finally{busy=false}
  }
  function notify(message:string,undoId=''){
    undo=undoId
    clearTimeout(timer);notice=message;timer=setTimeout(()=>notice='',undoId?9000:4800)
  }
  function route(where:string,id=''){
    page=where;error='';notice='';playing=null;seed=null;copy=false;selected=id
    window.scrollTo(0,0)
  }
  function syncPage(){
    if(!home)return
    path=location.hash
    if(home.role==='student'){
      const childPage=path.split('/')[2]??''
      route(['kuis','nilai','profil'].includes(childPage)?childPage:'beranda')
      return
    }
    const target=teacherPage(path,home.quizzes.map(q=>atTime(q,api.clock())))
    route(target.page,target.selected)
    filter=target.filter;seed=target.seed;copy=target.copy;detail=target.detail
  }
  function navigate(href:string,replace=false){
    if(location.hash!==href){
      if(replace)history.replaceState(null,'',href)
      else history.pushState(null,'',href)
    }
    syncPage()
  }
  function changePage(){
    if(api.invite() && !playing){
      version++;home=null;localStudent=false;starting=false;error=''
      return
    }
    if(!home||path===location.hash||playing)return
    localStudent=false;syncPage()
    if(page!=='build')void refresh()
  }
  async function ready(){
    starting=true;localStudent=false;home=null;error='';local=api.demo()
    const id=++version
    try{
      const next=await api.loadHome()
      if(id===version){
        now=api.clock();home=next
        if(next.role==='teacher')navigate(location.hash.startsWith('#/')&&!location.hash.startsWith('#/siswa/')?location.hash:'#/dashboard',true)
        else navigate(location.hash.startsWith('#/siswa/')?location.hash:'#/siswa/beranda',true)
      }
    }catch(e){if(id===version)error=api.readable(e)}
    finally{starting=false}
  }
  async function start(){
    try{
      const params=new URLSearchParams(location.search)
      if(params.get('demo')==='siswa'){
        api.chooseDemo();api.cleanUrl();await ready();localStudent=true
        return
      }
      if(params.get('siswa')==='1')return
      if(await api.restore()){api.cleanUrl();await ready()}
    }catch(e){error=api.readable(e)}
    finally{starting=false}
  }
  function expired(){
    version++;route('build');home=null;error='Sesi sudah berakhir. Silakan masuk kembali.'
  }
  async function leave(){
    if(busy)return
    busy=true
    const studentLogin=home?.role==='student' && !local
    try{await api.logout()}finally{
      busy=false;version++;home=null;localStudent=false
      history.replaceState(null,'',location.pathname+(studentLogin?'?siswa=1':''))
      route('build')
    }
  }
  async function refresh(){
    if(!home||busy||refreshing||localStudent)return
    const id=version
    refreshing=true
    try{const next=await api.loadHome();if(id===version){
      now=api.clock();home=next;error=''
      if(playing&&!next.quizzes.some(q=>q.id===selected)){
        navigate('#/siswa/kuis',true);error='Kuis ini sudah tidak tersedia.'
      }
    }}
    catch(e){if(id===version)error=api.readable(e)}
    finally{refreshing=false}
  }
  onMount(()=>{
    void start()
    const update=()=>{
      now=api.clock()
      if(!document.hidden && (page!=='build'||playing))void refresh()
    }
    const clockHandle=setInterval(()=>{now=api.clock()},1000)
    const handle=setInterval(()=>{if(!local)update()},22000)
    document.addEventListener('visibilitychange',update)
    window.addEventListener('storage',update)
    window.addEventListener('hashchange',changePage)
    window.addEventListener('focus',update)
    window.addEventListener('lms-expired',expired)
    return ()=>{clearInterval(clockHandle);document.removeEventListener('visibilitychange',update);window.removeEventListener('storage',update);window.removeEventListener('hashchange',changePage);clearTimeout(timer);clearInterval(handle);window.removeEventListener('focus',update);window.removeEventListener('lms-expired',expired)}
  })
  function adopt(result:Result){
    if(!home)return
    version++
    now=api.clock()
    const q=result.quiz
    home={...home,quizzes:home.quizzes.some(t=>t.id===q.id)?home.quizzes.map(t=>t.id===q.id?q:t):[q,...home.quizzes]}
  }
  async function deliver(cmd:MailCommand){
    if(busy)throw new Error('busy')
    const old=version
    busy=true
    try{
      const result=await api.command(cmd)
      if(old===version)adopt(result)
    }finally{busy=false}
  }
  async function send(cmd:Command){
    if(busy)return
    busy=true;error=''
    try{
      const res=await api.command(cmd)
      adopt(res)
      if(cmd.op==='begin' && res.attempt){
        route('list',cmd.id);playing=res.attempt
      }else if(cmd.op==='create'||cmd.op==='edit'){
        navigate('#/kuis',page==='build');selected=res.quiz.id;notify(cmd.publish?'Kuis aktif. '+(group.ids.length?'Dibagikan ke '+group.ids.length+' siswa.':'Tambahkan siswa di menu Siswa.'):'Draf kuis tersimpan.')
      }else if(cmd.op==='revise'){
        navigate('#/kuis',true);selected=res.quiz.id;notify('Ralat tersimpan. Percobaan yang sudah dimulai tetap memakai versi awalnya.')
      }else if(cmd.op==='makeup'){
        navigate('#/kuis/active');selected=res.quiz.id
        notify('Susulan dibuka sampai '+api.dueText(res.quiz.makeup?.until)+'.')
      }else if(cmd.op==='stopMakeup'){
        navigate('#/kuis/closed');selected=res.quiz.id;notify('Susulan ditutup. Nilai yang sudah masuk tetap tersimpan.')
      }else if(cmd.op==='extend'){
        navigate('#/kuis/active');selected=res.quiz.id;notify('Tenggat diperpanjang. Kuis sudah aktif.')
      }else if(cmd.op==='trash'){
        notify('Kuis dipindahkan ke Sampah.',cmd.id)
      }else if(cmd.op==='restore'){
        navigate('#/kuis');selected=res.quiz.id;notify('Kuis dan riwayat pengerjaan dipulihkan.')
      }else if(cmd.op==='open'||cmd.op==='close'){
        notify(cmd.op==='close'?'Kuis ditutup. Nilai tetap tersimpan.':'Kuis dibuka kembali.')
      }
    }catch(e){
      if(page==='build')throw e
      error=api.readable(e);window.scrollTo(0,0)
    }finally{busy=false}
  }
  function builder(q:Summary|null=null,duplicate=false){navigate(q?editorPath(q,duplicate):'#/deploy')}
  function demoSwitch(){
    if(teacher){localStudent=true;notice='';error='';window.scrollTo(0,0)}
    else {api.chooseDemo();history.replaceState(null,'',location.pathname);void ready()}
  }
  async function share(){
    try{await navigator.clipboard.writeText(link);notify('Tautan masuk siswa disalin.')}
    catch{navigate('#/siswa');notify('Buka tautan masuk siswa untuk menyalin alamatnya.')}
  }
</script>

<svelte:head>
  <title>{teacher&&!localStudent?(crumbs.at(-1)?.text??'Dashboard')+' · Kalistra':home?'Kalistra · Kelas Perkalian':publicTitle}</title>
  {#if home || localStudent || alternateEntry}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>

{#snippet trail()}
  <nav class="trail" aria-label="Jejak halaman">
    {#each crumbs as crumb,i}
      {#if i}<Icon icon={ChevronRight} size={14}/>{/if}
      {#if crumb.href}
        <a href={crumb.href} title={crumb.text}>{#if i===0}<Icon icon={School} size={18}/>{/if}<span>{crumb.text}</span></a>
      {:else}
        <strong aria-current="page" title={crumb.text}>{crumb.text}</strong>
      {/if}
    {/each}
  </nav>
{/snippet}

{#if starting}
  <div class="loading"><Brand/><div class="spin"></div><p>Membuka kelas…</p></div>
{:else if !home || localStudent}
  {#if error}<div class="auth-error error" role="alert">{error}
    <button class="text-btn" on:click={start}>Coba lagi</button><button class="text-btn" on:click={leave}>Keluar</button>
  </div>{/if}
  <Auth {ready} {localStudent} back={()=>localStudent=false}/>
{:else if playing && current}
  <Work name={home.name} pick={mascotFor(home)} {now} quiz={{...current,...playing.snapshot,limit:current.limit,dueAt:current.dueAt}} attempt={playing} finish={(result)=>{
    if(result)adopt(result)
    navigate('#/siswa/kuis',true)
    if(!result)void refresh()
  }}/>
{:else if !teacher && view}
  <Student {chooseMascot} home={view} {page} {now} {busy} {error} {local} {refreshing} {refresh} {send} {leave} {demoSwitch} {deliver}/>
{:else}
  <div class="layout">
    <aside class="rail">
      <Brand/>
      <div class="rail-caption">RUANG GURU</div>
      <nav aria-label="Menu utama">
          {#each tutor as item}
            <a href={item.href} class:active={activeTab===item.id} aria-current={activeTab===item.id?'page':undefined}
              on:click={e=>{if(busy)e.preventDefault()}}>
              <Icon icon={item.icon} size={19}/>{item.text}
              {#if item.id==='list' && available.length}<span>{available.length}</span>{/if}
              {#if item.id==='monitor' && unread}<span class="new-mail">{unread}</span>{/if}
            </a>
          {/each}
      </nav>
      <div class="rail-foot">
        {#if local}
          <div class="demo-box"><div class="eyelabel"><i></i>Kelas demo</div>
            <small>Data hanya tersimpan di browser ini.</small>
            <button class="text-btn" disabled={busy} on:click={demoSwitch}><Icon icon={ArrowRightLeft} size={16}/>{teacher?'Coba jadi siswa':'Kembali ke guru'}</button>
          </div>
        {:else if teacher}
          <div class="demo-box"><strong>Kelas 3 SD</strong>
            <small>{group.ids.length} siswa terdaftar</small>
            <button class="text-btn" on:click={share}><Icon icon={Copy} size={15}/>Salin tautan siswa</button>
          </div>
        {/if}
        <button class="logout" disabled={busy} on:click={leave}><Icon icon={LogOut} size={18}/> Keluar</button>
      </div>
    </aside>
    <div class="workspace">
      <header class="topbar">
        <div class="desktop-crumbs">{@render trail()}</div>
        <div class="mobile"><Brand/></div>
        <div class="tools">
          <Messages {group} bind:this={messages} quizzes={available} {busy} {deliver}/>
          {#if page!=='build'}<button class="square" disabled={refreshing||busy} title="Perbarui data" aria-label="Perbarui data" on:click={refresh}><span class:turning={refreshing}><Icon icon={RefreshCw} size={17}/></span></button>{/if}
          <div class="profile"><div class="avatar">{home.name.slice(0,1).toUpperCase()}</div>
            <div><strong>{home.name}</strong><small>{teacher?'Guru':'Siswa'}{local?' · Demo':''}</small></div>
          </div>
          <button class="mobile square" disabled={busy} aria-label="Keluar" on:click={leave}><Icon icon={LogOut} size={18}/></button>
        </div>
      </header>
      <main class="content">
        {#if teacher && page!=='dashboard'}<div class="mobile mobile-crumbs">{@render trail()}</div>{/if}
        {#if local}<div class="mobile demo-mobile">Kelas demo · Lokal
          <button class="text-btn" disabled={busy} on:click={demoSwitch}><Icon icon={ArrowRightLeft} size={15}/>{teacher?'Coba jadi siswa':'Kembali ke guru'}</button>
        </div>{/if}
        {#if notice}<div class="toast" role="status"><Icon icon={Check} size={18}/>{notice}{#if undo}<button class="undo" disabled={busy} on:click={()=>send({op:'restore',id:undo})}>Urungkan</button>{/if}<button aria-label="Tutup" on:click={()=>notice=''}><Icon icon={X} size={16}/></button></div>{/if}
        {#if error}<div class="error" role="alert">{error} <button class="text-btn" on:click={refresh}>Muat ulang</button></div>{/if}
        {#if teacher && page==='dashboard'}
          <Dashboard {group} name={home.name} quizzes={available}/>
        {:else if teacher && page==='monitor'}
          {#key path}<Monitor {group} quizzes={available} initial={selected} {busy} talk={(q,names,batch)=>messages.open(q,names,batch)}/>{/key}
        {:else if teacher && page==='build'}
          {#key path}<Builder count={group.ids.length} {now} {seed} {copy} {send} {busy}/>{/key}
        {:else if teacher && page==='results'}
          {#key path}<Reports {group} quizzes={available} initial={selected} {detail} create={()=>builder()}/>{/key}
        {:else if teacher && page==='students'}
          <Students {group} accounts={home.students??[]} quizzes={available} {local} {busy} {demoSwitch} {link} {share} change={changeAccount}/>
        {:else}
          <Collection {purge} {group} quizzes={availableWithTrash} {now} {filter} {busy} {send} {builder} highlight={selected} results={(id)=>{navigate(resultsPath(id));void refresh()}}/>
        {/if}
      </main>
    </div>
  </div>
{/if}
