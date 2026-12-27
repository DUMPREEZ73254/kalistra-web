<script lang="ts">
  import { onMount } from 'svelte'
  import { Send, Layers, ChartColumn, UsersRound, LogOut, ArrowRightLeft, ChevronRight, GraduationCap, RefreshCw, Check, X, School, BookOpen, Copy } from 'lucide'
  import { roster, best, type Command, type Attempt, type Result, type Summary } from '../backend/quiz'
  import * as api from './lib/api'
  import Auth from './lib/Auth.svelte'
  import Brand from './lib/Brand.svelte'
  import Icon from './lib/Icon.svelte'
  import Builder from './lib/Builder.svelte'
  import Collection from './lib/Collection.svelte'
  import Reports from './lib/Reports.svelte'
  import Work from './lib/Work.svelte'

  let home:api.Home|null=null, starting=true, error='', notice='', busy=false, refreshing=false
  let page='build', localStudent=false, local=false, seed:Summary|null=null, copy=false
  let selected='', playing:Attempt|null=null, version=0, timer:ReturnType<typeof setTimeout>
  const tutor=[
    {id:'build',text:'Deploy Kuis',icon:Send},
    {id:'list',text:'Kuis Saya',icon:Layers},
    {id:'results',text:'Hasil Kuis',icon:ChartColumn},
    {id:'students',text:'Siswa',icon:UsersRound}
  ]
  const pupil=[{id:'list',text:'Kuis Saya',icon:BookOpen},{id:'history',text:'Nilai Saya',icon:ChartColumn}]
  $: teacher=home?.role==='teacher'
  $: nav=teacher?tutor:pupil
  $: current=home?.quizzes.find(q=>q.id===selected)
  $: link=home?.code?window.location.origin+'/#kelas='+home.code:''
  function notify(message:string){
    clearTimeout(timer);notice=message;timer=setTimeout(()=>notice='',4800)
  }
  function route(where:string,id=''){
    page=where;error='';notice='';playing=null;seed=null;copy=false;selected=id
    window.scrollTo(0,0)
  }
  async function ready(){
    starting=true;localStudent=false;home=null;error='';local=api.demo()
    const id=++version
    try{
      const next=await api.loadHome()
      if(id===version){home=next;route(next.role==='teacher'?'build':'list')}
    }catch(e){if(id===version)error=api.readable(e)}
    finally{starting=false}
  }
  async function start(){
    try{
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
    try{await api.logout()}finally{busy=false;version++;home=null;localStudent=false;route('build')}
  }
  async function refresh(){
    if(!home||busy||refreshing||playing||localStudent)return
    const id=version
    refreshing=true
    try{const next=await api.loadHome();if(id===version){home=next;error=''}}
    catch(e){if(id===version)error=api.readable(e)}
    finally{refreshing=false}
  }
  onMount(()=>{
    void start()
    const update=()=>{if(!document.hidden && ['results','list','students','history'].includes(page))void refresh()}
    const handle=setInterval(()=>{if(page==='results')update()},22000)
    window.addEventListener('focus',update)
    window.addEventListener('lms-expired',expired)
    return ()=>{clearTimeout(timer);clearInterval(handle);window.removeEventListener('focus',update);window.removeEventListener('lms-expired',expired)}
  })
  function adopt(result:Result){
    if(!home)return
    version++
    const q=result.quiz
    home={...home,quizzes:home.quizzes.some(t=>t.id===q.id)?home.quizzes.map(t=>t.id===q.id?q:t):[q,...home.quizzes]}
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
        route('list',res.quiz.id);notify(cmd.publish?'Kuis sudah dibagikan ke 5 siswa.':'Draf kuis tersimpan.')
      }else if(cmd.op==='open'||cmd.op==='close'){
        notify(cmd.op==='close'?'Kuis ditutup. Nilai tetap tersimpan.':'Kuis dibuka kembali.')
      }
    }catch(e){
      if(page==='build')throw e
      error=api.readable(e);window.scrollTo(0,0)
    }finally{busy=false}
  }
  function builder(q:Summary|null=null,duplicate=false){route('build');seed=q;copy=duplicate}
  function demoSwitch(){
    if(teacher){localStudent=true;notice='';error='';window.scrollTo(0,0)}
    else {api.chooseDemo();void ready()}
  }
  async function share(){
    try{await navigator.clipboard.writeText(link);notify('Tautan kelas disalin.')}
    catch{route('students');notify('Pilih tautan, lalu salin secara manual.')}
  }
</script>

