<script lang="ts">
  import { onMount } from 'svelte'
  export let looking=false
  export let shy=false
  export let compact=false
  let scene:SVGSVGElement
  onMount(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0,x=0,y=0
    function aim(dx:number,dy:number){
      scene.style.setProperty('--dx',String(dx))
      scene.style.setProperty('--dy',String(dy))
    }
    function follow(e:PointerEvent){
      if(reduced.matches)return
      x=e.clientX;y=e.clientY
      if(frame)return
      frame=requestAnimationFrame(()=>{
        frame=0
        const r=scene.getBoundingClientRect()
        if(!r.width)return
        const a=x-r.left-r.width*.5,b=y-r.top-r.height*.51
        const length=Math.max(r.width*.32,Math.hypot(a,b))
        aim(a/length,b/length)
      })
    }
    function reset(){cancelAnimationFrame(frame);frame=0;aim(0,0)}
    window.addEventListener('pointermove',follow,{passive:true})
    window.addEventListener('pointerdown',follow,{passive:true})
    document.addEventListener('pointerleave',reset)
    window.addEventListener('blur',reset)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove',follow)
      window.removeEventListener('pointerdown',follow)
      document.removeEventListener('pointerleave',reset)
      window.removeEventListener('blur',reset)
    }
  })
</script>

