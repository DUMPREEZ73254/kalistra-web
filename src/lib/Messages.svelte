<script lang="ts">
  import { tick } from 'svelte'
  import { ArrowLeft, ArrowRight, Bell, BellRing, BookOpen, CalendarClock, Check, CheckCheck, ChevronDown, ChevronRight, CircleCheck, MailOpen, MessageCircle, MessagesSquare, Send, X } from 'lucide'
  import { canStart, deadlineFor, lateCap, type Student, type Summary } from '../../backend/quiz'
  import { studentState, replies, messageLimit, type MailCommand } from '../../backend/mail'
  import { dueText, readable } from './api'
  import { monitorPath } from './navigation'
  import { teacherAlerts, studentAlerts, shortTime } from './monitor'
  import Icon from './Icon.svelte'

  import { directory, type Directory } from './directory'
  export let group:Directory=directory([])
  export let quizzes:Summary[]
  export let student:Student|undefined=undefined
  export let busy:boolean
  export let deliver:(cmd:MailCommand)=>Promise<void>
  export let begin:((q:Summary)=>void)|undefined=undefined

  const announcement={makeup:'Susulan dibuka',new:'Kuis baru',reopened:'Kuis dibuka lagi',deadline:'Tenggat berubah'}
  const ask='Ada yang membuatmu kesulitan mengerjakan kuis ini? Ceritakan di sini supaya Bapak atau Ibu Guru bisa membantumu.'
  const cheer='Terima kasih sudah memberi kabar. Kita bisa membahasnya bersama di kelas, ya!'
  const reminder='Yuk, kerjakan dan kumpulkan kuismu sebelum waktunya habis. Kalau ada kesulitan, beri tahu Bapak atau Ibu Guru, ya!'
  let popup:HTMLDialogElement, body:HTMLDivElement
  let id='', batch=false, names:Student[]=[], chosen:Student[]=[], showing=false
  let draft='', info='', error='', requestId='', intent:'remind'|'followup'|'direct'='direct'
  let entry=0
  let quick=false, sending=false
  $: staff=student?null:teacherAlerts(quizzes,group)
  $: child=student?studentAlerts(quizzes,student):null
  $: count=child?.count??staff?.count??0
  $: q=quizzes.find(t=>t.id===id)
  $: row=q&&!batch&&names[0]?studentState(q,names[0]):undefined
  $: unread=row&&(student?(row.unreadMessages||row.unreadNotice):row.unreadReplies)
  $: title=!id?'Notifikasi':student?'Pesan dengan guru':batch?(intent==='remind'?'Ingatkan siswa':'Tanya kendala'):'Pesan untuk '+group.label(names[0]??'')
  $: if(id && !q && popup?.open)inbox()
  function reset(){
    entry++
    quick=false;sending=false
    info='';error='';draft='';names=[];chosen=[];batch=false;id=''
    requestId=crypto.randomUUID()
  }
  function inbox(){
    reset()
    showing=true
    if(!popup.open)popup.showModal()
    if(body)body.scrollTop=0
  }
  async function toLatest(opening=false){
    await tick()
    if(!body)return
    if(!opening){body.scrollTop=body.scrollHeight;return}
    body.scrollTop=0
    const last=body.querySelector('.bubble:last-child')
    if(last){
      const delta=last.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom
      body.scrollTop=Math.max(0,delta+64)
    }
  }
  async function read(quiz:Summary,name:Student){
    const current=entry
    const seen=studentState(quiz,name)
    if(!(student?seen.unreadMessages||seen.unreadNotice:seen.unreadReplies))return
    error=''
    try{
      await deliver({op:'read',id:quiz.id,student:name,through:seen.last?.id,noticeAt:student?quiz.notice?.at:undefined})
    }catch(e){if(entry===current)error=readable(e)}
  }
  export function open(quiz:Summary,recipients:Student[],group=false){
    if(busy||!recipients.length)return
    reset()
    showing=true
    id=quiz.id
    names=recipients;batch=group
    chosen=group?recipients.filter(n=>!studentState(quiz,n).contacted):[...recipients]
    const first=studentState(quiz,recipients[0]!)
    intent=!group&&first.status==='done'?'direct':quiz.status==='active'?'remind':'followup'
    if(!student){
      draft=!batch&&first.last?'':intent==='remind'?reminder:intent==='followup'?ask:''
    }
    if(!popup.open)popup.showModal()
    if(!batch)void read(quiz,recipients[0]!)
    void toLatest(true)
  }
  function write(text:string){
    requestId=crypto.randomUUID()
    draft=text;info='';error=''
  }
  function chooseReply(choice:string){
    write(choice)
    quick=false
    void toLatest()
  }
  function toggle(name:Student){
    chosen=chosen.includes(name)?chosen.filter(n=>n!==name):[...chosen,name]
    write(draft)
  }
  async function submit(){
    if(busy||sending||!q||!chosen.length||!draft.trim())return
    const current=entry
    info='';error='';sending=true;quick=false
    try{
      if(student)await deliver({op:'reply',id:q.id,requestId,text:draft})
      else await deliver({op:'contact',id:q.id,requestId,text:draft,students:chosen,purpose:intent})
      if(current!==entry)return
      write('')
      info=student?'Pesanmu sudah terkirim ke guru.':batch?'Pesan terkirim ke '+chosen.length+' siswa.':'Pesan terkirim ke '+group.label(chosen[0]!)+'.'
      await toLatest()
    }catch(e){
      if(current===entry){error=readable(e);await toLatest()}
    }finally{if(current===entry)sending=false}
  }
