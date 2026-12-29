<script lang="ts">
  import { tick } from 'svelte'
  import { BookOpen, Check, Copy, IdCard, KeyRound, Link2, Pencil, Plus, Printer, Search, Trash2, UsersRound, X } from 'lucide'
  import { best, roster, type Summary } from '../../backend/quiz'
  import { readable } from './api'
  import { numberLabel, type Account, type AccountChange, type ChangeResult } from './directory'
  import Icon from './Icon.svelte'
  import StudentCard from './StudentCard.svelte'
  import Buddy from './Buddy.svelte'
  import { dealMascots, mascots } from './cards'
  import SchoolFriends from './SchoolFriends.svelte'

  export let accounts:Account[]
  export let quizzes:Summary[]
  export let local:boolean
  export let busy:boolean
  export let demoSwitch:()=>void
  export let share:()=>Promise<void>
  export let link:string
  export let change:(cmd:AccountChange)=>Promise<ChangeResult>

  let modal:HTMLDialogElement, nameField:HTMLInputElement, heading:HTMLHeadingElement
  let step:'create'|'edit'|'reset'|'remove'|'card'='create'
  let target:Account|undefined
  let name='', number:number|undefined, password='', error='', copied=false, search=''
  let pick=0, paper=false
  const titles={create:'Tambah siswa',edit:'Edit siswa',reset:'Reset kata sandi?',remove:'Hapus akun siswa?',card:'Kartu masuk siswa'}
  const actions={create:'Buat akun',edit:'Simpan perubahan',reset:'Reset kata sandi',remove:'Hapus akun'}
  $: pupils=local?roster.map((name,i)=>({name,id:name,username:'',attendance_no:i+1,revision:0,created_at:''})):accounts
  $: animals=local?new Map(roster.map((n,i)=>[n,i])):dealMascots(accounts)
  $: query=search.trim().toLowerCase()
  $: filtered=pupils.filter(s=>[s.name,s.username,numberLabel(s.attendance_no)].some(text=>text.toLowerCase().includes(query)))
  function progress(id:string,all:Summary[]){
    const scores=all.map(q=>best(q.attempts.filter(a=>a.student===id))).filter((score):score is number=>score!==null)
    return {count:scores.length,mean:scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):'—'}
  }
  async function open(op:AccountChange['op'],student?:Account){
    if(busy || local)return
    step=op;target=student;error='';copied=false;password=''
    name=student?.name??''
    let next=1
    while(accounts.some(s=>s.attendance_no===next))next++
    number=student?.attendance_no??next
    await tick()
    modal.showModal()
    if(op==='create'||op==='edit')nameField.focus()
  }
  async function showCard(student:Account,secret=''){
    // A newly issued account must participate in the draw before previewing.
    await tick()
    pick=animals.get(student.id)??0
    step='card';target=student;password=secret;copied=false;error='';paper=false
    await tick()
    if(!modal.open)modal.showModal()
    modal.scrollTop=0
    heading.focus({preventScroll:true})
  }
  function clear(){
    paper=false
    password='';target=undefined;name='';number=undefined;copied=false;error='';step='create'
  }
  async function submit(){
    if(busy||step==='card')return
    error=''
    if((step==='create'||step==='edit')&&(!name.trim()||!number)){
      error='Isi nama dan nomor absen siswa.';return
    }
    const profile={name:name.trim(),attendance_no:Number(number)}
    let cmd:AccountChange
    if(step==='create')cmd={op:step,...profile}
    else if(target){
      const ref={id:target.id,revision:target.revision}
      cmd=step==='edit'?{op:step,...ref,...profile}:{op:step,...ref}
    }else return
    try{
      const result=await change(cmd)
      search=''
      if('student' in result && result.password){
        await showCard(result.student,result.password)
      }else modal.close()
    }catch(e){error=readable(e)}
  }
  async function copyPassword(){
    if(!password)return
    try{
      await navigator.clipboard.writeText(password)
      copied=true;error=''
    }catch{error='Pilih teks sandi untuk menyalinnya secara manual.'}
  }
  async function printSecret(){
    if(!password)return
    paper=true
    await tick()
    try{window.print()}finally{paper=false}
  }
</script>

