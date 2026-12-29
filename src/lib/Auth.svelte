<script lang="ts">
  import { Eye, EyeOff, ArrowRight, GraduationCap, BookOpen, Play, ArrowLeft, Mail, LockKeyhole, UserRound } from 'lucide'
  import { supabase } from './supabase'
  import * as api from './api'
  import { Problem, roster } from '../../backend/quiz'
  import Brand from './Brand.svelte'
  import Icon from './Icon.svelte'
  import SchoolFriends from './SchoolFriends.svelte'
  export let ready: ()=>Promise<void>
  export let localStudent=false
  export let back: ()=>void
  let looking=false
  let student=!!api.invite()||localStudent||location.hash.startsWith('#/siswa/')||new URLSearchParams(location.search).get('siswa')==='1', register=false, visible=false, busy=false
  let name='',email='',password='',error='',info=''
  function select(pupil:boolean,create=false){
    student=pupil;register=create;visible=false;password='';error='';info=''
  }
  async function login(){
    if(busy)return
    busy=true;error='';info=''
    try {
      if(student){
        if(localStudent){
          const found=roster.find(s=>s.toLowerCase()===name.trim().toLowerCase())
          if(!found||found!==password)throw new Problem('Periksa nama dan kata sandi demo.')
          api.chooseDemo(found)
        }else await api.enter(name,password)
      }else{
        if(!supabase)throw new Problem('Akun online belum dikonfigurasi. Gunakan kelas demo.')
        const login={email:email.trim(),password}
        const res=register?await supabase.auth.signUp(login):await supabase.auth.signInWithPassword(login)
        if(res.error)throw new Problem(register?'Pendaftaran gagal. Gunakan email valid dan sandi minimal 8 karakter.':
          'Cek email, kata sandi, dan verifikasi email guru.')
        if(!res.data.session){
          select(false);info='Cek kotak masuk untuk verifikasi email, lalu masuk kembali.';return
        }
        api.teacher()
      }
      api.cleanUrl()
      await ready()
    }catch(e){ error=api.readable(e) }finally{ busy=false }
  }
  async function trial(){
    api.cleanUrl();api.chooseDemo();await ready()
  }
</script>

<main class="auth-wrap">
  <section class="cover">
    <Brand/>
    <div class="cover-title">
      {#if student}
        <h1>Yuk, belajar<br/><em>perkalian!</em></h1>
        <p>Kerjakan kuis dari gurumu, lihat nilaimu, dan kumpulkan stiker lucu!</p>
      {:else}
        <div class="cover-motto">Perkalian jadi<br/>lebih <em>seru.</em></div>
        <p>Buat kuis perkalian 1–10, bagikan ke siswa kelas 3 SD, dan pantau hasil belajar mereka di Kalistra.</p>
      {/if}
    </div>
    <div class="login-friends"><SchoolFriends {looking} shy={visible}/></div>
    <div class="cover-foot"><i></i>Kelas 3 SD <span>·</span> Matematika <span>·</span> Perkalian 1–10</div>
  </section>
  <section class="auth-side" data-nosnippet>
    <div class="auth-panel">
      <div class="small-brand"><Brand/><div class="mobile-friends"><SchoolFriends {looking} shy={visible} compact/></div></div>
      {#if localStudent}
        <button class="text-btn" on:click={back}><Icon icon={ArrowLeft} size={17}/> Kembali ke guru demo</button>
      {/if}
      <div class="label-top">{localStudent?'KELAS DEMO':'RUANG BELAJAR'}</div>
      <h2>{register?'Buat akun guru':student?'Masuk sebagai siswa':'Selamat datang!'}</h2>
      <p>{register?'Setiap akun guru memiliki kelasnya sendiri.':student?(localStudent?'Pilih namamu dan masukkan kata sandi. Ayo mulai belajar!':'Ketik username dan kata sandi di kartu dari gurumu.'):'Masuk ke Kalistra untuk mengelola kelasmu.'}</p>
      {#if !localStudent}
        <div class="switch">
          <button disabled={busy} class:chosen={!student} aria-pressed={!student} on:click={()=>select(false)}><Icon icon={GraduationCap}/> Guru</button>
          <button disabled={busy} class:chosen={student} aria-pressed={student} on:click={()=>select(true)}><Icon icon={BookOpen}/> Siswa</button>
        </div>
      {/if}
      <form on:submit|preventDefault={login} on:focusin={e=>looking=e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement} on:focusout={()=>looking=false}>
        {#if student}
          {#if !localStudent}
            <label for="username">Username</label>
            <div class="input-icon"><Icon icon={UserRound} size={19}/>
              <input id="username" required placeholder="Username dari guru" autocomplete="username" maxlength="32"
                spellcheck="false" autocapitalize="none" autocorrect="off" bind:value={name}/>
            </div>
          {:else}
          <label>Nama siswa
            <select required bind:value={name}>
              <option disabled value="">Pilih nama kamu</option>
              {#each roster as person}<option value={person}>{person}</option>{/each}
            </select>
          </label>
          {/if}
        {:else}
          <label for="email">Email guru</label>
          <div class="input-icon"><Icon icon={Mail} size={19}/><input id="email" required type="email" autocomplete="username" placeholder="nama@email.com" bind:value={email}/></div>
        {/if}
        <label for="pass">Kata sandi</label>
        <div class="input-icon"><Icon icon={LockKeyhole} size={19}/>
          <input id="pass" required autocapitalize="none" spellcheck="false" minlength={register?8:1} type={visible?'text':'password'} placeholder={register?'Minimal 8 karakter':'Masukkan kata sandi'} autocomplete={register?'new-password':'current-password'} bind:value={password}/>
          <button type="button" aria-label={visible?'Sembunyikan kata sandi':'Lihat kata sandi'} on:click={()=>visible=!visible}><Icon icon={visible?EyeOff:Eye} size={19}/></button>
        </div>
        {#if localStudent}<p class="hint">Gunakan nama persis seperti yang dipilih sebagai kata sandi.</p>
        {:else if student}<p class="hint">Lupa kata sandi? Minta bantuan gurumu, ya.</p>{/if}
        {#if error}<p class="error" role="alert">{error}</p>{/if}
        {#if info}<p class="success" role="status">{info}</p>{/if}
        <button disabled={busy} class="btn primary full" type="submit">{busy?'Memeriksa…':register?'Daftar sebagai guru':student?'Masuk ke kelas':'Masuk sebagai guru'} <Icon icon={ArrowRight} size={18}/></button>
      </form>
      {#if !student}
        <div class="auth-link">{register?'Sudah punya akun?':'Belum punya akun?'}
          <button class="text-btn" disabled={busy} on:click={()=>select(false,!register)}>{register?'Masuk':'Daftar guru'}</button>
        </div>
        <div class="divider">atau</div>
        <button disabled={busy} class="btn secondary full" on:click={trial}><Icon icon={Play} size={17}/> Coba kelas demo</button>
        <p class="hint center">Tanpa akun · Data demo tersimpan di browser ini</p>
        <a class="guide-link" href="#tentang-kalistra">Tentang Kalistra <span aria-hidden="true">↓</span></a>
      {/if}
    </div>
  </section>
</main>