</script>

<button class="mail-bell" class:bell-active={count>0} on:click={inbox} disabled={busy}
    aria-haspopup="dialog" aria-label={'Notifikasi'+(count?', '+count+(student?' belum dibaca':' perlu perhatian'):'')} title="Notifikasi">
  <Icon icon={count?BellRing:Bell} size={20} weight={2.15}/>
  {#if count}<span>{count>99?'99+':count}</span>{/if}
</button>
<dialog class="mail-box" class:kid-box={!!student} bind:this={popup} on:close={()=>{showing=false;reset()}}
  aria-labelledby="box-title">
  <div class="box-head">
    {#if id}<button class="square" disabled={busy} aria-label="Kembali ke notifikasi" on:click={inbox}><Icon icon={ArrowLeft} size={18}/></button>
    {:else}<div class="mail-logo"><Icon icon={BellRing} size={21}/></div>{/if}
    <div class="grow"><h2 id="box-title">{title}</h2>
      {#if !id}<small>{student?(count?count+' belum dibaca':'Kabar kuis dan pesan guru'):(count?count+' perlu perhatian':'Kabar pengumpulan dan pesan siswa')}</small>{/if}
    </div>
    <button class="square" aria-label="Tutup notifikasi" on:click={()=>popup.close()}><Icon icon={X} size={18}/></button>
  </div>
  <div class="box-body" bind:this={body}>
    {#if showing && !id}
      {#if child && student}
        {#each child.items as item (item.q.id)}
          {@const event=item.q.notice}
          {@const showEvent=item.row.unreadNotice||(!item.row.messages.length&&event)}
          {@const msg=item.row.last}
          <button class="mail-item" class:fresh={!!item.unread} disabled={busy} on:click={()=>open(item.q,[student!])}>
            <span class={'mail-tile '+(msg?'sea':'sun')}><Icon icon={msg?MessageCircle:BookOpen} size={21}/></span>
            <span class="grow">
              <span class="mail-caption">
                {#if showEvent && event}{item.row.sent.length&&!item.row.unreadNotice?'Kuis terkumpul':item.row.current&&!item.row.unreadNotice?'Kuis sedang dikerjakan':announcement[event.kind]}{#if item.row.unreadMessages} · {/if}{/if}
                {#if item.row.unreadMessages}Pesan guru{:else if !showEvent}Pesan dengan guru{/if}
              </span>
              <strong>{item.q.title}</strong>
              {#if msg}<span class="mail-preview">{msg.from==='student'?'Kamu · ':''}{msg.text}</span>{/if}
              <small>{item.q.status==='closed'?'Kuis sudah ditutup':item.q.makeupOpen?'Susulan sampai '+dueText(deadlineFor(item.q)):msg?shortTime(item.at):'Kirim sebelum '+dueText(item.q.dueAt)}</small>
            </span>
            {#if item.unread}<span class="mail-dot"></span>{/if}<Icon icon={ChevronRight} size={17}/>
          </button>
        {:else}
          <div class="box-empty"><Icon icon={MailOpen} size={34}/><b>Belum ada kabar baru</b><p>Nanti, kuis baru dan pesan gurumu muncul di sini.</p></div>
        {/each}
      {:else if staff}
        {#each staff.incoming as note (note.q.id+note.row.name)}
          <button class="mail-item fresh" disabled={busy} on:click={()=>open(note.q,[note.row.name])}>
            <span class="mail-tile sea"><Icon icon={MessagesSquare} size={21}/></span>
            <span class="grow"><span class="mail-caption">Pesan dari {group.label(note.row.name)}</span><strong>{note.q.title}</strong>
              <span class="mail-preview">{note.row.lastReply?.text}</span><small>{shortTime(note.row.lastReply!.at)}</small></span>
            <span class="mail-dot"></span><Icon icon={ChevronRight} size={17}/>
          </button>
        {/each}
        {#each staff.pending as alert (alert.q.id)}
          <a class="mail-item" href={monitorPath(alert.q.id)} on:click={()=>popup.close()}>
            <span class="mail-tile sun"><Icon icon={CalendarClock} size={21}/></span>
            <span class="grow"><span class="mail-caption">{alert.q.makeupOpen?'Susulan dibuka':alert.q.status==='closed'?'Kuis ditutup':'Kuis aktif'} · {alert.unanswered.length} perlu dihubungi</span>
              <strong>{alert.q.title}</strong>
              <span class="mail-preview">{alert.unanswered.map(r=>group.label(r.name)).join(', ')} belum mengumpulkan.</span>
              <small>Buka Monitoring</small>
            </span>
            <Icon icon={ChevronRight} size={17}/>
          </a>
        {/each}
        {#if !staff.count}
          <div class="box-empty"><Icon icon={CircleCheck} size={34}/><b>Tidak ada pemberitahuan baru</b><p>Lihat semua status dan riwayat pesan di Monitoring.</p></div>
        {/if}
        <a class="text-btn inbox-more" href={monitorPath()} on:click={()=>popup.close()}>Buka Monitoring <Icon icon={ArrowRight} size={16}/></a>
      {/if}
    {:else if q}
      <div class="mail-quiz">
        <Icon icon={BookOpen} size={19}/>
        <div class="grow">
          <strong title={q.title}>{q.title}</strong>
          <small>{q.status==='closed'?'Kuis sudah ditutup':q.makeupOpen?'Susulan sampai '+dueText(deadlineFor(q))+' · Nilai maksimal '+lateCap:student?'Kirim sebelum '+dueText(q.dueAt):'Tenggat · '+dueText(q.dueAt)}</small>
        </div>
        {#if student && row && canStart(q)}
          <button class="text-btn" disabled={busy} on:click={()=>{popup.close();begin?.(q!)}}>
            {row.current?'Lanjutkan':q.makeupOpen?'Mulai susulan':row.sent.length?'Coba lagi':'Mulai kuis'} <Icon icon={ArrowRight} size={15}/>
          </button>
        {/if}
      </div>
      {#if batch}
        <p class="batch-note">Setiap siswa mendapat pesan terpisah. Nama yang sudah berkirim pesan tidak dipilih otomatis.</p>
        <div class="mail-choices">
          {#each names as name}
            <button aria-pressed={chosen.includes(name)} disabled={busy||!!info} on:click={()=>toggle(name)}>
              {#if chosen.includes(name)}<Icon icon={Check} size={15}/>{/if}{group.label(name)}
            </button>
          {/each}
        </div>
      {:else if row}
        <div class="mail-history">
          {#each row.messages as msg (msg.id)}
            {@const own=msg.from===(student?'student':'teacher')}
            <div class="bubble" class:own>
              <b>{own?'Kamu':student?'Guru':group.label(row.name)}</b>
              <p>{msg.text}</p>
              <small>{shortTime(msg.at)}{#if own} · <Icon icon={msg.readAt?CheckCheck:Check} size={14}/>{msg.readAt?'Dibaca':'Terkirim'}{/if}</small>
            </div>
          {:else}
            <p>{student?'Butuh bantuan? Tulis pesan untuk gurumu di bawah ini.':'Belum ada percakapan tentang kuis ini.'}</p>
          {/each}
        </div>
        {#if unread && !busy}
          <button class="text-btn mark-mail" on:click={()=>read(q!,row!.name)}><Icon icon={CheckCheck} size={16}/> Tandai dibaca</button>
        {/if}
      {/if}
      {#if !student && !(batch && info)}
        <div class="mail-compose">
          <div class="field-line"><label for="teacher-note">Pesan guru</label><small>{draft.length}/{messageLimit}</small></div>
          <div class="mail-choices templates">
            {#if intent==='remind'}<button disabled={busy} on:click={()=>write(reminder)}>Ingatkan</button>{/if}
            <button disabled={busy} on:click={()=>write(ask)}>Tanya kendala</button>
            <button disabled={busy} on:click={()=>write(cheer)}>Tanggapi</button>
          </div>
          <textarea id="teacher-note" rows="3" disabled={busy} maxlength={messageLimit} value={draft} on:input={e=>write(e.currentTarget.value)} placeholder="Tulis pesan singkat untuk siswa…"></textarea>
          <button class="btn primary send-mail" disabled={busy||!draft.trim()||!chosen.length} on:click={submit}>
            <Icon icon={Send} size={17}/>{batch?'Kirim ke '+chosen.length+' siswa':'Kirim pesan'}
          </button>
        </div>
      {/if}
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      {#if info}<p class="success" role="status"><Icon icon={CircleCheck} size={17}/>{info}</p>{/if}
      {#if batch && info}<button class="btn primary send-mail" on:click={()=>popup.close()}>Selesai</button>{/if}
    {/if}
  </div>
  {#if student && q && showing}
    <div class="student-compose">
      <div class="field-line">
        <label for="student-note">{row?.lastSent?'Balas guru':'Pesan untuk guru'}</label>
        <button class="quick-toggle" aria-expanded={quick} disabled={sending} on:click={()=>quick=!quick}>
          Balasan cepat <Icon icon={ChevronDown} size={16}/>
        </button>
      </div>
      {#if quick}
        <div class="mail-choices">
          {#each replies as choice}
            {#if choice!==replies[4]||(q.status==='active'&&!row?.sent.length)}
              <button aria-pressed={draft===choice} on:click={()=>chooseReply(choice)}>{choice}</button>
            {/if}
          {/each}
        </div>
      {/if}
      <textarea id="student-note" rows="2" disabled={sending} maxlength={messageLimit} aria-describedby="note-tip note-size"
        placeholder="Ketik pesanmu di sini…" value={draft} on:focus={()=>quick=false} on:input={e=>write(e.currentTarget.value)}></textarea>
      <div class="student-hint">
        <small id="note-tip">Jangan tulis alamat atau nomor HP, ya.</small>
        <small id="note-size">{draft.length}/{messageLimit}</small>
      </div>
      <button class="btn primary send-mail" disabled={busy||sending||!draft.trim()} on:click={submit}>
        <Icon icon={Send} size={17}/>{sending?'Mengirim…':'Kirim ke guru'}
      </button>
    </div>
  {/if}
</dialog>
