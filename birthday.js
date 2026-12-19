const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(max-width:760px)')
const menu=$('.mobile-menu')
document.addEventListener('click',e=>{
 if(!menu.contains(e.target)||e.target.closest('a'))menu.open=false
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}
})
const thumbnail = n => 'assets/'+n+'.webp'
const photo = n => 'assets/'+n+'.jpg'

// Outlines follow the original photo coordinates at the indicated reference size.
const outlines = {
 roof:[6,686,1200,246,351,386,522,
 'M290 873 L320 704 Q272 734 263 683 Q259 647 279 540 Q282 490 315 469 Q347 345 413 367 Q433 373 440 402 Q484 380 493 442 Q618 500 618 530 Q620 560 562 574 L547 592 L518 590 Q536 690 515 795 L523 873 Z M468 455 L516 499 L471 502 Z'],
}
for (const canvas of all('[data-cut]')) {
 const [n,w,h,x,y,width,height,d]=outlines[canvas.dataset.cut]
 canvas.width=width*2
 canvas.height=height*2
 const src=new Image()
 src.fetchPriority='low'
 src.onload=()=>{
  const ctx=canvas.getContext('2d'), path=new Path2D(d)
  ctx.scale(2,2)
  ctx.translate(-x,-y)
  ctx.strokeStyle='#fffdf6'
  ctx.lineWidth=width*.036
  ctx.lineJoin='round'
  ctx.stroke(path)
  ctx.clip(path,'evenodd')
  ctx.drawImage(src,0,0,w,h)
 }
 src.src=photo(n)
}
// Keep large, lower-page portraits out of the opening download.
const mirror=$('#letter img')
function loadMirror(){
 mirror.src=mirror.dataset.src
 mirror.removeAttribute('data-src')
}
if('IntersectionObserver' in window){
 const nearby=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return
  nearby.disconnect()
  loadMirror()
 },{rootMargin:'450px'})
 nearby.observe(mirror)
}else loadMirror()

const footerPhoto=$('.portrait').cloneNode()
footerPhoto.removeAttribute('class')
footerPhoto.removeAttribute('height')
footerPhoto.alt=''
$('.bye').append(footerPhoto)
let seed=789
const rand=()=> (seed=seed*16807%2147483647)/2147483647
for(const paper of all('.paper')){
 for(const side of ['start','end']){
  let points='M0 104'
  let y=50
  for(let x=0;x<=1600;x+=2){
   y=Math.min(82,Math.max(16,y+rand()*8-4))
   points+=' L'+x+' '+Math.round(y+rand()*5)
  }
  paper.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="edge '+side+'" viewBox="0 0 1600 100" preserveAspectRatio="none"><path d="'+points+' L1600 104Z" fill="#d9d5d0" transform="translate(0 -6)"/><path fill="#f3eee5" d="'+points+' L1600 104Z"/></svg>')
 }
}
const cards=all('.cards button')
const hero=$('.hero')
const intro=$('.intro')
let resumeFloating
function scrollEffects(event){
 if(event?.type==='scroll'){
  hero.classList.add('scrolling')
  clearTimeout(resumeFloating)
  resumeFloating=setTimeout(()=>hero.classList.remove('scrolling'),180)
 }
 const offset=$('.cards').getBoundingClientRect().top/innerHeight
 const distance=reduce.matches?0:Math.max(scrollY,0)
 const lift=Math.min(distance*.13,innerWidth*.065,40)
 const portraitLift=mobile.matches?Math.min(distance*.32,hero.offsetHeight*.16):lift
 const introTop=intro.getBoundingClientRect().top
 const travel=Math.min(scrollY,innerHeight-introTop)
 const progress=Math.max(0,Math.min(1,travel/Math.min(innerHeight,hero.offsetHeight)))
 intro.style.setProperty('--intro-progress',reduce.matches?0:progress)
 hero.style.setProperty('--cutout-lift',-lift+'px')
 hero.style.setProperty('--portrait-lift',-portraitLift+'px')
 document.body.classList.toggle('scrolled',scrollY>innerWidth*.16)
 const motion=reduce.matches?0:Math.max(-1,Math.min(1,offset))
 cards.forEach((c,i)=>c.style.translate='0 '+motion*[4,-4,6][i]+'vw')
}
addEventListener('scroll',scrollEffects,{passive:true})
addEventListener('resize',scrollEffects)
reduce.addEventListener('change',scrollEffects)
scrollEffects()

