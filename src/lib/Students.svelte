<script lang="ts">
  import { tick } from 'svelte'
  import { BookOpen, Check, Copy, KeyRound, Link2, Pencil, Plus, Printer, Search, Trash2, UsersRound, X } from 'lucide'
  import { best, roster, type Summary } from '../../backend/quiz'
  import { readable } from './api'
  import { numberLabel, type Account, type AccountChange, type ChangeResult } from './directory'
  import Icon from './Icon.svelte'
  import SchoolFriends from './SchoolFriends.svelte'

  export let accounts:Account[]
  export let quizzes:Summary[]
  export let local:boolean
  export let busy:boolean
  export let demoSwitch:()=>void
  export let share:()=>Promise<void>
  export let link:string
  export let change:(cmd:AccountChange)=>Promise<ChangeResult>

  let modal:HTMLDialogElement, nameField:HTMLInputElement, saved:HTMLButtonElement
  let step:'create'|'edit'|'reset'|'remove'|'card'='create'
  let target:Account|undefined
  let name='', number:number|undefined, password='', error='', copied=false, search=''
  const titles={create:'Tambah siswa',edit:'Edit siswa',reset:'Reset kata sandi?',remove:'Hapus akun siswa?',card:'Kartu masuk siswa'}
  const actions={create:'Buat akun',edit:'Simpan perubahan',reset:'Reset kata sandi',remove:'Hapus akun'}
  $: pupils=local?roster.map((name,i)=>({name,id:name,username:'',attendance_no:i+1,revision:0,created_at:''})):accounts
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
  function clear(){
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
        step='card';target=result.student;password=result.password
        await tick()
        saved?.focus()
      }else modal.close()
    }catch(e){error=readable(e)}
  }
  async function copyCard(){
    if(!target||!password)return
    try{
      await navigator.clipboard.writeText(['Kalistra · '+target.name,link,'Username '+target.username,'Kata sandi '+password].join('\n'))
      copied=true;error=''
    }catch{error='Pilih teks di kartu lalu salin secara manual.'}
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
      <p>Siswa cukup memakai username dan kata sandi dari guru. Bagikan kartu masuk secara pribadi.</p>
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
    {#each filtered as pupil,i (pupil.id)}
      {@const scores=progress(pupil.id,quizzes)}
      <div class="pupil">
        <div class={'avatar tint'+i%5}>{pupil.name[0]?.toUpperCase()}</div>
        <div class="student-info">
          <strong>{pupil.name}</strong>
          <small>Absen {numberLabel(pupil.attendance_no)}{#if !local} · <b>{pupil.username}</b>{/if}</small>
        </div>
        <div class="summary"><b>{scores.mean}</b><small>Rata-rata · {scores.count} kuis</small></div>
        {#if !local}
          <div class="commands">
            <button class="btn secondary" disabled={busy} on:click={()=>open('edit',pupil)}><Icon icon={Pencil} size={15}/>Edit</button>
            <button class="btn secondary" disabled={busy} on:click={()=>open('reset',pupil)}><Icon icon={KeyRound} size={15}/>Reset sandi</button>
            <button class="square remove" disabled={busy} aria-label={'Hapus akun '+pupil.name} title="Hapus akun" on:click={()=>open('remove',pupil)}><Icon icon={Trash2} size={16}/></button>
          </div>
        {/if}
      </div>
    {:else}
      <div class="start"><h3>Siswa tidak ditemukan</h3><button class="text-btn" on:click={()=>search=''}>Lihat semua siswa</button></div>
    {/each}
  {/if}
</section>

<dialog class="account" class:printing={step==='card'} bind:this={modal} on:close={clear}
  on:cancel={e=>{if(busy || step==='card')e.preventDefault()}} aria-labelledby="account-title">
  <div class="spread head">
    <h2 id="account-title">{titles[step]}</h2>
    {#if step!=='card'}<button class="square" aria-label="Tutup" disabled={busy} on:click={()=>modal.close()}><Icon icon={X} size={18}/></button>{/if}
  </div>
  {#if step==='card' && target}
    <div class="login-card" data-nosnippet>
      <div class="mark"><img src="/favicon.svg" width="28" height="28" alt=""/>Kalistra <span>Kelas 3 SD</span></div>
      <h3>{target.name}</h3><small>Nomor absen {numberLabel(target.attendance_no)}</small>
      <dl>
        <dt>Username</dt><dd>{target.username}</dd>
        <dt>Kata sandi</dt><dd>{password}</dd>
      </dl>
      <strong>{link}</strong>
      <small>Simpan kartumu. Jangan bagikan sandi kepada teman.</small>
    </div>
    <p class="warning">Sandi hanya ditampilkan sekali. Salin atau cetak sekarang. Siswa bisa memakainya sampai guru mereset sandi.</p>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="save-card">
      <button class="btn secondary" on:click={copyCard}><Icon icon={copied?Check:Copy} size={16}/>{copied?'Tersalin':'Salin kartu'}</button>
      <button class="btn secondary" on:click={()=>window.print()}><Icon icon={Printer} size={16}/>Cetak kartu</button>
    </div>
    <button bind:this={saved} class="btn primary full" on:click={()=>modal.close()}>Sudah saya simpan</button>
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
  .access,.list-head,.commands,.controls,.mark,.save-card{display:flex;align-items:center;gap:12px}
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
  .remove{color:#bb3449}
  .account{width:min(460px,calc(100% - 24px));max-height:92dvh;border:0;border-radius:22px;padding:26px;color:var(--ink);box-shadow:0 25px 60px #221e5326}
  .account::backdrop{background:#17163966;backdrop-filter:blur(4px)}
  .head{margin-bottom:20px}
  .account form{display:grid;gap:17px}
  .account input{margin-top:7px}
  .account p{font-size:14px}
  .info,.selected,.warning{padding:13px 15px;border-radius:13px;background:#f5f4ff}
  .account .warning{color:#805309;background:#fff5dc;font-size:13px;margin-top:14px}
  .controls{justify-content:flex-end;padding-top:6px;flex-wrap:wrap}
  .destructive,.destructive:hover{background:#bd354c}
  .login-card{padding:21px;border-radius:16px;border:1px dashed #aaa0e8;background:linear-gradient(135deg,#f3f0ff,white 70%);user-select:text}
  .login-card .mark{gap:7px;font:800 18px var(--title);margin-bottom:17px}
  .mark span{margin-left:auto;font:700 12px var(--title);color:#5441b3}
  .login-card h3{font-size:19px}
  .login-card dl{padding:13px 0 3px;border-top:1px dashed #c8c2ee;border-bottom:1px dashed #c8c2ee;margin:15px 0}
  .login-card dt{color:#555e7a;font-size:12px}
  .login-card dd{margin:1px 0 10px;font-weight:800;font-size:18px;letter-spacing:.03em}
  .login-card strong{display:block;font-size:13px;color:var(--accent);margin-bottom:7px}
  .save-card{margin:18px 0 12px;flex-wrap:wrap}
  .save-card button{flex:1;padding:11px}
  @media(max-width:980px){
    .pupil{grid-template-columns:auto minmax(0,1fr) auto;gap:10px}
    .commands{grid-column:2/-1;flex-wrap:wrap}
    .access{flex-wrap:wrap}
    .access .grow{flex-basis:70%}
  }
  @media(max-width:600px){
    .account,.login-card,.access{padding:17px}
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
    .account.printing{position:static;max-height:none;overflow:visible;margin:0;box-shadow:none;padding:5mm;width:112mm}
    .account.printing::backdrop{background:transparent;backdrop-filter:none}
    .login-card{break-inside:avoid}
  }
</style>
