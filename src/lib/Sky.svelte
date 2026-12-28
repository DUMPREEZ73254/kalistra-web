<script lang="ts">
  import Buddy from './Buddy.svelte'
  export let pick:number
  export let happy:boolean
</script>

<svg class="garden" viewBox="0 0 490 304" fill="none" aria-hidden="true">
  <g class="cloud">
    <path d="M21 111Q-8 103 8 88Q14 83 27 84C44 45 81 65 82 81Q108 76 111 93Q129 109 100 111Z" fill="#fff" opacity=".92"/>
    <path d="M314 134q-32-22 0-31 15-27 34-18 23-32 47 0 42-12 37 20 25 19 2 29Z" fill="#f9fdff"/>
  </g>
  <g transform="translate(397 57)">
    <g stroke="#ffcd48" stroke-width="6" stroke-linecap="round">
      {#each Array(12) as _,i}<path d="M0 -41v-9" transform={'rotate('+i*30+')'}/>{/each}
    </g>
    <circle r="34" fill="#ffda5f"/>
    <path d="M-18 0q5-10 10 0M8 0q5-10 10 0M-6 9q6 8 12 0" stroke="#724460" stroke-width="3" stroke-linecap="round"/>
    <circle cx="-21" cy="9" r="4" fill="#ff9179"/><circle cx="21" cy="9" r="4" fill="#ff9179"/>
  </g>
  <g opacity=".97" stroke-width="15">
    <path d="M59 245a175 175 0 0 1 350 0" stroke="#ff867d"/>
    <path d="M73 245a161 161 0 0 1 322 0" stroke="#ffd45d"/>
    <path d="M87 245a147 147 0 0 1 294 0" stroke="#69d6a5"/>
    <path d="M101 245a133 133 0 0 1 266 0" stroke="#a18cf9"/>
  </g>
  <path d="M0 239q-15-38 23-38-2-37 37-36 32-18 56 16 24-1 28 25 31-2 34 33Z" fill="#fff"/>
  <path d="M305 230q-8-28 26-30 12-38 46-23 28-37 65 1 46-6 40 53Z" fill="white"/>
  <path d="M-160 304Q8 185 232 248Q413 120 598 213V326H-160Z" fill="#82dbae"/>
  {#each [381,428,474,73,114] as x,index}
    <g transform={'translate('+x+' '+[210,185,217,247,225][index]+')'}>
      <rect x="-4" y="-22" width="8" height="63" rx="4" fill="#6c6679"/>
      <path d="M-21-19Q-14 -63 0 -64Q16-63 21-19Q31 6 0 6Q-30 6-21-19" fill={index%2===0?'#3db989':'#57c698'}/>
      <path d="M0 16V-26M0 -6L-10 -16M0 1L9 -7" stroke="#238065" stroke-width="3.5" stroke-linecap="round"/>
    </g>
  {/each}
  <path d="M-190 320Q-21 193 182 268Q400 177 531 223V328H-190Z" fill="#bde773"/>
  <path d="M23 307q114-79 252-36 114-48 254-30v85H23Z" fill="#94d861"/>
  {#each [[70,289],[117,256],[397,271],[456,246],[24,269]] as dot}
    <g transform={'translate('+dot[0]+' '+dot[1]+')'} fill="#fffdf1">
      {#each [0,72,144,216,288] as d}<circle cy="-5" r="4" transform={'rotate('+d+')'}/>{/each}<circle r="4" fill="#ffb54e"/>
    </g>
  {/each}
  <g class="floaty">
    <path d="M125 55Q63 5 53 39T14 26" stroke="white" stroke-width="2.4" stroke-dasharray="5 5" stroke-linecap="round"/>
    <path d="M107 27L161 12L139 57L129 42Z" fill="#fff"/>
    <path d="M121 43L161 12L133 44L123 53Z" fill="#7889d7"/>
    <path d="M121 43L161 12L128 41L123 53Z" fill="#c4cbfb"/>
  </g>
  {#each [[188,51],[323,35],[371,151],[98,159],[315,121]] as pt}
    <path transform={'translate('+pt[0]+' '+pt[1]+')'} d="M0-13Q2-2 11 0Q0 2 0 13Q-2 3-11 0Q-1-2 0-13" fill="white"/>
  {/each}
</svg>
<div class="reader" class:happy>
  <div class="face-body"><Buddy {pick} {happy}/></div>
  <svg class="open-book" viewBox="0 0 242 112" aria-hidden="true" fill="none">
    <ellipse cx="122" cy="101" rx="110" ry="11" fill="#3ea554" opacity=".31"/>
    <path d="M20 10L121 27L222 10L210 83L129 100H113L32 83Z" fill="#fffdec" stroke="#624bcb" stroke-width="5"/>
    <path d="M27 19Q73 10 119 32Q164 12 215 19" stroke="#d4c3ff" stroke-width="4"/>
    <path d="M21 19L120 36L222 19L211 84L124 101H114L30 84Z" fill="#7762e6"/>
    <path d="M121 36L222 19L211 84L122 101Z" fill="#604ad3"/>
    <path d="M121 37V101" stroke="#4832a9" stroke-width="7"/>
    <path d="M61 42L84 68M84 45L61 65" stroke="#fff6b0" stroke-width="8" stroke-linecap="round"/>
    <path d="M164 53l22-4m-22 16 22-4" stroke="#c2b9ff" stroke-linecap="round" stroke-width="5"/>
    <g class="paw">
      <ellipse cx="26" cy="55" rx="20" ry="16" fill="#fff0cc" stroke="#f3b779" stroke-width="2"/>
      <path d="M19 42l1 7m9-9v7" stroke="#f3b779" stroke-width="3" stroke-linecap="round"/>
    </g>
    <ellipse cx="217" cy="55" rx="20" ry="16" fill="#fff0cc" stroke="#f3b779" stroke-width="2"/>
    <path d="M211 41l-1 7m10-8v7" stroke="#f3b779" stroke-width="3" stroke-linecap="round"/>
  </svg>
</div>
<style>
  .garden{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .reader{position:absolute;width:49%;bottom:1%;left:26%;transform-origin:center bottom}
  .face-body{margin-inline:10%;animation:peek 5.4s ease-in-out infinite}
  .open-book{width:100%;position:relative;margin-top:-18%}
  .floaty{animation:fly 5s ease-in-out infinite}
  .cloud{animation:drift 11s ease-in-out infinite}
  .happy .paw{transform-origin:26px 55px;animation:wave .53s ease-in-out 3}
  .happy .face-body{animation:hooray .48s ease-in-out}
  @keyframes peek{0%,60%,100%{transform:translateY(1px) rotate(-1deg)}30%,80%{transform:translateY(-3px) rotate(2deg)}}
  @keyframes hooray{50%{transform:translateY(-8px) rotate(-5deg)}}
  @keyframes wave{20%,60%{transform:translate(-15px,-28px) rotate(-30deg)}40%,80%{transform:translate(-12px,-25px) rotate(23deg)}}
  @keyframes fly{50%{transform:translate(8px,5px)}}
  @keyframes drift{50%{transform:translateX(12px)}}
</style>