const pile=$('.pile')
const positions=[[2,7],[21,29],[40,2],[61,18],[80,5],[7,55],[30,55],[53,52],[76,53]]
const small=[[1,2],[35,7],[67,0],[3,36],[36,33],[67,39],[1,68],[34,71],[67,66]]
let z=1, drag
for(const n of [5,3,1,4,0,2,6,0,1]){
 const b=document.createElement('button')
 b.dataset.photo=n
 b.innerHTML='<img loading="lazy" decoding="async" src="'+thumbnail(n)+'" alt="Open photo '+(n+1)+'" draggable="false">'
 if(pile.children.length===2 || pile.children.length===7) {
  const source=$(n===1?'.portrait':'.intro canvas')
  b.innerHTML=''
  b.setAttribute('aria-label','View portrait')
  b.dataset.photo=n===1?1:6
  const copy=source.cloneNode()
  b.append(copy)
  if(copy instanceof HTMLCanvasElement){
   addEventListener('load',()=>copy.getContext('2d').drawImage(source,0,0))
  }else{
   copy.removeAttribute('height')
   copy.removeAttribute('class')
   copy.className='sticker'
  }
 }
 pile.append(b)
 b.onpointerdown=e=>{
  if(drag || e.button!==0)return
  b.setPointerCapture(e.pointerId)
  drag={b,x:e.clientX,y:e.clientY,left:b.offsetLeft,top:b.offsetTop,id:e.pointerId}
  b.style.zIndex=++z
  b.classList.add('drag')
 }
 b.onpointermove=e=>{
  if(drag?.b!==b||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)<5&&!drag.moved)return
  drag.moved=true
  b.style.left=Math.max(0,Math.min(pile.clientWidth-b.offsetWidth,drag.left+dx))+'px'
  b.style.top=Math.max(0,Math.min(pile.clientHeight-b.offsetHeight,drag.top+dy))+'px'
 }
 b.onlostpointercapture=()=>{
  if(drag?.b!==b)return
  b.classList.remove('drag')
  if(drag.moved)b.addEventListener('click',suppress,{capture:true,once:true})
  function suppress(e){e.stopImmediatePropagation()}
  setTimeout(()=>b.removeEventListener('click',suppress,true),150)
  drag=null
 }
}
function arrange(shuffle=false){
 const slots=[...(mobile.matches?small:positions)]
 for(const b of pile.children){
  const [x,y]=slots.splice(shuffle?Math.floor(rand()*slots.length):0,1)[0]
  Object.assign(b.style,{left:x+'%',top:y+'%',rotate:rand()*18-9+'deg'})
 }
}
arrange()
mobile.onchange=()=>arrange()
$('#shuffle').onclick=()=>arrange(true)
const dialog=$('dialog')
let current
function show(n){
 current=(n+7)%7
 $('dialog img').src=photo(current)
 if(!dialog.open)dialog.showModal()
}
all('[data-photo]').forEach(b=>b.onclick=()=>show(Number(b.dataset.photo)))
$('.next').onclick=()=>show(current+1)
$('.prev').onclick=()=>show(current-1)
dialog.onclick=e=>{if(e.target===dialog||e.target.closest('.close'))dialog.close()}
dialog.onkeydown=e=>{
 if(e.key==='ArrowRight')show(current+1)
 if(e.key==='ArrowLeft')show(current-1)
}
