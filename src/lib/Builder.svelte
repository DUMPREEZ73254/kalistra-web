<script lang="ts">
  export let count:number
  import { CalendarClock, PencilLine, Save, Send, Check, Minus, Plus, UsersRound, LockKeyhole, Info, ChevronDown, Shuffle, Layers, ClipboardPenLine } from 'lucide'
  import { defaultDue, composition, maxSize, packLevel, type Command, type Summary } from '../../backend/quiz'
  import Deadline from './Deadline.svelte'
  import { readable, clock, dueText } from './api'
  import Icon from './Icon.svelte'
  export let seed: Summary | null
  export let copy: boolean
  export let send: (cmd: Command)=>Promise<void>
  export let busy:boolean
  export let now:number
  let dueAt=(!copy&&seed?.dueAt)||defaultDue(clock())
  const revising=!!seed && !copy && seed.status!=='draft'
  const secondUsed=!!(revising && seed?.attempts.some(a=>a.number===2))
  const requestId=crypto.randomUUID()
  let title=seed?(copy?('Salinan '+seed.title).slice(0,80):seed.title):''
  let packs=seed?[...seed.packs]:[1,2,5]
  let size=seed?.size??10, limit=seed?.limit??2, note=seed?.note??''
  let error='', nameInput:HTMLInputElement
  let lastDue=dueAt
  $: if(lastDue!==dueAt){
    lastDue=dueAt
    if(error.includes('tenggat')||error.startsWith('Tenggat')||error.startsWith('Isi tanggal'))error=''
  }
  $: cap=maxSize(packs)
  $: mix=composition(packs,size)
  $: choices=[10,15,20,25].filter(n=>n<=cap)
  function toggle(n:number){
    if(packs.length===1 && packs[0]===n){error='Pilih minimal satu paket. Tambahkan paket lain sebelum melepasnya.';return}
    packs=packs.includes(n)?packs.filter(k=>k!==n):[...packs,n].sort((a,b)=>a-b)
    size=Math.min(size,maxSize(packs));error=''
  }
  async function save(publish:boolean) {
    if(busy)return
    error=''
    if(!title.trim()){error='Isi nama kuis terlebih dahulu.';nameInput.focus();return}
    if(!dueAt){error='Isi tanggal dan jam tutup kuis.';return}
    if(publish && Date.parse(dueAt)<=clock() && !(revising&&seed?.dueAt===dueAt)){
      error='Tenggat sudah lewat. Pilih tanggal dan jam baru.';return
    }
    const settings={title,packs,size,limit,note,dueAt}
    try{
      if(revising && seed){
        await send({op:'revise',id:seed.id,settings,edition:seed.edition??1})
        return
      }
      await send(seed && !copy?{op:'edit',id:seed.id,settings,publish}:{op:'create',settings,publish,requestId})
    }catch(e){error=readable(e)}
  }
</script>

<div class="page-title">
  <div><h1>{revising?'Ralat kuis':seed&&!copy?'Edit draf':copy?'Duplikat kuis':'Deploy Kuis'}</h1>
    <p>{revising?'Sesuaikan pengaturan untuk percobaan berikutnya.':'Atur paket perkalian dan bagikan kuis ke seluruh kelas.'}</p>
  </div>
  <div class="class-pill"><Icon icon={UsersRound} size={17}/> Kelas 3 SD <span>·</span> {count} siswa</div>
