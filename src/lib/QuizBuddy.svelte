<script lang="ts">
  import { onDestroy } from 'svelte'
  import { Hand } from 'lucide'
  import { mascots } from '../../backend/mascot'
  import Buddy, { coats } from './Buddy.svelte'
  import Icon from './Icon.svelte'

  export let pick:number
  export let message:string
  export let mode:'work'|'check'|'result' = 'work'
  export let answered = 0

  const accents = ['#de812a','#efd2c2','#a95c37','#51ae68','#253e75']
  const tummies = ['#fff0c9','#ffe2df','#ffdfb8','#e5f8a8','#fff']
  const cheers = ['Tos! Aku di sini menemanimu.', 'Hore! Kita satu tim!', 'Tos dulu! Kamu pasti bisa!']
  const colors = ['#ff7477','#8062ef','#ffbc32','#15b28b','#f386c2']
  let last = answered, waving = false, taps = 0, highFive = false
  let timer:ReturnType<typeof setTimeout>
  $: coat = coats[pick]
  $: shade = accents[pick]
  $: celebration = mode === 'result'
  $: if (answered !== last) {
    if (answered > last) react(false)
    last = answered
  }

  function react(tapped:boolean) {
    clearTimeout(timer)
    if (tapped) taps++
    highFive = tapped
    waving = true
    timer = setTimeout(() => {waving = highFive = false}, tapped ? 2200 : 660)
  }
  onDestroy(() => clearTimeout(timer))
</script>

