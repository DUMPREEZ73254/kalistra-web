<script lang="ts">
  import { onDestroy, tick } from 'svelte'
  import { AlarmClock, ArrowLeft, ArrowRight, Check, Delete, Send, CircleCheck, CloudCheck } from 'lucide'
  import { type Attempt, type Result, type Summary, type Inputs, type Mark, best, deadlineFor, lateCap } from '../../backend/quiz'
  import { command, readable, remaining, dueText, clock } from './api'
  import Icon from './Icon.svelte'
  import Brand from './Brand.svelte'
  export let name:string
  export let quiz:Summary
  export let attempt:Attempt
  export let now:number
  $: until=deadlineFor(quiz)
  $: locked=quiz.status!=='active'||(until!==undefined&&now>=Date.parse(until))
  function stopped(){return locked||!!until&&clock()>=Date.parse(until)}
  export let finish:(result?:Result)=>void

  const key='kalistra:work:'+attempt.id
  let version=attempt.version, answers:Inputs=[...attempt.answers], sent=JSON.stringify(answers)
  let i=answers.findIndex(a=>a===null), error='', input:HTMLInputElement
  if(i<0)i=answers.length-1
  try{
    const cached=JSON.parse(sessionStorage.getItem(key)||'null')
    if(cached && cached.version===version && cached.answers?.length===answers.length){
      answers=cached.answers
      if(Number.isInteger(cached.i)&&cached.i>=0&&cached.i<answers.length)i=cached.i
    }
  }catch{sessionStorage.removeItem(key)}
  let confirming=false, pending=false, saving=false, outcome:Result|undefined, mark:Mark|undefined
  let timer:ReturnType<typeof setTimeout>, inFlight:Promise<void>|undefined
  $: answered=answers.filter(x=>x!==null).length
  $: pair=attempt.pairs[i]!
  $: dirty=JSON.stringify(answers)!==sent
  function persist(){
    try{sessionStorage.setItem(key,JSON.stringify({i,answers,version}))}catch{/* Server autosave stays active. */}
  }
  async function drain(){
    while(!stopped()&&JSON.stringify(answers)!==sent){
      const values=[...answers]
      const r=await command({op:'save',id:quiz.id,attempt:attempt.id,version,answers:values})
      version=r.attempt!.version;sent=JSON.stringify(values);error='';persist()
    }
  }
  function flush(){
    clearTimeout(timer)
    if(!stopped() && !inFlight && JSON.stringify(answers)!==sent){
      saving=true
      inFlight=drain().finally(()=>{inFlight=undefined;saving=false})
    }
    return inFlight??Promise.resolve()
  }
  function queue(){
    clearTimeout(timer)
    timer=setTimeout(()=>{void flush().catch(e=>error=readable(e))},750)
  }
  if(JSON.stringify(answers)!==sent)queue()
  onDestroy(()=>clearTimeout(timer))
  function edit(value:string){
    if(pending||confirming||stopped())return
    const digits=value.replace(/[^0-9]/g,'').slice(0,3)
    answers[i]=digits===''?null:Number(digits)
    input.value=String(answers[i]??'')
    persist();queue()
  }
  async function move(index:number){
    if(pending)return
    i=index;persist();confirming=false
    await tick()
    if(window.matchMedia('(pointer:fine)').matches){input?.focus();input?.select()}
  }
  function next(){
    if(i<answers.length-1)void move(i+1)
    else if(answered!==answers.length)void move(answers.findIndex(a=>a===null))
    else confirming=true
  }
  async function leave(){
    if(pending)return
    pending=true
    try{await flush();finish()}
    catch(e){error=readable(e)}
    finally{pending=false}
  }
  async function submit(){
    if(pending||stopped()||answered!==answers.length)return
    pending=true;error='';clearTimeout(timer)
    try{
      if(inFlight)await inFlight
      if(stopped())return
      const result=await command({op:'submit',id:quiz.id,attempt:attempt.id,version,answers:[...answers]})
      outcome=result;mark=result.quiz.attempts.find(a=>a.id===attempt.id);sessionStorage.removeItem(key)
      window.scrollTo(0,0)
    }catch(e){error=readable(e)}
    finally{pending=false}
  }
