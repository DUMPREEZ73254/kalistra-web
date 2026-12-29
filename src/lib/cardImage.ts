import { numberLabel } from './directory'

// Rasterize just the illustrated face. No DOM capture, remote renderer or upload.
// A file is prepared while previewing so native share keeps the click gesture.
export async function cardImage(face:SVGSVGElement, number:number, demo:boolean) {
  const svg=face.cloneNode(true) as SVGSVGElement
  // Images loaded from an SVG blob cannot access the page's web fonts.
  const {default:font}=await import('@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?inline')
  const style=document.createElementNS('http://www.w3.org/2000/svg','style')
  style.textContent="@font-face{font-family:'Nunito Variable';font-weight:200 1000;src:url("+font+") format('woff2')}"
  svg.prepend(style)
  const canvas=document.createElement('canvas')
  canvas.width=svg.viewBox.baseVal.width*2
  canvas.height=svg.viewBox.baseVal.height*2
  const context=canvas.getContext('2d')
  if(!context)throw new Error('canvas')
  svg.setAttribute('width',String(canvas.width))
  svg.setAttribute('height',String(canvas.height))
  const xml=new XMLSerializer().serializeToString(svg)
  const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}))
  try {
    const image=new Image()
    image.src=url
    await image.decode()
    context.drawImage(image,0,0)
    const png=await new Promise<Blob>((resolve,reject)=>{
      canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('png')),'image/png')
    })
    const filename=(demo?'Kalistra-Demo-':'Kalistra-')+numberLabel(number)+'.png'
    return new File([png],filename,{type:'image/png'})
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadCard(image:File) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(image)
  a.download=image.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
