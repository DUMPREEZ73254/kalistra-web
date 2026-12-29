<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { numberLabel } from './directory'
  import { mascots, nameLayout, qrShape } from './cards'
  import Buddy from './Buddy.svelte'

  // This component contains the entire downloadable image. Keep private
  // credentials and the optional paper slip outside its SVG.
  export let name:string
  export let username:string
  export let number:number
  export let pick:number
  export let link:string
  export let demo:boolean
  export let ready:(svg:SVGSVGElement)=>void

  const themes=[
    {sky:'#fff4d6',horizon:'#ffcc88',hill:'#ffad65',ink:'#a14611',paw:'#ffb342'},
    {sky:'#fff0fa',horizon:'#ffbcdf',hill:'#f586b6',ink:'#ac326d',paw:'#fff8ee'},
    {sky:'#f4edff',horizon:'#c8afff',hill:'#9576e8',ink:'#6242b8',paw:'#cf8751'},
    {sky:'#e0fcf1',horizon:'#87e7cf',hill:'#41bf9d',ink:'#0e735e',paw:'#8ed974'},
    {sky:'#e3f5ff',horizon:'#98d9ff',hill:'#639ee9',ink:'#285ea5',paw:'#3c5391'}
  ]
  const theme=themes[pick]!
  const qr=qrShape(link)
  const address=link.replace(/^https?:\/\//,'')
  let svg:SVGSVGElement
  let layout=nameLayout(name,442,s=>s.length*.6)
  let usernameSize=38, addressSize=25
  onMount(()=>{
    let disposed=false
    async function fit(){
      await document.fonts.load('950 40px "Nunito Variable"',name+' '+username).catch(()=>{})
      await document.fonts.ready
      if(disposed)return
      const pen=document.createElement('canvas').getContext('2d')
      if(pen){
        pen.font='950 100px "Nunito Variable",sans-serif'
        const measure=(text:string)=>pen.measureText(text).width/100
        layout=nameLayout(name,442,measure)
        usernameSize=Math.min(40,Math.floor(485/measure(username)))
        addressSize=Math.min(25,Math.floor(652/measure(address)))
        await tick()
      }
      if(!disposed)ready(svg)
    }
    void fit()
    return ()=>{disposed=true}
  })
</script>

<svg bind:this={svg} class="card-art" width="840" height="540" viewBox="0 0 840 540"
  role="img" aria-label={'Kartu '+name+', absen '+numberLabel(number)+', '+(demo?'nama demo ':'username ')+username+', maskot '+mascots[pick]}
  font-family="'Nunito Variable', sans-serif" font-weight="850" fill="#24234f">
  <defs>
    <clipPath id="card-edge"><rect width="840" height="540" rx="36"/></clipPath>
    <linearGradient id="card-sky" x1="0%" y1="0%" x2="100%" y2="25%">
      <stop stop-color={theme.sky}/><stop offset=".46" stop-color={theme.sky}/><stop offset="1" stop-color={theme.horizon}/>
    </linearGradient>
  </defs>
  <g clip-path="url(#card-edge)">
    <rect width="840" height="540" fill="#fff"/>
    <rect width="840" height="267" fill="url(#card-sky)"/>
    <!-- The same five friends as in the student dashboard. -->
    <g fill="none" stroke-width="12">
      {#each ['#ff807f','#ffcf50','#60d6ab','#8874e7'] as color,i}
        {@const r=158-i*12}
        <path d={'M'+(649-r)+' 199a'+r+' '+r+' 0 0 1 '+(2*r)+' 0'} stroke={color}/>
      {/each}
    </g>
    <path d="M413 193q0-27 30-25c-2-26 31-40 51-22 15-6 30 0 34 14q33-4 36 33Z M710 173q2-23 28-22c-1-27 38-36 51-14 20-35 65-16 62 12v24Z" fill="#fff" opacity=".95"/>
    <path d="M240 257Q416 242 525 190T890 220V268H240Z" fill={theme.hill} opacity=".54"/>
    <path d="M490 252Q688 208 870 176V266H490Z" fill={theme.hill}/>
    <g transform="translate(783 52)" stroke-linecap="round">
      {#each Array(12) as _,i}<path d="M0-32v-7" transform={'rotate('+i*30+')'} stroke="#f7a830" stroke-width="5"/>{/each}
      <circle r="26" fill="#ffda54"/>
      <path d="M-15-1q4-7 8 0m14 0q4-7 8 0M-5 6q5 7 10 0" fill="none" stroke="#743858" stroke-width="2.8"/>
      <circle cx="-15" cy="6" r="3.4" fill="#ff9282"/><circle cx="15" cy="6" r="3.4" fill="#ff9282"/>
    </g>
    <path d="M364 54q37-25 58 0t42-5" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="5 9"/>
    <path d="m456 40 65-20-26 53-13-21Z" fill="#fff"/>
    <path d="m482 52 39-32-33 39-10 8Z" fill="#8773db"/>
    {#each [[513,124],[742,122],[676,25],[407,208],[813,197]] as pt}
      <path transform={'translate('+pt[0]+' '+pt[1]+')'} d="M0-14Q2-2 12 0Q1 2 0 14Q-2 2-12 0Q-1-2 0-14" fill="white"/>
    {/each}
    <svg x="544" y={pick===1?9:25} width="209" height="203" viewBox="0 0 148 144" fill="none">
      <Buddy {pick}/>
    </svg>
    <g transform="translate(649 195)" stroke-linejoin="round">
      <path d="M-103-12Q-45-17 0 7Q45-17 103-12L95 59H-95Z" fill="#fffef4" stroke="#5740be" stroke-width="5"/>
      <path d="M-107-2Q-62-5 0 17Q62-5 107-2L99 64H-99Z" fill="#7660e8"/>
      <path d="M0 17Q62-5 107-2L99 64H0Z" fill="#5942ca"/>
      <path d="M0 16V62" stroke="#4932ad" stroke-width="6"/>
      <path d="M-70 14l22 25m0-22-22 18m116-13 23-3m-23 16 23-3" stroke="#ffec87" stroke-width="7" stroke-linecap="round"/>
      {#each [-1,1] as side}
        <g transform={'translate('+(side*103)+' 21) rotate('+side*12+')'}>
          <ellipse rx="21" ry="17" fill={theme.paw} stroke={theme.ink} stroke-width="2"/>
          <path d="M-6-15v7M5-15v7" stroke={theme.ink} stroke-width="2.5" stroke-linecap="round"/>
        </g>
      {/each}
    </g>
    {#each [[449,228],[511,206],[791,217],[826,232]] as f}
      <g transform={'translate('+f[0]+' '+f[1]+')'} fill="white">
        {#each [0,72,144,216,288] as angle}<circle cy="-6" r="4.7" transform={'rotate('+angle+')'}/>{/each}
        <circle r="4.5" fill="#ffb72b"/>
      </g>
    {/each}
    <path d="M0 256Q128 235 270 250T550 246T840 252V284H0Z" fill="white"/>

    <g transform="translate(38 29) scale(.84)">
      <rect width="56" height="56" rx="17" fill="#6653e8"/>
      <path d="M15 15l25 26m-24 0L31 25" stroke="#fff" stroke-linecap="round" stroke-width="9"/>
      <circle cx="40" cy="15" r="6.5" fill="#ffda66"/>
    </g>
    <text x="97" y="65" font-size="37" font-weight="1000" letter-spacing="-1.7">Kalistra</text>
    <text x="254" y="60" font-size="17" fill={theme.ink} letter-spacing="1.7">{demo?'KARTU DEMO':'KARTU SISWA'}</text>
    {#each layout.lines as line,i}
      <text x="38" y={132+(i-(layout.lines.length-1)/2)*layout.size*1.02+layout.size*.33}
        font-size={layout.size} letter-spacing="-.5" font-weight="1000">{line}</text>
    {/each}
    <rect x="38" y="188" width="141" height="40" rx="20" fill={theme.ink}/>
    <text x="108" y="215" font-size="21" fill="white" text-anchor="middle">Kelas 3 SD</text>
    <rect x="189" y="188" width="142" height="40" rx="20" fill="white"/>
    <text x="260" y="215" font-size="21" fill={theme.ink} text-anchor="middle">Absen {numberLabel(number)}</text>

    <text x="42" y="311" font-weight="800" font-size="24" fill="#615e80">{demo?'Nama di kelas demo':'Username'}</text>
    <text x="40" y="361" font-size={usernameSize} font-weight="950">{username}</text>
    <path d="M42 388H528" stroke="#e6e4f2" stroke-width="2.5" stroke-dasharray="7 7"/>
    <g transform="translate(44 407)" stroke="#6144cb" stroke-linecap="round" stroke-width="3.5" fill="none">
      <rect y="10" width="25" height="20" rx="5"/><path d="M5 10V7a7.5 7.5 0 0 1 15 0v3M12.5 18v4"/>
    </g>
    <text x="84" y="432" font-size="23" fill="#504885" font-weight="800">{demo?'Hanya untuk mencoba kelas demo.':'Pakai kata sandi dari gurumu, ya!'}</text>

    <rect x="605" y="263" width="172" height="172" rx="21" fill="white" stroke="#e8e5f8" stroke-width="3"/>
    <svg x="608" y="266" width="166" height="166" viewBox={'0 0 '+qr.size+' '+qr.size} shape-rendering="crispEdges">
      <path d={qr.path} fill="#201c43"/>
    </svg>
    <text x="691" y="461" text-anchor="middle" font-size="20" fill="#4c3e94">Pindai untuk masuk</text>
    <rect y="478" width="840" height="62" fill="#5942ca"/>
    <g transform="translate(54 509)" fill="none" stroke="white" stroke-width="2.6">
      <circle r="14"/><ellipse rx="6.5" ry="14"/><path d="M-14 0H14"/>
    </g>
    <text x="84" y="518" font-size={addressSize} fill="#fff" font-weight="800">{address}</text>
    <path d="M744 503l17 16m0-16-17 16m35-15h22m-22 12h22" stroke="#ffe372" stroke-width="6" stroke-linecap="round"/>
    <rect x="1.5" y="1.5" width="837" height="537" rx="35" fill="none" stroke="#312572" stroke-opacity=".1" stroke-width="3"/>
  </g>
</svg>

<style>
  .card-art{width:100%;height:auto;display:block}
</style>