</div>
{#if revising && seed}
  <div class="revision-hint">
    <Icon icon={PencilLine} size={19}/>
    <div><b>Ralat versi {seed.edition??1} · {seed.manualClosed?'Kuis ditutup oleh guru':Date.parse(dueAt)<=now?'Tenggat sudah lewat':'Kuis aktif hingga tenggat'}</b>
      <p>Soal, jawaban, dan nilai dari percobaan yang sudah dimulai tetap tersimpan. Perubahan tenggat berlaku untuk semua siswa, termasuk yang sedang mengerjakan. Pengaturan soal yang baru berlaku pada percobaan berikutnya.</p>
    </div>
  </div>
{/if}
<div class="builder">
  <section class="panel maker">
    <h2><Icon icon={ClipboardPenLine} size={21}/> Pengaturan kuis</h2>
    <div class="line"></div>
    <div class="field">
      <div class="field-line"><label for="title">Nama kuis</label><small>{title.length}/80</small></div>
      <input id="title" bind:this={nameInput} bind:value={title} placeholder="Contoh: Kuis 1, Tugas 2, atau Quest 3" maxlength="80" autocomplete="off"/>
    </div>
    <fieldset class="field">
      <legend>Paket perkalian</legend>
      <div class="field-line"><small>Pilih satu atau beberapa paket.</small>
        <button class="text-btn" on:click={()=>{packs=packs.length===10?[1]:[1,2,3,4,5,6,7,8,9,10];size=Math.min(maxSize(packs),size); error=''}}>{packs.length===10?'Sisakan ×1':'Pilih semua'}</button>
      </div>
      <div class="packs">
        {#each Array(10) as _,i}
          <button type="button" on:click={()=>toggle(i+1)} aria-pressed={packs.includes(i+1)} class:on={packs.includes(i+1)} title={'Perkalian '+(i+1)+' · '+packLevel(i+1)}>
            ×{i+1}
            {#if packs.includes(i+1)}<span><Icon icon={Check} size={11} weight={3}/></span>{/if}
          </button>
        {/each}
      </div>
    </fieldset>
    <div class="cols">
      <fieldset class="field">
        <legend>Jumlah soal</legend>
        <div class="stepper">
          <button aria-label="Kurangi soal" disabled={size<=10} on:click={()=>size--}><Icon icon={Minus} size={17}/></button>
          <b aria-live="polite">{size}</b>
          <button aria-label="Tambah soal" disabled={size>=cap} on:click={()=>size++}><Icon icon={Plus} size={17}/></button>
        </div>
        <div class="presets">
          {#if cap===10}<small>1 paket memuat 10 soal.</small>
          {:else}{#each choices as num}<button class:on={num===size} on:click={()=>size=num} aria-label={num+' soal'}>{num}</button>{/each}{/if}
        </div>
      </fieldset>
      <fieldset class="field">
        <legend>Kesempatan</legend>
        <div class="switch attempts">
          {#each [1,2] as n}<button disabled={n===1&&secondUsed} class:chosen={limit===n} aria-pressed={limit===n} on:click={()=>limit=n}>{n} kali</button>{/each}
        </div>
        <small>{secondUsed?'Percobaan kedua sudah dipakai.':limit===2?'Nilai tertinggi dipakai.':'Sekali mengumpulkan.'}</small>
      </fieldset>
    </div>
    <Deadline bind:value={dueAt} {now}/>
    <div class="field last">
      <div class="field-line"><label for="note">Catatan guru <span>(opsional)</span></label><small>{note.length}/350</small></div>
      <textarea id="note" bind:value={note} placeholder="Tulis petunjuk untuk siswa…" rows="3" maxlength="350"></textarea>
    </div>
  </section>
  <aside class="builder-side">
    <section class="ticket">
      <div class="ticket-art" aria-hidden="true"><div>×</div><i>+</i><b></b></div>
      <div class="overline">RINGKASAN KUIS</div>
      <h2>{title.trim()||'Kuis baru'}</h2>
      <div class="ticket-line">{packs.length} paket <span>·</span> {size} soal <span>·</span> {limit}× kesempatan</div>
      <div class="ticket-date"><Icon icon={CalendarClock} size={16}/> {dueText(dueAt)}</div>
      <div class="ticket-bottom"><Icon icon={Shuffle} size={17}/> Diacak untuk setiap siswa</div>
    </section>
    <section class="panel mix">
      <div class="spread"><h3>Kesulitan otomatis</h3><span class={'tag '+mix.level}>{mix.level}</span></div>
      <div class="bar" aria-label="Komposisi soal">
        {#each mix.bars as bar}{#if bar.count}<i class={bar.key} style:width={bar.percent+'%'}></i>{/if}{/each}
      </div>
      {#each mix.bars as bar}
        <div class="mix-row"><i class={'dot '+bar.key}></i>{bar.key}<span>{bar.count} soal</span><b>{bar.percent}%</b></div>
      {/each}
      <details>
        <summary><Icon icon={Info} size={15}/> Cara menentukan tingkat <Icon icon={ChevronDown} size={14}/></summary>
        <p>×1, ×2, ×5, ×10 mudah. ×3, ×4, ×6 sedang. ×7, ×8, ×9 sulit.</p>
        <p>Tanpa paket sulit, tingkat sedang dipilih jika jumlah soal sedang melebihi mudah. Jika ada soal sulit, hasilnya sedang saat minimal separuh soal mudah, dan sulit jika sisanya lebih dominan.</p>
        <div class="qty">{#each mix.parts as part}<span>×{part.pack} · {part.n} soal</span>{/each}</div>
      </details>
    </section>
    <div class="notice"><Icon icon={LockKeyhole} size={17}/><span>Soal dan kunci baru bisa dilihat setelah siswa mengumpulkan jawaban.</span></div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="btn primary full" disabled={busy} on:click={()=>save(true)}><Icon icon={revising?Save:Send} size={18}/>{busy?'Menyimpan…':revising?'Simpan ralat':'Deploy kuis'}</button>
    {#if !revising}<button class="btn secondary full" disabled={busy} on:click={()=>save(false)}><Icon icon={Save} size={18}/> Simpan draf</button>{/if}
    {#if seed}<a class={revising?'btn secondary full':'rowcenter text-btn'} href="#/kuis">Batal</a>{/if}
    <small class="center rowcenter"><Icon icon={Layers} size={14}/> Batas saat ini {cap} soal unik</small>
  </aside>
</div>
