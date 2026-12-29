<script module lang="ts">
  export const coats=['#ffb342','#fff8ee','#cf8751','#8ed974','#3c5391']
</script>

<script lang="ts">
  export let pick=0
  export let happy=false
  export let lively=false
  const ear=['#ff8880','#ffadbc','#f4c099','#ccfba5','#99bbfd']
  $: c=coats[pick]
</script>
<svg class="buddy" viewBox="0 0 148 144" fill="none" aria-hidden="true">
  {#if pick===0}
    <path d="M16 70Q8 15 19 14Q31 11 60 40L89 40Q118 10 129 14Q140 19 131 72Z" fill={c}/>
    <path d="M24 57L21 26Q23 22 46 42 M124 57L127 26Q125 22 102 42" fill={ear[pick]}/>
  {:else if pick===1}
    <ellipse cx="45" cy="41" rx="17" ry="39" transform="rotate(-15 45 41)" fill={c}/>
    <ellipse cx="44" cy="38" rx="8" ry="26" transform="rotate(-15 44 38)" fill={ear[pick]}/>
    <ellipse cx="103" cy="41" rx="17" ry="39" transform="rotate(15 103 41)" fill={c}/>
    <ellipse cx="104" cy="38" rx="8" ry="26" transform="rotate(15 104 38)" fill={ear[pick]}/>
  {:else if pick===2}
    {#each [28,120] as x}<circle cx={x} cy="48" r="25" fill={c}/><circle cx={x} cy="48" r="15" fill={ear[pick]}/>{/each}
  {:else if pick===3}
    {#each [39,109] as x}<circle cx={x} cy="45" r="29" fill={c}/><circle cx={x} cy="46" r="19" fill="#fffef2"/>{/each}
  {:else}
    <path d="M68 49Q48 22 58 16Q65 12 74 32Q78 6 89 13Q95 19 82 42Z" fill={c}/>
  {/if}
  <path d="M10 91C10 56 34 33 74 33S138 56 138 91C138 125 108 137 74 137S10 125 10 91" fill={c}/>
  {#if pick===0}
    <path d="M53 36q4 13 10 16l-2-18m9-1 5 23 5-23m8 1-2 18q7-3 10-16" fill="#ee8033"/>
    <path d="M10 84l17 6-17 2m3 11 14-4-11 11m122-26-17 6 17 2m-3 11-14-4 11 11" fill="#ec7e37"/>
    <path d="M35 112Q36 91 59 92Q74 79 89 92Q112 91 113 112Q107 137 74 137Q41 137 35 112" fill="#ffefce"/>
    <path d="M23 101 4 104m22 5-17 8m116-16 19 3m-22 5 17 8" stroke="#54334c" stroke-width="2.8" stroke-linecap="round"/>
  {:else if pick===2}
    <ellipse cx="74" cy="105" rx="30" ry="24" fill="#ffe1b9"/>
  {:else if pick===3}
    {#each [39,109] as x}<circle cx={x} cy="48" r="17" fill="#fffef2"/>{/each}
    <path d="M24 119Q74 87 124 119Q114 137 74 137Q34 137 24 119" fill="#dcf6a6"/>
  {:else if pick===4}
    <path d="M74 68C41 29 21 72 22 96Q29 136 74 136Q119 136 126 96C127 72 107 29 74 68" fill="white"/>
  {/if}
  <g transform={pick===3?'translate(0 -29)':'translate(0 0)'}>
    <g class:blink={lively && !happy}>
      {#each pick===3?[39,109]:[46,102] as x}
        {#if happy}
          <path d={'M'+(x-8)+' 80q8-15 16 0'} stroke="#2b2552" stroke-width="5.5" stroke-linecap="round"/>
        {:else}
          <ellipse cx={x} cy="77" rx="7" ry="9" fill="#2a254d"/>
          <circle cx={x+2} cy="74" r="2.6" fill="white"/>
        {/if}
      {/each}
    </g>
  </g>
  {#each [35,113] as x}<ellipse cx={x} cy={pick===3?78:94} rx="9" ry="5.7" fill="#ff8491" opacity=".76"/>{/each}
  {#if pick===3}
    <path d="M47 82q27 26 54 0" stroke="#2a254d" stroke-width="5" stroke-linecap="round"/>
  {:else if pick===4}
    <path d="M58 96Q74 82 90 96Q85 109 74 110Q63 109 58 96" fill="#ffb53a"/>
  {:else}
    <path d="M66 91C66 86 82 86 82 91Q74 103 66 91" fill="#643651"/>
    {#if happy}
      <path d="M62 102q12 4 24 0c0 22-24 22-24 0" fill="#472343"/>
      <path d="M66 114q8-8 16 0-8 9-16 0" fill="#ff7e93"/>
    {:else}
      <path d="M74 96c0 8-10 12-15 6m15-6c0 8 10 12 15 6" stroke="#532647" stroke-linecap="round" stroke-width="3.4"/>
    {/if}
  {/if}
</svg>

<style>
  .blink{transform-box:fill-box;transform-origin:center;animation:blink 5.5s ease-in-out infinite}
  @keyframes blink{0%,72%,76%,100%{transform:scaleY(1)}74%{transform:scaleY(.08)}}
</style>
