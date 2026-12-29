<script lang="ts">
  import { CalendarClock } from 'lucide'
  import { fromWIB, dayWIB, minuteWIB } from '../../backend/quiz'
  import { clock } from './api'
  import Icon from './Icon.svelte'
  export let value:string
  export let makeup=false
  export let now=clock()
  let day=dayWIB(Date.parse(value)), time=minuteWIB(Date.parse(value))
  $: stamp=fromWIB(day,time)
  $: value=Number.isFinite(stamp)?new Date(stamp).toISOString():''
  function preset(delta:number){
    day=dayWIB(clock()+delta*86400000)
    time='23:59'
  }
</script>

<fieldset class="deadline-field">
  <legend><span><Icon icon={CalendarClock} size={17}/> {makeup?'Batas pengumpulan susulan':'Tenggat kuis'} <small>WIB</small></span></legend>
  <div class="due-inputs">
    <label>Tanggal tutup<input type="date" bind:value={day} min={dayWIB(now)} required/></label>
    <label>Jam tutup<input type="time" bind:value={time} required/></label>
  </div>
  <div class="quick-days">
    <button type="button" on:click={()=>preset(0)}>Hari ini</button>
    <button type="button" on:click={()=>preset(1)}>Besok</button>
    <button type="button" on:click={()=>preset(7)}>7 hari lagi</button>
  </div>
  {#if !value}<small class="warn">Lengkapi tanggal dan jam tutup.</small>
  {:else if stamp<=now}<small class="warn">Pilih waktu yang belum lewat.</small>
  {:else}<small>{makeup?'Susulan ditutup otomatis pada waktu ini. Tenggat awal tetap tercatat.':'Kuis otomatis ditutup pada waktu ini. Jawaban harus dikirim sebelum tenggat.'}</small>{/if}
</fieldset>

<style>
  .deadline-field{margin-top:22px;min-width:0}
  legend span{display:flex;align-items:center;gap:7px}
  legend span :global(svg){color:var(--accent)}
  legend small{font-size:11px;font-weight:750;background:var(--pale);color:#5d43c6;border-radius:6px;padding:2px 7px}
  .due-inputs{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin-top:10px}
  label{font-weight:600;font-size:13px;color:#535970;min-width:0}
  input{margin-top:6px;font-weight:600;font-size:14px;height:45px;color:var(--ink);background:#fff;min-width:0}
  .quick-days{display:flex;gap:7px;margin:10px 0}
  .quick-days button{font-size:12px;font-weight:650;color:#5b45bd;background:#f3f0ff;border:1px solid #eae6fd;padding:4px 10px;border-radius:8px}
  .quick-days button:hover{background:#e1dafd}
  small{font-size:12px}
  .warn{color:#ad4930}
  @media(max-width:490px){.due-inputs{gap:8px;grid-template-columns:1.25fr 1fr}input{padding:7px 5px;font-size:13px}.quick-days button{padding:5px 8px}}
  @media(max-width:360px){.due-inputs{grid-template-columns:1fr}}
</style>
