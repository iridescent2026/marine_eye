import React,{useRef,useEffect} from 'react'

export default function Shoal({finish}){
 const ref=useRef()
 useEffect(()=>{
  const el=ref.current,c=el.getContext('2d')
  const resize=()=>{
   el.width=el.clientWidth*Math.min(1.6,devicePixelRatio)
   el.height=el.clientHeight*Math.min(1.6,devicePixelRatio)
  }
  resize()
  window.addEventListener('resize',resize)
  let frame,start
  const tau=Math.PI*2
  const body=new Path2D('M 46 0 C 29 -19 5 -14 -9 -10 Q -22 -5 -40 -2 L -40 2 C -10 4 12 26 46 0')
  const fins=new Path2D('M 10 -9 Q 2 -17 -13 -20 L -8 -9 L -18 -7 Z M 6 7 L -15 20 L 2 6 Z')
  const stripe=new Path2D('M -38 0 Q 7 -6 39 0 Q 1 -2 -38 0')
  const gill=new Path2D('M 23 -9 Q 15 -2 23 10 Q 19 0 23 -9 M 18 2 L -4 10 L 8 2')
  const shade=c.createLinearGradient(0,-15,0,14)
  ;['#afffff','#10608b','#063661','#39c5d4','#efffff','#71accf'].forEach((color,i)=>shade.addColorStop(i/5,color))
  // A single tapered formation follows the lead fish through the same turn.
  const school=Array.from({length:11},(_,row)=>{
   const count=[1,2,3,4,5,5,5,4,3,2,1][row]
   return Array.from({length:count},(_,j)=>({
    row,lane:j-(count-1)/2,phase:row*1.7+j*.8
   }))
  }).flat().reverse()
  function draw(now){
   start??=now
   const t=(now-start)/1000,w=el.width,h=el.height,m=Math.min(w,h)
   c.clearRect(0,0,w,h)
   for(const {row,lane,phase} of school){
    const p=Math.max(0,(t+.4-row*.125-Math.abs(lane)*.04)/3.25)
    const turn=Math.max(0,(p-.7)/.3)
    const size=.046+.15*p*p+.39*turn**2
    const scale=m*size/105
    const x=w*(.06+.57*p+.94*turn**2)+m*(.012*Math.sin(phase)+lane*.016-row*.033)
    const y=h*(.61-.14*p-.24*turn**2)+m*(lane*(.054+.105*p)+.014*Math.sin(phase+t*2))
    const gold=row===0
    const beat=Math.sin(t*8+phase)
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    c.rotate(-.26+.055*beat-.09*turn)
    c.scale(.75+.22*Math.min(1,turn)+.04*beat,1)
    c.globalAlpha=Math.min(1,.18+p*.95)
    c.fillStyle=gold?'#ffce68':'#61c5dc'
    c.fill(fins)
    const tail=-58+beat*7
    c.beginPath();c.moveTo(-35,0);c.lineTo(tail,-18);c.lineTo(-46+beat*4,0);c.lineTo(tail,18);c.fill()
    c.fillStyle=shade;c.fill(body)
    c.fillStyle=gold?'#ffc85c':'#d3ffff';c.fill(stripe)
    c.fillStyle='#135378';c.fill(gill)
    c.fillStyle='#ebffff';c.beginPath();c.arc(32,-2,2.7,0,tau);c.fill()
    c.fillStyle='#03203d';c.beginPath();c.arc(32,-2,1.9,0,tau);c.fill()
    c.restore()
   }
   if(t<4.3)frame=requestAnimationFrame(draw)
   else finish()
  }
  frame=requestAnimationFrame(draw)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize)}
 },[finish])
 return <canvas ref={ref} className="shoal"/>
}