{#if starting}
  <div class="loading"><Brand/><div class="spin"></div><p>Membuka kelas…</p></div>
{:else if !home || localStudent}
  {#if error}<div class="auth-error error" role="alert">{error}
    <button class="text-btn" on:click={start}>Coba lagi</button><button class="text-btn" on:click={leave}>Keluar</button>
  </div>{/if}
  <Auth {ready} {localStudent} back={()=>localStudent=false}/>
{:else if playing && current}
  <Work quiz={current} attempt={playing} finish={(result)=>{
    if(result)adopt(result)
    route('list',selected)
    if(!result)void refresh()
  }}/>
{:else}
  <div class="layout">
    <aside class="rail">
      <Brand/>
      <div class="rail-caption">{teacher?'RUANG GURU':'RUANG SISWA'}</div>
      <nav aria-label="Menu utama">
        {#each nav as item}
          <button disabled={busy} class:active={page===item.id} aria-current={page===item.id?'page':undefined}
            on:click={()=>{if(page!==item.id){route(item.id);if(item.id!=='build')void refresh()}}}>
            <Icon icon={item.icon} size={19}/>{item.text}
            {#if item.id==='list' && home.quizzes.length}<span>{home.quizzes.length}</span>{/if}
          </button>
        {/each}
      </nav>
      <div class="rail-foot">
        {#if local}
          <div class="demo-box"><div class="eyelabel"><i></i>Kelas demo</div>
            <small>Data hanya tersimpan di browser ini.</small>
            <button class="text-btn" disabled={busy} on:click={demoSwitch}><Icon icon={ArrowRightLeft} size={16}/>{teacher?'Coba jadi siswa':'Kembali ke guru'}</button>
          </div>
        {:else if teacher && home.code}
          <div class="demo-box"><small>Kode kelas</small>
            <strong>{api.prettyCode(home.code)}</strong>
            <button class="text-btn" on:click={share}><Icon icon={Copy} size={15}/>Salin tautan kelas</button>
          </div>
        {/if}
        <button class="logout" disabled={busy} on:click={leave}><Icon icon={LogOut} size={18}/> Keluar</button>
      </div>
    </aside>
    <div class="workspace">
      <header class="topbar">
        <div class="breadcrumbs"><Icon icon={School} size={19}/> Kelas 3 SD <Icon icon={ChevronRight} size={14}/><strong>{nav.find(v=>v.id===page)?.text}</strong></div>
        <div class="mobile"><Brand/></div>
        <div class="tools">
          {#if page!=='build'}<button class="square" disabled={refreshing||busy} title="Perbarui data" aria-label="Perbarui data" on:click={refresh}><span class:turning={refreshing}><Icon icon={RefreshCw} size={17}/></span></button>{/if}
          <div class="profile"><div class="avatar">{home.name.slice(0,1).toUpperCase()}</div>
            <div><strong>{home.name}</strong><small>{teacher?'Guru':'Siswa'}{local?' · Demo':''}</small></div>
          </div>
          <button class="mobile square" disabled={busy} aria-label="Keluar" on:click={leave}><Icon icon={LogOut} size={18}/></button>
        </div>
      </header>
      <main class="content">
        {#if local}<div class="mobile demo-mobile">Kelas demo · Lokal
          <button class="text-btn" disabled={busy} on:click={demoSwitch}><Icon icon={ArrowRightLeft} size={15}/>{teacher?'Coba jadi siswa':'Kembali ke guru'}</button>
        </div>{/if}
        {#if error}<div class="error" role="alert">{error} <button class="text-btn" on:click={refresh}>Muat ulang</button></div>{/if}
        {#if teacher && page==='build'}
          <Builder {seed} {copy} {send} {busy}/>
        {:else if teacher && page==='results'}
          <Reports quizzes={home.quizzes} initial={selected} create={()=>builder()}/>
        {:else if teacher && page==='students'}
          <div class="page-title"><div><h1>Siswa</h1><p>Perkembangan lima siswa di kelas perkalian.</p></div></div>
          <section class="panel segment">
            <h2><Icon icon={GraduationCap}/> Kelas 3 SD</h2>
            {#if local}
              <p>Pilih “Coba jadi siswa” untuk mengerjakan kuis di browser ini. Kata sandi setiap siswa sama dengan namanya, termasuk huruf besar dan kecil.</p>
              <button class="btn primary" on:click={demoSwitch}>Coba jadi siswa</button>
            {:else if home.code}
              <p>Bagikan tautan ini secara pribadi. Kode kelas <strong>{api.prettyCode(home.code)}</strong> otomatis terisi saat tautan dibuka.</p>
              <div class="share"><input aria-label="Tautan kelas" readonly value={link} on:focus={e=>e.currentTarget.select()}/><button class="btn primary" on:click={share}><Icon icon={Copy} size={16}/>Salin tautan</button></div>
              <p class="hint">Lima akun ini khusus prototipe. Sandi sama persis dengan nama. Siapa pun yang punya kode bisa memilih nama lain. Gunakan data contoh saja.</p>
            {/if}
          </section>
          <section class="panel segment">
            <div class="spread"><h2>Daftar siswa</h2><span class="tag neutral">5 siswa</span></div>
            {#each roster as person,i}
              {@const values=home.quizzes.map(q=>best(q.attempts.filter(a=>a.student===person))).filter((n):n is number=>n!==null)}
              <div class="learner">
                <div class={'avatar tint'+i}>{person[0]?.toUpperCase()}</div>
                <div class="grow"><strong>{person}</strong><small>{values.length} kuis dikumpulkan</small></div>
                <div class="right"><strong>{values.length?Math.round(values.reduce((s,n)=>s+n,0)/values.length):'—'}</strong><small>Rata-rata</small></div>
              </div>
            {/each}
          </section>
        {:else}
          <Collection {home} {teacher} {busy} {send} {builder} history={page==='history'} highlight={selected} results={(id)=>route('results',id)}/>
        {/if}
      </main>
    </div>
  </div>
  {#if notice}<div class="toast" role="status"><Icon icon={Check} size={18}/>{notice}<button aria-label="Tutup" on:click={()=>notice=''}><Icon icon={X} size={16}/></button></div>{/if}
{/if}