</script>
<div class="work-area kid-work">
  <header class="topbar"><Brand/><span class="class-pill"><span class="work-name">{name}</span> · {quiz.makeupOpen?'Susulan':'Ke-'+attempt.number+' dari '+quiz.limit}</span></header>
  {#if outcome && mark}
    <section class="panel finish">
      <Icon icon={CircleCheck} size={44}/><h1>Kuis terkumpul!</h1><p>{quiz.title}</p>
      <div class="score">{mark.score}</div>
      <h2>{mark.correct} dari {quiz.size} jawaban benar</h2>
      {#if mark.late}<p><b>Terlambat</b> · Nilai asli {mark.rawScore}. Nilai susulan paling tinggi {lateCap}.</p>{/if}
      <p>Nilai terbaikmu {best(outcome.quiz.attempts)}.{mark.late?' Susulan sudah selesai.':outcome.quiz.status==='closed'||locked?' Kuis sudah ditutup.':attempt.number<outcome.quiz.limit?' Kamu masih bisa mencoba sekali lagi.':' Semua kesempatan sudah digunakan.'}</p>
      <button class="btn primary" on:click={()=>finish(outcome)}>Kembali ke kuis <Icon icon={ArrowRight} size={17}/></button>
    </section>
  {:else if locked}
    <section class="panel finish" role="status">
      <Icon icon={AlarmClock} size={46}/>
      <h1>{quiz.makeup?'Waktu susulan sudah habis':quiz.expired?'Waktu kuis sudah habis':'Kuis sudah ditutup'}</h1>
      <p>{quiz.title} · {dueText(quiz.makeup?.stoppedAt??quiz.makeup?.until??quiz.closedAt??quiz.dueAt)}</p>
      <p>{pending?'Sebentar, kami sedang memeriksa kirimanmu.':'Percobaan ini belum dikumpulkan. Kalau gurumu membuka kuis lagi, kamu bisa melanjutkan dari jawaban yang sudah tersimpan.'}</p>
      <button class="btn primary" disabled={pending} on:click={()=>finish()}>Kembali ke kuis</button>
    </section>
  {:else}
    <main class="work">
      <div class="spread">
        <button class="text-btn" disabled={pending} on:click={leave}><Icon icon={ArrowLeft} size={16}/> Simpan & keluar</button>
        <small class="rowcenter"><Icon icon={CloudCheck} size={16}/>{error?'Periksa koneksi':saving||dirty?'Menyimpan…':'Tersimpan'}</small>
      </div>
      {#if until}
        <div class="work-deadline" class:urgent={Date.parse(until)-now<=300000}>
          <span><Icon icon={AlarmClock} size={17}/>{quiz.makeupOpen?'Susulan sampai':'Kirim sebelum'} {dueText(until)}</span>
          <b>Sisa {remaining(until,now)}</b>
        </div>
      {/if}
      {#if quiz.makeupOpen}<p class="late-note">Kuis susulan · Kamu bisa mengirim satu kali. Nilai maksimal {lateCap}.</p>{/if}
      <div class="page-title"><h1>{quiz.title}</h1><span>{answered}/{quiz.size} dijawab</span></div>
      <progress max={quiz.size} value={answered}></progress>
      {#if error}
        <div class="error" role="alert">{error}
          <button class="text-btn" on:click={()=>finish()}>Kembali ke daftar</button>
        </div>
      {/if}
      {#if confirming}
        <section class="panel finish compact">
          <Icon icon={Send} size={38}/><h2>Kumpulkan jawaban?</h2>
          <p>Semua {quiz.size} soal terjawab. Setelah dikumpulkan, jawaban di percobaan ini tidak bisa diubah lagi.</p>
          <button class="btn primary full" disabled={pending} on:click={submit}>{pending?'Mengirim…':'Ya, kumpulkan'}</button>
          <button class="btn secondary full" disabled={pending} on:click={()=>confirming=false}>Periksa lagi</button>
        </section>
      {:else}
        <div class="work-grid">
          <section class="panel sum">
            <div class="label-top">SOAL {i+1} DARI {quiz.size}</div>
            <div class="expression" aria-live="polite">
              {pair[0]} <span>×</span> {pair[1]} <span>=</span>
              <input bind:this={input} value={answers[i]??''} aria-label="Jawaban" autocomplete="off" inputmode="numeric" maxlength="3" placeholder="?" disabled={pending}
                on:input={e=>edit(e.currentTarget.value)} on:keydown={e=>{if(e.key==='Enter'&&!pending)next()}}/>
            </div>
            <div class="numpad">
              {#each [1,2,3,4,5,6,7,8,9,-1,0,-2] as n}
                <button disabled={pending} aria-label={n===-1?'Kosongkan':n===-2?'Hapus satu angka':String(n)}
                  on:click={()=>edit(n===-1?'':n===-2?String(answers[i]??'').slice(0,-1):String(answers[i]??'')+n)}>
                  {#if n===-2}<Icon icon={Delete}/>{:else if n===-1}<small>Hapus</small>{:else}{n}{/if}
                </button>
              {/each}
            </div>
            <div class="spread">
              <button class="btn secondary" aria-label="Sebelumnya" disabled={pending||i===0} on:click={()=>move(i-1)}><Icon icon={ArrowLeft} size={18}/></button>
              <button class="btn primary" disabled={pending} on:click={next}>{i===quiz.size-1?(answered===quiz.size?'Kumpulkan':'Cari yang kosong'):'Selanjutnya'}<Icon icon={ArrowRight} size={17}/></button>
            </div>
          </section>
          <aside class="panel navigator">
            <h3>Nomor soal</h3>
            <div class="number-list">
              {#each answers as value,index}
                <button class:filled={value!==null} class:here={i===index} aria-label={'Soal '+(index+1)+(value!==null?' terjawab':' kosong')} disabled={pending} on:click={()=>move(index)}>{index+1}</button>
              {/each}
            </div>
            <small class="rowcenter"><Icon icon={Check} size={15}/> Hijau berarti sudah dijawab.</small>
            {#if quiz.note}<p class="note">{quiz.note}</p>{/if}
            {#if answered===quiz.size && i!==quiz.size-1}<button class="btn primary full" disabled={pending} on:click={()=>confirming=true}>Kumpulkan</button>{/if}
          </aside>
        </div>
      {/if}
    </main>
  {/if}
</div>

<style>
  .late-note{background:#fff1c7;color:#80500c;font-weight:750;padding:10px 15px;border-radius:12px;margin-top:10px}
  .work-name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:clamp(50px,20vw,260px)}
</style>