<div class="companion" class:working={mode==='work'} class:celebration class:review={mode==='check'} class:waving>
  <svg class="hills" viewBox="0 0 340 190" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d="M-10 43Q1 25 15 32C18 4 55 4 63 27Q90 23 94 44H-10Z" fill="#fff" opacity=".8"/>
    <path d="M233 34Q242 19 258 22Q276 -10 300 12Q326 -2 332 21Q347 20 351 34Z" fill="white" opacity=".72"/>
    <path d="M-10 150Q56 112 170 156Q281 94 360 133V200H-10Z" fill="#80daca"/>
    <path d="M0 151Q86 111 241 167Q297 134 345 152V193H0Z" fill="#b7eb7c"/>
    <path d="M-10 184Q55 137 164 172Q280 141 350 168V196H-10Z" fill="#85d993"/>
    <path d="M-5 186Q123 160 253 189Q300 163 347 186V199H-5Z" fill="#66c998"/>
    {#each [[13,164],[180,171],[315,155],[291,178],[37,184]] as pos}
      <g transform={'translate('+pos[0]+' '+pos[1]+')'}>
        {#each [0,72,144,216,288] as deg}<circle cy="-3.5" r="2.9" fill="#fff" transform={'rotate('+deg+')'}/>{/each}
        <circle r="2.7" fill="#ffb232"/>
      </g>
    {/each}
  </svg>

  <svg class="pal" viewBox="0 0 184 202" preserveAspectRatio="xMidYMax meet" fill="none" aria-hidden="true">
    <ellipse cx="91" cy="191" rx="70" ry="9" fill="#277761" opacity=".21"/>
    {#key taps}
      <g class="body">
        <g class="arm">
          <path d="M116 139Q146 143 151 115" stroke={coat} stroke-width="24" stroke-linecap="round"/>
          <ellipse cx="153" cy="111" rx="18" ry="22" fill={coat} transform="rotate(23 153 111)"/>
          {#if pick===4}
            <path d="M146 116Q157 112 158 99" stroke="#617bc5" stroke-width="5" stroke-linecap="round"/>
          {:else}
            <g transform="rotate(20 153 110)">
              <ellipse cx="153" cy="116" rx="9.5" ry="7.7" fill={pick===3?shade:'#ff9397'}/>
              {#each [144,153,162] as x}
                <circle cx={x} cy={x===153?100:104} r="3.6" fill={pick===3?shade:'#ff9397'}/>
              {/each}
            </g>
          {/if}
        </g>
        <path d="M51 122Q37 148 43 170C47 194 128 195 133 166Q136 142 121 119Z" fill={coat}/>
        <ellipse cx="88" cy="156" rx="31" ry="29" fill={tummies[pick]}/>
        {#each [55,120] as x}
          <g transform={'rotate('+(x<90?-19:19)+' '+x+' 181)'}>
            <ellipse cx={x} cy="181" rx="23" ry="14" fill={pick===4?'#ffb541':coat}/>
            <path d={'M'+(x-6)+' 178v-4m8 3v-5'} stroke={pick===4?'#ea8227':shade} stroke-width="3" stroke-linecap="round"/>
          </g>
        {/each}
        <path d="M60 120L87 146L115 120" stroke="#7353df" stroke-width="12" stroke-linejoin="round"/>
        <circle cx="87" cy="149" r="17" fill="#ee9521"/>
        <circle cx="87" cy="147" r="16" fill="#ffdb52" stroke="#fff3ae" stroke-width="2.5"/>
        <path d="M87 135L90.5 142L98 143.5L92.5 149L94 157L87 153L80 157L81.5 149L76 143.5L84 142Z" fill="#f1951e"/>
        <g class="head">
          <svg x="14" y="-2" width="148" height="144" viewBox="0 0 148 144">
            <Buddy {pick} lively happy={waving || celebration}/>
          </svg>
        </g>
        {#if !celebration}
          <g transform="rotate(-20 37 145)">
            <path d="M27 106L37 84L47 106Z" fill="#ffedca"/>
            <path d="M33 93L37 84L41 93Z" fill="#34335e"/>
            <rect x="27" y="106" width="20" height="63" rx="3" fill="#ffb633"/>
            <path d="M32 108V162" stroke="#ffe269" stroke-width="6"/>
            <rect x="27" y="163" width="20" height="13" rx="4" fill="#ff7d93"/>
            <rect x="27" y="158" width="20" height="8" rx="2" fill="#8365e7"/>
          </g>
        {/if}
        <ellipse cx="41" cy="143" rx="20" ry="16" fill={coat} stroke={shade} stroke-width="2" transform="rotate(-22 41 143)"/>
        <path d="M29 141L32 144M36 138L39 141" stroke={shade} stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="stars">
        {#each [[20,56,1],[148,26,.83],[162,59,.6]] as star}
          <path transform={'translate('+star[0]+' '+star[1]+') scale('+star[2]+')'} d="M0-14Q2-2 12 0Q2 2 0 14Q-2 2-12 0Q-2-2 0-14" fill="#ffcd35" stroke="white" stroke-width="2"/>
        {/each}
      </g>
    {/key}
  </svg>

  {#if celebration || highFive}
    {#key taps}
      <svg class="confetti" viewBox="0 0 360 184" preserveAspectRatio="none" aria-hidden="true">
        {#each Array(23) as _,i}
          <g transform={'translate('+(9 + (i*73)%344)+' '+(6+(i*41)%174)+')'}>
            <rect width={i%3?5:8} height={i%3?10:8} rx={i%3?1.7:4} fill={colors[i%colors.length]}
              style={'--angle:'+(i*67)+'deg;--delay:'+(i%6)*.06+'s'}/>
          </g>
        {/each}
      </svg>
    {/key}
  {/if}

  <div class="words">
    <span class="bubble" aria-live="polite" aria-atomic="true">
      {highFive ? cheers[(taps-1)%cheers.length] : message}
    </span>
    {#if mode!=='check'}
      <span class="tap" aria-hidden="true"><Icon icon={Hand} size={16} weight={2.4}/>Tos!</span>
    {/if}
  </div>
  {#if mode!=='check'}
    <button class="greet" aria-label={'Tos dengan '+mascots[pick]} on:click={()=>react(true)}></button>
  {/if}
</div>

<style>
  .companion{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:flex-end;min-width:0;min-height:160px;
    overflow:hidden;background:linear-gradient(145deg,#addefe,#cff7ff 75%);color:#2f3267;border-radius:24px;
    box-shadow:0 4px 0 #cddcf3,inset 0 0 0 1px #99d5fa;align-self:stretch}
  .hills,.confetti,.greet{position:absolute;inset:0;width:100%;height:100%}
  .hills{z-index:-2}
  .confetti{z-index:-1}
  .pal{position:absolute;left:1%;bottom:2.6%;width:48%;height:94%;overflow:visible}
  .words{display:flex;flex-direction:column;align-items:center;width:52%;padding:13px 14px 21px 2px;gap:13px}
  .bubble{border-radius:18px;background:#fff;color:#30336a;line-height:1.27;font-size:16px;font-weight:850;padding:13px 10px;
    box-shadow:0 4px 0 #5576b423;text-align:center;position:relative;overflow-wrap:anywhere;text-wrap:balance}
  .bubble:before{content:"";position:absolute;left:-10px;top:55%;width:15px;height:17px;background:white;clip-path:polygon(100% 0,0 83%,100% 100%)}
  .tap{display:flex;gap:6px;align-items:center;justify-content:center;font-size:14px;line-height:1;color:#5330b4;font-weight:950;
    background:#fff;padding:7px 14px;box-shadow:0 3px 0 #a3b3d4;border-radius:999px;transform:rotate(-3deg);transition:transform .15s}
  .tap :global(svg){transform:rotate(-16deg)}
  .greet{border-radius:inherit}
  .greet:focus-visible{outline:3px solid #664ad6;outline-offset:-4px}
  .companion:has(.greet:hover) .tap{transform:scale(1.06)}
  .companion:has(.greet:active) .tap{transform:translateY(3px)}
  .celebration,.review{width:100%;border-radius:0;box-shadow:none;min-height:210px;background:radial-gradient(circle at 23% 72%,#fff9cf 0,#dcf7ff 26%,#b1eaff 68%,#b2daff)}
  .celebration .words,.review .words{width:55%;padding:19px 21px 21px 4px}
  .celebration .bubble,.review .bubble{font-size:19px;line-height:1.32;padding:15px}
  .celebration .pal,.review .pal{width:44%}
  .review{min-height:148px}
  .head{transform-origin:86px 128px;animation:nod 6s ease-in-out infinite}
  .arm{transform-origin:119px 143px}
  .celebration .arm{animation:wave .46s ease-in-out 2}
  .stars{transform-origin:90px 68px}
  .pal{animation:hello .54s ease-out}
  .body{transform-origin:90px 188px}
  .waving .arm{animation:high-five .34s ease-in-out 2}
  .waving .body{animation:hop .58s ease-out}
  .waving .stars{animation:flash .55s ease-out}
  .confetti rect{animation:fall 1.5s ease-out var(--delay) both}
  @keyframes fall{0%{transform:translateY(-125px) rotate(0);opacity:0}25%{opacity:1}100%{transform:translateY(20px) rotate(var(--angle));opacity:.95}}
  @keyframes nod{0%,65%,100%{transform:rotate(0)}34%{transform:translateY(-1px) rotate(3deg)}82%{transform:rotate(-2deg)}}
  @keyframes hello{0%{transform:translateY(20px)}60%{transform:translateY(-3px)}}
  @keyframes hop{30%{transform:translateY(-6px) rotate(-3deg)}65%{transform:translateY(0) scale(1.03,.97)}}
  @keyframes wave{50%{transform:rotate(-21deg)}}
  @keyframes high-five{50%{transform:rotate(-24deg)}}
  @keyframes flash{40%{transform:translateY(-4px) scale(1.12)}}
  @media(max-width:760px){
    .working{min-height:90px;border-radius:20px}
    .working .pal{width:24%;height:90%}
    .working .words{flex-direction:row;justify-content:space-evenly;gap:9px;padding:10px 12px 12px 8px;width:75%}
    .working .bubble{font-size:15px;line-height:1.18;padding:7px 10px;border-radius:15px}
    .working .tap{padding:8px 10px}
  }
  @media(max-width:460px){
    .celebration{min-height:170px}
    .celebration .words,.review .words{padding:14px 13px 19px 3px}
    .celebration .bubble,.review .bubble{font-size:16px;padding:12px}
  }
  @media(max-width:365px){
    .working .words{padding-left:6px;gap:6px}
    .working .bubble{font-size:14px}
    .working .tap{padding:8px}
    .working .tap :global(svg){display:none}
  }
</style>