<div class="page-title">
  <div>
    <h1>Siswa</h1>
    <p>{local?'Lima siswa contoh untuk mencoba kelas demo.':'Kelola akun dan lihat perkembangan siswa kelas 3 SD.'}</p>
  </div>
  {#if local}
    <button class="btn primary" on:click={demoSwitch}>Coba jadi siswa</button>
  {:else if accounts.length}
    <button class="btn primary" disabled={busy} on:click={()=>open('create')}><Icon icon={Plus} size={18}/> Tambah siswa</button>
  {/if}
</div>
{#if local}
  <section class="panel segment">
    <h2><Icon icon={BookOpen}/> Kelas demo</h2>
    <p>Pilih nama siswa dan ketik nama yang sama sebagai sandi. Untuk membuat akun sendiri, keluar dari demo lalu masuk sebagai guru.</p>
  </section>
{:else}
  <section class="access">
    <span class="tile"><Icon icon={Link2} size={23}/></span>
    <div class="grow"><h3>Masuk ke kelas</h3>
      <p>Pilih Kartu pada nama siswa untuk mengunduh atau membagikannya. Berikan sandi secara terpisah.</p>
      <a href={link} rel="noreferrer" target="_blank">{link}</a>
    </div>
    <button class="btn secondary" on:click={share}><Icon icon={Copy} size={16}/> Salin tautan</button>
  </section>
{/if}
<section class="panel segment student-list">
  <div class="list-head">
    <h2><Icon icon={UsersRound} size={20}/> Daftar siswa <span class="tag neutral">{pupils.length}</span></h2>
    {#if pupils.length}
      <div class="finder"><Icon icon={Search} size={17}/><input aria-label="Cari siswa" type="search" placeholder="Cari nama atau nomor absen" bind:value={search}/></div>
    {/if}
  </div>
  {#if !pupils.length}
    <div class="start">
      <div class="friends"><SchoolFriends compact/></div>
      <h2>Yuk, tambahkan siswa pertama!</h2>
      <p>Isi nama dan nomor absen. Kalistra akan membuat username dan kata sandi untuk siswa.</p>
      <button class="btn primary" disabled={busy} on:click={()=>open('create')}><Icon icon={Plus} size={17}/> Tambah siswa</button>

    </div>
  {:else}
    {#each filtered as pupil (pupil.id)}
      {@const animal=animals.get(pupil.id)??0}
      {@const scores=progress(pupil.id,quizzes)}
      <div class="pupil">
        <div class={'avatar mascot tint'+animal} title={mascots[animal]}><Buddy pick={animal}/></div>
        <div class="student-info">
          <strong>{pupil.name}</strong>
          <small>Absen {numberLabel(pupil.attendance_no)}{#if !local} · <b>{pupil.username}</b>{/if}</small>
        </div>
        <div class="summary"><b>{scores.mean}</b><small>Rata-rata · {scores.count} kuis</small></div>
        <div class="commands">
          <button class="btn secondary view-card" disabled={busy} on:click={()=>showCard(pupil)}><Icon icon={IdCard} size={16}/>Kartu</button>
          {#if !local}
            <button class="btn secondary" disabled={busy} on:click={()=>open('edit',pupil)}><Icon icon={Pencil} size={15}/>Edit</button>
            <button class="btn secondary" disabled={busy} on:click={()=>open('reset',pupil)}><Icon icon={KeyRound} size={15}/>Reset sandi</button>
            <button class="square remove" disabled={busy} aria-label={'Hapus akun '+pupil.name} title="Hapus akun" on:click={()=>open('remove',pupil)}><Icon icon={Trash2} size={16}/></button>
          {/if}
        </div>
      </div>
    {:else}
      <div class="start"><h3>Siswa tidak ditemukan</h3><button class="text-btn" on:click={()=>search=''}>Lihat semua siswa</button></div>
    {/each}
  {/if}
</section>

<dialog class="account" class:printing={step==='card'} class:paper bind:this={modal} on:close={clear}
  on:cancel={e=>{if(busy || password)e.preventDefault()}} aria-labelledby="account-title">
  <div class="spread head">
    <h2 id="account-title" bind:this={heading} tabindex="-1">{step==='card'&&local?'Contoh kartu siswa':titles[step]}</h2>
    {#if !password}<button class="square" aria-label="Tutup" disabled={busy} on:click={()=>modal.close()}><Icon icon={X} size={18}/></button>{/if}
  </div>
  {#if step==='card' && target}
    <div class="login-card" data-nosnippet>
      <StudentCard name={target.name} number={target.attendance_no} username={local?target.name:target.username} {pick} demo={local}/>
      {#if password}
        <section class="secret">
          <div class="secret-heading"><Icon icon={KeyRound} size={16}/>Sandi pribadi · Hanya tampil sekali</div>
          <dl>
            <div class="slip-user"><dt>Username</dt><dd>{target.username}</dd></div>
            <div><dt>Kata sandi</dt><dd>{password}</dd></div>
          </dl>
          <p>Berikan langsung kepada siswa atau orang tuanya. Simpan sebelum menutup jendela ini.</p>
          <div class="secret-actions">
            <button class="text-btn" on:click={copyPassword}><Icon icon={copied?Check:Copy} size={15}/>{copied?'Tersalin':'Salin sandi'}</button>
            <button class="text-btn" on:click={printSecret}><Icon icon={Printer} size={15}/>Cetak dengan sandi</button>
          </div>
        </section>
      {/if}
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if password}
      <button class="btn secondary full saved" on:click={()=>modal.close()}>Sudah saya simpan</button>
    {:else if !local}
      <p class="again">Sandi tetap sama. Jika siswa lupa sandi, gunakan <b>Reset sandi</b> di daftar siswa.</p>
    {/if}
  {:else if step!=='card'}
    <form on:submit|preventDefault={submit}>
      {#if step==='create'||step==='edit'}
        <label>Nama siswa
          <input required maxlength="60" placeholder="Contoh Rani Putri" bind:value={name} bind:this={nameField} autocomplete="off"/>
        </label>
        <label>Nomor absen
          <input required type="number" min="1" max="999" step="1" inputmode="numeric" bind:value={number}/>
        </label>
        <p class="info">{step==='edit'?'Username '+target?.username+', sandi, dan riwayat siswa tetap sama.':'Kalistra akan membuat username dan sandi acak. Siswa tidak memerlukan email.'}</p>
      {:else if target}
        <div class="selected"><strong>{target.name}</strong><small>Absen {numberLabel(target.attendance_no)} · {target.username}</small></div>
        {#if step==='reset'}
          <p>Sandi lama akan berhenti berlaku dan siswa harus masuk lagi di semua perangkat. Simpan kartu baru sebelum menutupnya.</p>
        {:else}
          <p>Akun akan dikeluarkan dari kelas dan tidak bisa digunakan lagi. Nilai serta percakapan tetap tersimpan di Hasil Kuis sebagai arsip.</p>
        {/if}
      {/if}
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <div class="controls">
        <button type="button" class="btn secondary" disabled={busy} on:click={()=>modal.close()}>Batal</button>
        <button type="submit" class="btn primary" class:destructive={step==='remove'} disabled={busy}>{busy?'Menyimpan…':actions[step]}</button>
      </div>
    </form>
  {/if}
</dialog>

<style>
  .access,.list-head,.commands,.controls,.secret-actions,.secret-heading{display:flex;align-items:center;gap:12px}
  .access{background:#eeebff;border:1px solid #e4dffc;border-radius:18px;padding:20px 24px;margin-bottom:20px;gap:16px}
  .tile{display:grid;place-items:center;flex:none;background:white;color:var(--accent);width:45px;height:45px;border-radius:14px}
  .access p,.access a{font-size:13px;margin-top:5px;display:block}
  .access a{color:#5137bd;font-weight:650;overflow-wrap:anywhere;width:fit-content}
  .access a:hover{text-decoration:underline}
  .list-head{justify-content:space-between;flex-wrap:wrap;padding-bottom:17px}
  .finder{position:relative;width:min(100%,290px);color:var(--muted)}
  .finder :global(svg){position:absolute;left:13px;top:13px}
  .finder input{padding:10px 10px 10px 39px;color:var(--ink);font-size:14px}
  .start{text-align:center;display:grid;justify-items:center;gap:12px;padding:34px 0}
  .start p{max-width:390px;font-size:14px;margin-bottom:7px}
  .friends{width:min(210px,90%);margin-bottom:6px}
  .pupil{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:16px;border-top:1px solid var(--line);padding:17px 0}
  .pupil:last-child{padding-bottom:0}
  .student-info,.account,.summary,.pupil small{overflow-wrap:anywhere}
  .student-info{min-width:0}
  .student-info b{color:#563dbd}
  .summary{text-align:right}
  .pupil small{font-size:12px;margin-top:3px}
  .commands{gap:7px}
  .commands .btn{min-height:38px;font-size:13px;padding:9px 12px;gap:6px}
  .commands .view-card{color:#593ac1;border-color:#e0d9ff;background:#f6f4ff}
  .commands .view-card:hover{background:#ede9ff}
  .pupil .mascot{width:44px;height:44px;padding:4px}
  .remove{color:#bb3449}
  .account{width:min(460px,calc(100% - 24px));max-height:92dvh;border:0;border-radius:22px;padding:26px;color:var(--ink);box-shadow:0 25px 60px #221e5326}
  .account::backdrop{background:#17163966;backdrop-filter:blur(4px)}
  .head{margin-bottom:20px}
  .account form{display:grid;gap:17px}
  .account input{margin-top:7px}
  .account p{font-size:14px}
  .info,.selected{padding:13px 15px;border-radius:13px;background:#f5f4ff}
  .account.printing{width:min(568px,calc(100% - 24px));padding:22px 24px;max-height:95dvh}
  .printing .head{margin-bottom:14px}
  .printing .head h2{outline:none}
  .printing .head .square{width:32px;height:32px}
  .controls{justify-content:flex-end;padding-top:6px;flex-wrap:wrap}
  .destructive,.destructive:hover{background:#bd354c}
  .login-card{user-select:text}
  .secret{padding:15px 17px;border-radius:15px;background:#fff7e5;color:#75490a;margin:16px 0 12px}
  .secret-heading{font-size:13px;font-weight:750;gap:7px}
  .secret dl,.secret dd{margin:0}
  .secret dl{margin:4px 0}
  .secret dd{font-size:19px;font-weight:800;color:var(--ink);letter-spacing:.02em;user-select:all}
  .secret dt,.slip-user{display:none}
  .secret-actions{gap:12px;flex-wrap:wrap;margin-top:10px}
  .secret-actions button{font-size:13px}
  .secret p,.account .again{font-size:13px;color:#765833}
  .account .again{color:var(--muted);margin-top:15px}
  .saved{margin:0}
  @media(max-width:1120px){
    .pupil{grid-template-columns:auto minmax(0,1fr) auto;gap:10px}
    .commands{grid-column:2/-1;flex-wrap:wrap}
    .access{flex-wrap:wrap}
    .access .grow{flex-basis:70%}
  }
  @media(max-width:600px){
    .account,.account.printing,.access{padding:15px}
    .secret{padding:12px}
    .secret dd{font-size:16px}
    .access .btn,.finder{width:100%}
    .commands{grid-column:1/-1;padding-top:4px}
    .commands .btn{flex:auto;padding:8px}
    .tile{display:none}
    .summary{max-width:76px}
    .student-list{padding:18px}
    .login-card dd{font-size:16px}
    .page-title{align-items:start;flex-direction:column}
  }
  @media print{
    :global(body:has(dialog.printing[open])){background:white}
    :global(body:has(dialog.printing[open]) .layout){display:block}
    :global(body:has(dialog.printing[open]) .rail),:global(body:has(dialog.printing[open]) .topbar),
    :global(body:has(dialog.printing[open]) .content > :not(dialog.printing)),.account.printing>:not(.login-card){display:none!important}
    :global(body:has(dialog.printing[open]) .workspace),:global(body:has(dialog.printing[open]) .content){padding:0!important;margin:0!important;width:100%!important;min-height:0!important}
    .account.printing{position:static;max-height:none;overflow:visible;margin:0;box-shadow:none;padding:5mm;width:144mm;max-width:100%}
    .account.printing::backdrop{background:transparent;backdrop-filter:none}
    .login-card{break-inside:avoid;print-color-adjust:exact}
    .secret{display:none}
    .paper .secret{display:block;border:1px dashed #b69054;background:white}
    .secret .slip-user,.secret dt{display:block}
    .secret dl>div{display:flex;align-items:baseline;gap:12px}
    .secret dt{font-size:12px;min-width:80px}
    .secret dd{font-size:15px}
    .secret-actions,.secret p{display:none}
  }
</style>
