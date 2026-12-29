<script lang="ts">
  import { BookOpen, ChevronDown, CircleCheck, CircleX, Lightbulb, RotateCcw, X } from 'lucide'
  import { lateCap, type Review } from '../../backend/quiz'
  import { getReview, readable } from './api'
  import Buddy from './Buddy.svelte'
  import Icon from './Icon.svelte'

  export let quizId:string
  export let attemptId:string
  export let pick:number

  let request:Promise<Review> | null = null
  let panel:HTMLDialogElement
  let list:HTMLOListElement
  let wrongOnly=true
  let expanded:number | undefined

  function open(){
    wrongOnly=true
    expanded=undefined
    request=getReview(quizId,attemptId)
    if(!panel.open)panel.showModal()
  }

  function filter(wrong:boolean){
    wrongOnly=wrong
    expanded=wrong?undefined:0
    list.scrollTop=0
  }
</script>

<button class="see-answers" on:click={open} aria-haspopup="dialog">
  <Icon icon={BookOpen} size={18} weight={2.3}/> Lihat jawaban
</button>

<dialog class="answer-dialog" bind:this={panel} on:close={()=>request=null} aria-label="Jawaban saya">
  <header>
    <strong>Jawaban saya</strong>
    <button class="close" aria-label="Tutup pembahasan" on:click={()=>panel.close()}><Icon icon={X}/></button>
  </header>
  {#if request}
    {#await request}
      <div class="message" role="status"><div class="spin"></div>Membuka jawabanmu…</div>
    {:then result}
      {@const rows=result.rows.map((row,index)=>({...row,number:index+1,correct:row.answer===row.key}))}
      {@const wrong=rows.filter(row=>!row.correct)}
      {@const mistakes=wrongOnly && wrong.length>0}
      {@const example=expanded ?? wrong[0]?.number}
      <div class="recap">
        <div class="friend"><Buddy {pick} happy={!wrong.length}/></div>
        <div class="title">
          <h2>{result.title}</h2>
          <span>Percobaan {result.number} · Versi {result.edition??1}</span>
        </div>
        <div class="grade">Nilai <b>{result.score}</b></div>
      </div>
      {#if result.late}
        <div class="late">Susulan · Nilai asli {result.rawScore} · Nilai maksimal {lateCap}</div>
      {/if}
      <div class="feedback">
        {#if wrong.length}
          <b>{result.correct} dari {rows.length} benar.</b> Yuk, kita pelajari lagi!
        {:else}
          <b>Semua benar!</b> Kamu menjawab {rows.length} soal dengan tepat.
        {/if}
      </div>
      {#if wrong.length}
        <div class="filters" role="group" aria-label="Pilih soal">
          <button aria-pressed={mistakes} on:click={()=>filter(true)}>Yang salah <span>{wrong.length}</span></button>
          <button aria-pressed={!mistakes} on:click={()=>filter(false)}>Semua soal <span>{rows.length}</span></button>
        </div>
      {/if}
      <ol class="answers" bind:this={list} aria-label={mistakes?'Soal yang salah':'Semua soal'}>
        {#each (mistakes?wrong:rows) as row (row.number)}
          <li class:miss={!row.correct} value={row.number}>
            <div class="question">
              <span class="index">Soal {row.number}</span>
              <strong>{row.a} × {row.b}</strong>
              <span class="status">
                <Icon icon={row.correct?CircleCheck:CircleX} size={16} weight={2.5}/>
                {row.correct?'Benar':'Belum tepat'}
              </span>
            </div>
            <div class="comparison">
              <div class="given">Jawabanmu <b>{row.answer}</b></div>
              <div>Jawaban benar <b>{row.key}</b></div>
            </div>
            <button class="explain" aria-expanded={example===row.number} on:click={()=>expanded=example===row.number?0:row.number}>
              <Icon icon={Lightbulb} size={18}/> Cara menghitung
              <Icon icon={ChevronDown} size={17}/>
            </button>
            {#if example===row.number}
              <div class="lesson-step">
                <div class="dots" aria-hidden="true">
                  {#each Array(row.a) as _}
                    <div>{#each Array(row.b) as _}<i></i>{/each}</div>
                  {/each}
                </div>
                <div>
                  Ada {row.a} baris. Tiap baris berisi {row.b} titik.
                  <strong>{row.a===1?'1 × '+row.b:Array(row.a).fill(row.b).join(' + ')} = {row.key}</strong>
                </div>
              </div>
            {/if}
          </li>
        {/each}
      </ol>
    {:catch error}
      <div class="message">
        <span role="alert">{readable(error)}</span>
        <button class="see-answers" on:click={open}><Icon icon={RotateCcw} size={17}/>Coba lagi</button>
      </div>
    {/await}
  {/if}
</dialog>

<style>
  button.see-answers,.answer-dialog button{display:inline-flex;align-items:center;justify-content:center;
    gap:8px;font:850 14px/1.3 var(--round);margin:0}
  button.see-answers{padding:10px 15px;border-radius:13px;color:#5538be;background:#f0ebff;
    border:1px solid #dcd1ff;min-height:43px;white-space:nowrap}
  button.see-answers:hover,.answer-dialog .close:hover{background:#e5dcff}
  :global(body:has(.answer-dialog[open])){overflow:hidden}
  .answer-dialog{width:min(600px,calc(100% - 24px));max-width:none;max-height:min(90dvh,790px);
    border:0;border-radius:25px;box-shadow:0 22px 68px #24245240;background:white;color:var(--ink);
    padding:0;margin:auto;text-align:left;font:700 15px/1.45 var(--round);overflow:auto;overscroll-behavior:contain}
  .answer-dialog[open]{display:flex;flex-direction:column}
  .answer-dialog::backdrop{background:#23204080;backdrop-filter:blur(4px)}
  header,.recap,.filters,.question,.status,.lesson-step,.comparison>div{display:flex;align-items:center}
  header{justify-content:space-between;padding:15px 22px 12px}
  header strong{font-weight:950;font-size:21px;letter-spacing:-.035em}
  .close{width:38px;height:38px;border-radius:50%;background:#f4f3fc;color:#4a437a;flex:none}
  .recap{padding:14px 17px;background:linear-gradient(112deg,#e5f5ff,#f1ecff);border-radius:18px;gap:13px;margin:0 22px}
  .friend{width:58px;flex:none}
  .title{flex:1;min-width:0}
  .title h2{display:block;font-size:19px;margin:0 0 2px}
  .title span{color:#555881;font-size:13px}
  .grade{font-size:12px;color:#5637bc;text-align:center;background:white;padding:7px 14px;
    font-weight:850;border-radius:13px}
  .grade b{font-size:25px;font-weight:950;display:block;line-height:1.12}
  .late{margin:10px 22px 0;background:#fff3d4;color:#854704;padding:9px 13px;border-radius:12px;font-size:14px}
  .feedback{margin:15px 22px;color:#515772}
  .feedback b{font-weight:900;color:#242850}
  .filters{margin:0 22px 15px;gap:8px}
  .filters button{min-height:41px;background:#f1f0fa;color:#4d5272;padding:8px 15px;border-radius:13px;gap:7px}
  .filters button[aria-pressed=true]{background:#6045d7;color:white}
  .filters span{font-weight:950;border-radius:7px;background:#fff;padding:2px 6px;color:#5c40c5}
  .answers{list-style:none;margin:0;padding:16px 22px 21px;overflow-y:auto;overscroll-behavior:contain;
    background:#f7f8fd;border-top:1px solid #e6e6f3;min-height:min(210px,41dvh)}
  .answers li{background:white;border-radius:18px;padding:16px 18px;border:1px solid #e1e5ef;box-shadow:0 3px 0 #ededf6}
  .answers li+li{margin-top:14px}
  .question{gap:13px;flex-wrap:wrap}
  .index{font-weight:850;color:#585c7c;font-size:14px}
  .question strong{font-size:24px;font-weight:950;line-height:1.25;letter-spacing:-.03em}
  .status{font-size:13px;font-weight:850;padding:5px 10px;gap:6px;border-radius:20px;margin-left:auto}
  .comparison{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
  .comparison>div,.status{background:#e3f8f0;color:#0c7056}
  .comparison>div{justify-content:space-between;font-size:14px;padding:10px 15px;border-radius:12px;gap:5px}
  .comparison b{font-size:22px;font-weight:950;line-height:1.3}
  .miss .given,.miss .status{background:#ffefed;color:#b4393d}
  .answer-dialog .explain{color:#5738bb;width:100%;justify-content:flex-start;min-height:38px}
  .explain :global(svg:last-child){margin-left:auto}
  .explain[aria-expanded=true] :global(svg:last-child){transform:rotate(180deg)}
  .lesson-step{padding:16px;gap:18px;font-size:14px;color:#4b4777;background:#f2f0ff;border-radius:13px;margin-top:4px}
  .lesson-step strong{display:block;font-size:17px;font-weight:950;color:#392a91;margin-top:4px;overflow-wrap:anywhere}
  .dots,.dots>div{display:flex;gap:4px}
  .dots{flex:none;flex-direction:column;align-items:center;min-width:55px}
  .dots i{display:block;width:9px;height:9px;background:#7351da;border-radius:50%}
  .dots>div:nth-child(even) i{background:#109687}
  .message{display:flex;align-items:center;padding:25px 22px 38px;gap:14px;flex-direction:column;text-align:center}
  @media(max-width:520px){
    .answer-dialog{max-height:94dvh;border-radius:20px}
    header{padding:10px 14px}
    header strong{font-size:19px}
    .recap,.feedback,.filters,.late{margin-inline:13px}
    .recap{gap:9px;padding:11px}
    .friend{width:42px}
    .title h2{font-size:16px}
    .title span{font-size:12px}
    .grade{padding:6px 10px}
    .grade b{font-size:21px}
    .feedback{font-size:14px;margin-block:12px}
    .filters button{font-size:13px;padding:7px 10px;gap:5px;flex:1}
    .filters{margin-bottom:12px}
    .answers{padding:12px}
    .answers li{padding:13px}
    .comparison{gap:7px}
    .comparison>div{flex-direction:column;font-size:13px;justify-content:center;text-align:center;padding:9px 4px;gap:2px}
    .question{gap:8px}
    .index,.status{font-size:12px}
    .question strong{font-size:21px}
    .status{padding:5px 7px;gap:4px}
    .lesson-step{flex-direction:column;gap:11px;text-align:center;padding:13px 9px}
    .dots i{width:8px;height:8px}
  }
  @media(max-height:530px){
    .answer-dialog[open]{display:block}
    .answer-dialog header{position:sticky;top:0;background:white}
    .answers{overflow:visible}
  }
</style>
