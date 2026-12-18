import React,{useEffect,useRef} from 'react'

export default function Sea(){
  const ref=useRef()
  useEffect(()=>{
    const canvas=ref.current, c=canvas.getContext('2d')
    const resize=()=>{
      canvas.width=canvas.clientWidth*2
      canvas.height=canvas.clientHeight*2
    }
    const observer=new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame
    function draw(ms){
      const t=ms/1000,w=canvas.width,h=canvas.height
      c.clearRect(0,0,w,h)
      c.save()
      c.scale(w,h)
      for(let i=0;i<48;i++){
        const x=.7+.36*Math.sin(i*74+t*.08)
        c.fillStyle='rgba(194,255,252,.026)'
        c.beginPath()
        c.moveTo(x,0)
        c.lineTo(x+.01,0)
        c.lineTo(x*2-1+.08,1)
        c.lineTo(x*2-1,1)
        c.fill()
      }
      c.restore()
      for(let i=0;i<185;i++){
        c.fillStyle='rgba(224,255,255,'+(.21+.18*Math.sin(i+t))+')'
        c.beginPath()
        c.arc((i*.618%1)*w,((100+i*.349-t*.025)%1+1)%1*h,1+i%4*.58,0,7)
        c.fill()
      }
      for(let i=0;i<44;i++){
        const z=.3+(i*37%44)/48
        const x=((i*.618+t*(.018+.025*z))%1)*1.4-.2
        const y=.48+.14*Math.sin(x*5+t*.15)+.105*Math.sin(i*23)+.05*Math.cos(i*37+t*.6)
        c.save()
        c.translate(x*w,y*h)
        const s=z*Math.min(w/850,h/700)*1.25
        c.scale(s,s)
        c.rotate(.18*Math.cos(x*5+t*.15))
        c.fillStyle='rgba(0,33,56,'+(.26+.51*z)+')'
        const tail=10+6*Math.sin(t*6+i)
        c.beginPath()
        c.moveTo(43,0)
        c.quadraticCurveTo(25,-16,6,-11)
        c.lineTo(-8,-17)
        c.lineTo(-6,-9)
        c.lineTo(-33,-2)
        c.lineTo(-52,-tail)
        c.lineTo(-46,0)
        c.lineTo(-52,tail)
        c.lineTo(-33,2)
        c.quadraticCurveTo(12,20,43,0)
        c.fill()
        c.restore()
      }
      if(!still) frame=requestAnimationFrame(draw)
    }
    draw(0)
    return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
  },[])
  return <canvas className="sea" ref={ref}/>
}