{#snippet face(x:number,y:number,mood:string)}
  <g transform={'translate('+x+' '+y+')'} fill="#27234a">
    <g class="face">
      <g class="eyes">
        {#each [-16,16] as cx}
          <ellipse {cx} rx="11.4" ry="12.2" fill="#fff"/>
          <circle class="pupil" {cx} r="6.6"/>
          <circle class="pupil" cx={cx+1.6} cy="-2.5" r="1.8" fill="white"/>
        {/each}
      </g>
      <path class="squint" d="M-25 0q8 -10 17 0m16 0q9 -10 17 0" fill="none" stroke="#29224a" stroke-width="4.5" stroke-linecap="round"/>
      <g class="mouth">
        {#if mood==='happy'}
          <path d="M-10 15q10 2 20 0C9 32-9 32-10 15Z"/>
          <path d="M-6 24q6-6 12 0q-6 6-12 0" fill="#ff8381"/>
        {:else if mood==='curious'}
          <ellipse cy="19" rx="4.2" ry="5.6"/>
        {:else}
          <path d="M-8 16q8 10 16 0" stroke="#25214b" stroke-width="4.2" stroke-linecap="round" fill="none"/>
        {/if}
      </g>
      <path class="purse" d="M-6 18h12" stroke="#29224a" stroke-linecap="round" stroke-width="4"/>
      <ellipse cx="-32" cy="12" rx="7" ry="4" fill="#f25d70" opacity=".54"/>
      <ellipse cx="32" cy="12" rx="7" ry="4" fill="#f25d70" opacity=".54"/>
    </g>
  </g>
{/snippet}

<svg bind:this={scene} viewBox="0 0 560 322" class="friends" class:looking class:shy class:compact aria-hidden="true">
  <ellipse fill="#221586" opacity=".27" cx="277" cy="288" rx="233" ry="17"/>
  <g class="sprinkles" stroke-linecap="round" fill="none">
    <path d="M51 159Q-1 47 187 92T398 70T508 204" stroke="white" opacity=".44" stroke-width="2.6" stroke-dasharray="5 9"/>
    <path d="M68 79q3 23 22 26-19 3-22 27-3-24-23-27 20-3 23-26" fill="#fff4ab"/>
    <path d="M458 60l23 24m0-24-23 24" stroke="#ffdc74" stroke-width="9"/>
    <path d="M211 20l-4 25m-11-15 26 5m283 135 18 6m-22 10 18 6" stroke="#acffef" stroke-width="6"/>
    <circle cx="385" cy="60" r="7" fill="#ff9b8d"/><circle cx="42" cy="217" r="5" fill="white"/>
    <path d="M497 222q1 17 17 20-16 2-17 20-2-18-17-20 15-3 17-20" fill="white"/>
  </g>
  <g class="arrival ruler">
    <g class="body">
      <rect x="120" y="65" width="117" height="219" rx="18" fill="#4939aa"/>
      <rect x="120" y="59" width="111" height="225" rx="18" fill="#beaaff"/>
      <path d="M125 98V76q0-12 15-12h68" fill="none" stroke="#e1d6ff" stroke-width="5" stroke-linecap="round"/>
      <g stroke="#7960d2" stroke-width="4" stroke-linecap="round">
        {#each Array(14) as _,i}<path d={'M122 '+(88+i*13)+'h'+(i%3===0?15:8)}/>{/each}
      </g>
      <circle cx="178" cy="79" r="6.5" fill="#6e53ca"/>
      {@render face(185,121,'calm')}
    </g>
  </g>
  <g class="arrival pencil">
    <g class="body">
      <path d="M243 100L277 24Q283 12 290 24L325 100V271Q325 283 313 283H256Q243 283 243 270Z" fill="#f7a549"/>
      <path d="M243 100L277 24Q283 12 290 24L325 100Z" fill="#ffe4b9"/>
      <path d="M268 45l9-21q6-12 13 0l10 21q-15 7-32 0" fill="#29244f"/>
      <path d="M243 99q9-18 19-1q19-20 41 0q10-17 22 1v129h-82Z" fill="#ffda59"/>
      <path d="M244 99q9-18 18-1v130h-18Z" fill="#fff09b"/>
      <path d="M306 97q8-15 19 2v129h-19Z" fill="#ffbd43"/>
      <path d="M243 244h82v27q0 12-12 12h-57q-13 0-13-12Z" fill="#ff8e8d"/>
      <rect x="241" y="223" width="86" height="26" rx="6" fill="#eeedef"/>
      <path d="M249 237h68" stroke="#c4badd" stroke-width="4" stroke-linecap="round"/>
      {@render face(284,141,'curious')}
    </g>
  </g>
  <g transform="translate(17 0)"><g class="arrival notebook">
    <g class="body">
      <rect x="334" y="129" width="133" height="155" rx="17" fill="#258c87"/>
      <rect x="335" y="126" width="126" height="153" rx="15" fill="#d8fff0"/>
      <rect x="324" y="122" width="130" height="158" rx="16" fill="#73e4c3"/>
      <rect x="324" y="122" width="20" height="158" rx="10" fill="#41bfaa"/>
      {#each [147,174,201,228,255] as pos}
        <circle cx="333" cy={pos} r="6.4" fill="#218c81"/>
        <path d={'M318 '+pos+'h14'} stroke="#283058" stroke-width="6" stroke-linecap="round"/>
      {/each}
      <path d="M380 135H403V157L392 150L380 157Z" fill="#fff8e4" opacity=".85"/>
      {@render face(398,200,'happy')}
      <path d="M389 252h45m-26 10h26" stroke="#38b89e" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>
  </g>
  <g class="arrival arc">
    <g class="body">
      <path d="M53 292a96 96 0 0 1 192 0Z" fill="#c95a56"/>
      <path d="M53 286a96 96 0 0 1 192 0Z" fill="#ff9465"/>
      <path d="M56 272a94 94 0 0 1 185 0" fill="none" stroke="#ffbd8c" stroke-width="5"/>
      {#each Array(17) as _,j}
        <path d={'M149 198v'+(j%4===0?11:5)} transform={'rotate('+((j-8)*10)+' 149 286)'} stroke="#c9543d" stroke-width="3.2" stroke-linecap="round"/>
      {/each}
      {@render face(149,242,'happy')}
    </g>
  </g>
</svg>

<style>
  .friends{--dx:0;--dy:0;--tilt:0deg;--look:0px;--bend:0deg;display:block;width:100%;overflow:visible;pointer-events:none}
  .looking{--tilt:-9deg;--look:7px;--bend:-5deg}
  .shy{--tilt:9deg;--look:-10px;--bend:9deg}
  .arrival,.body{transform-origin:var(--cx) 284px}
  .arrival{animation:arrive .88s cubic-bezier(.3,.03,.14,1) both}
  .ruler{--cx:178px;--from:-320px;--drop:-225px;--turn:-65deg;--lean:1.1;animation-delay:.06s}
  .pencil{--cx:284px;--from:64px;--drop:-440px;--turn:14deg;--lean:.88;animation-delay:.17s}
  .notebook{--cx:390px;--from:260px;--drop:-105px;--turn:47deg;--lean:.75;animation-delay:.24s}
  .arc{--cx:149px;--from:-200px;--drop:0px;--turn:-112deg;--lean:.43;animation-delay:.12s}
  .body{transform:skewX(calc((var(--tilt) - var(--dx) * 4deg) * var(--lean))) scaleY(calc(1 - var(--dy) * .025));transition:transform .44s cubic-bezier(.22,.87,.38,1.26)}
  .arc .body{transform:rotate(calc((var(--dx) * 3deg - var(--bend))*.8))}
  .face{transform:translate(calc(var(--dx)*7px + var(--look)),calc(var(--dy)*7px));transition:transform .28s ease-out}
  .pupil{transform:translate(calc(var(--dx)*4.6px),calc(var(--dy)*4.6px));transition:transform .1s ease-out}
  .eyes{animation:blink 5.5s infinite;transform-origin:0 0}
  .pencil .face{transform:translate(calc(var(--dx)*4px + var(--look)*.5),calc(var(--dy)*6px))}
  .pencil .eyes{animation-delay:-1.7s}.notebook .eyes{animation-delay:-3.2s}.arc .eyes{animation-delay:-.8s}
  .squint,.purse,.shy .eyes,.looking .mouth,.shy .mouth{opacity:0}
  .shy .squint,.shy .purse,.looking .purse{opacity:1}
  .shy .face{transform:translate(-11px,-4px)}
  .shy .ruler .body{transform:rotate(-13deg) skewY(8deg)}
  .shy .pencil .body{transform:rotate(-6deg)}
  .compact .arrival{animation-duration:.62s}
  .compact{--drop:0px}
  .sprinkles{animation:glide 6s ease-in-out infinite}
  @keyframes blink{0%,42%,46%,100%{transform:scaleY(1)}44%{transform:scaleY(.05)}}
  @keyframes arrive{
    0%{opacity:0;transform:translate(var(--from),var(--drop)) rotate(var(--turn)) scale(.7)}
    35%{opacity:1}
    64%{transform:translateY(1px) rotate(3deg) scale(1.04,.94)}
    80%{transform:translateY(-9px) rotate(-2deg)}
    100%{transform:none}
  }
  @keyframes glide{50%{transform:translateY(-6px)}}
  @media(prefers-reduced-motion:reduce){.arrival,.eyes,.sprinkles{animation:none}.body,.face,.pupil{transition:none}}
</style>
