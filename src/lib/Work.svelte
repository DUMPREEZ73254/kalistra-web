<script lang="ts">
  import { onDestroy, tick } from 'svelte'
  import { AlarmClock, ArrowLeft, ArrowRight, Check, Delete, CircleCheck, CloudCheck, Trophy } from 'lucide'
  import { type Attempt, type Result, type Summary, type Inputs, type Mark, best, deadlineFor, lateCap } from '../../backend/quiz'
  import { command, readable, remaining, dueText, clock } from './api'
  import Icon from './Icon.svelte'
  import Brand from './Brand.svelte'
  import QuizBuddy from './QuizBuddy.svelte'
  import StudentReview from './StudentReview.svelte'
  import { progressCheer, resultCheer } from './quizCheers'
  export let name:string
  export let pick:number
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
  let resultTitle:HTMLHeadingElement | undefined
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
      await tick()
      resultTitle?.focus({preventScroll:true})
      window.scrollTo(0,0)
    }catch(e){error=readable(e)}
    finally{pending=false}
  }
</script>
<div class="work-area kid-work">
  <header class="topbar"><Brand/><span class="class-pill"><span class="work-name">{name}</span> · {quiz.makeupOpen?'Susulan':'Ke-'+attempt.number+' dari '+quiz.limit}</span></header>
  {#if outcome && mark}
    <section class="panel finish celebration" aria-labelledby="quiz-sent">
      <QuizBuddy {pick} mode="result" message={resultCheer(name,mark.correct,quiz.size)}/>
      <div class="results-body">
        <h1 id="quiz-sent" tabindex="-1" bind:this={resultTitle}>Kuis terkumpul!</h1>
        <p class="which">{quiz.title}</p>
        <div class="result-stats">
          <div class="medallion">
            <span>Nilaimu</span>
            <strong class="score">{mark.score}</strong>
          </div>
          <div class="facts">
            <div><span class="check"><Icon icon={CircleCheck} size={20} weight={2.5}/></span>
              <span><b>{mark.correct} dari {quiz.size}</b> jawaban benar</span>
            </div>
            <div><span class="cup"><Icon icon={Trophy} size={20} weight={2.5}/></span>
              <span>Nilai terbaikmu <b>{best(outcome.quiz.attempts)}</b></span>
            </div>
          </div>
        </div>
        {#if mark.late}
          <p class="late-note"><b>Terlambat</b> · Nilai asli {mark.rawScore}. Nilai susulan paling tinggi {lateCap}.</p>
        {/if}
        <p>{mark.late?'Susulan sudah selesai.':outcome.quiz.status==='closed'||locked?'Kuis sudah ditutup.':attempt.number<outcome.quiz.limit?'Kamu masih bisa mencoba sekali lagi.':'Semua kesempatan sudah digunakan.'}</p>
        <div class="result-actions">
          <StudentReview quizId={quiz.id} attemptId={mark.id} {pick}/>
          <button class="btn primary full" on:click={()=>finish(outcome)}>Kembali ke kuis <Icon icon={ArrowRight} size={17}/></button>
        </div>
      </div>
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
        <section class="panel finish compact review">
          <QuizBuddy {pick} mode="check" message="Sudah kamu periksa? Kalau siap, yuk kirim!" />
          <h2>Kumpulkan jawaban?</h2>
          <p>Semua {quiz.size} soal terjawab. Setelah dikumpulkan, jawaban di percobaan ini tidak bisa diubah lagi.</p>
          <button class="btn primary full" disabled={pending} on:click={submit}>{pending?'Mengirim…':'Ya, kumpulkan'}</button>
          <button class="btn secondary full" disabled={pending} on:click={()=>confirming=false}>Periksa lagi</button>
        </section>
      {:else}
        <div class="work-grid" class:many={quiz.size>15}>
          <div class="companion-slot">
            <QuizBuddy {pick} {answered} message={progressCheer(answered,quiz.size,i)}/>
          </div>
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
                <button class:filled={value!==null} class:here={i===index} aria-current={i===index?"step":undefined} aria-label={'Soal '+(index+1)+(value!==null?' terjawab':' kosong')} disabled={pending} on:click={()=>move(index)}>{index+1}</button>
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
  .work-grid{grid-template-areas:'sum nav' 'sum friend';grid-template-rows:auto 1fr;row-gap:17px}
  .sum{grid-area:sum}
  .companion-slot{grid-area:friend;align-self:stretch;display:grid;min-width:0}
  .navigator{grid-area:nav;padding:22px}
  .navigator .note{margin-bottom:0}
  .work-grid .navigator{margin:0}
  .kid-work .finish.celebration,.kid-work .finish.review{padding:0;overflow:hidden;gap:0;margin:clamp(16px,4vh,56px) auto 32px}
  .work .finish.review{padding:0 26px 26px;gap:15px;margin:0 auto;width:100%}
  .review :global(.companion){align-self:center;width:calc(100% + 52px);margin-bottom:9px}
  .results-body{width:100%;padding:22px 28px 26px}
  .results-body h1{font-size:30px;outline:none}
  .results-body p{margin-inline:auto;font-size:15px}
  .results-body .which{font-weight:750;margin-top:3px}
  .results-body .late-note{margin-bottom:12px;font-size:14px}
  .result-actions{margin-top:18px;display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .result-actions .btn{margin-top:0}
  .result-stats,.facts>div,.facts>div>span:first-child,.medallion{display:flex;justify-content:center;align-items:center}
  .result-stats{gap:25px;margin:19px auto 20px}
  .medallion{flex-direction:column;width:118px;aspect-ratio:1;flex:none;
    border-radius:50%;background:#f1edff;box-shadow:inset 0 0 0 6px #d9d1ff,inset 0 0 0 10px white;color:#5a3dcb;font-size:14px;font-weight:850}
  .finish .result-stats .score{display:block;width:auto;height:auto;font:1000 44px/1 var(--round);color:inherit;
    background:none;box-shadow:none;margin:1px 0 0;letter-spacing:-.05em}
  .facts{display:grid;gap:14px;text-align:left;line-height:1.3;font-size:15px}
  .facts>div{gap:10px;justify-content:flex-start}
  .facts>div>span:first-child{flex:none;width:36px;height:36px;border-radius:12px}
  .facts b{font-weight:950}
  .check{background:#ddf9ee;color:#007a61}
  .cup{background:#fff2c9;color:#ab6106}
  @media(min-width:761px){
    .work-grid.many .navigator{padding:16px 20px}
    .work-grid.many .sum{align-self:stretch;max-height:560px;display:grid;grid-template-columns:minmax(0,1fr);align-content:space-evenly}
    .work-grid.many .sum .numpad{margin:0;width:100%}
    .work-grid.many .sum .expression{margin-block:14px}
    .work-grid.many .number-list{gap:6px;margin:12px auto}
    .work-grid.many .number-list button{aspect-ratio:auto;min-height:36px}
    .work-grid.many .note{margin-top:9px;padding:9px 12px}
  }
  @media(min-width:761px) and (max-height:810px){
    .kid-work .topbar{min-height:60px;padding-block:9px}
    .kid-work .work{padding-block:14px 20px}
    .work .work-deadline{margin-top:11px;padding-block:9px}
    .kid-work .work .page-title{margin-top:10px}
    .work progress{margin-bottom:12px}
    .kid-work .sum{padding-block:20px}
    .kid-work .sum .expression{margin:16px 0}
    .kid-work .sum .numpad{margin:14px auto 18px;gap:10px}
    .kid-work .sum .numpad button{min-height:48px}
    .work-grid .navigator{padding:18px 22px}
    .work-grid .number-list{margin:12px 0}
    .work-grid .number-list button{aspect-ratio:auto;min-height:40px}
    .work-grid .navigator .note{padding:10px;margin-top:10px}
    .kid-work .finish.celebration{margin-top:16px}
  }
  @media(max-width:760px){
    .work-grid{grid-template-areas:'friend' 'sum' 'nav';grid-template-rows:auto auto auto;row-gap:14px}
    .navigator{padding:18px}
    .kid-work .sum .expression{margin:13px 0 15px}
    .kid-work .sum .numpad{margin-top:12px}
    .work .finish.review{padding:0 18px 20px;gap:11px}
    .review :global(.companion){width:calc(100% + 36px)}
  }
  @media(max-width:760px) and (max-height:775px){
    .kid-work .topbar{min-height:54px;padding-block:8px}
    .kid-work .work{padding-top:10px}
    .kid-work .work .page-title{margin-top:10px}
    .work .work-deadline{margin-top:7px;padding-block:6px}
    .work progress{margin-bottom:6px}
    .kid-work .sum{padding-block:13px}
    .kid-work .sum .spread{margin-top:14px}
    .kid-work .sum .numpad{gap:9px;margin:10px 0 14px}
    .kid-work .sum .expression{margin:8px 0}
  }
  @media(max-width:480px){
    .kid-work .finish.celebration{margin-top:16px}
    .result-actions{grid-template-columns:1fr;gap:10px}
    .results-body{padding:18px 16px 23px}
    .results-body h1{font-size:26px}
    .result-stats{gap:14px;margin-block:16px}
    .medallion{width:96px;font-size:13px}
    .finish .result-stats .score{font-size:35px}
    .facts{font-size:14px;gap:10px}
    .facts>div{gap:8px}
    .facts>div>span:first-child{width:32px;height:32px}
  }
</style>
