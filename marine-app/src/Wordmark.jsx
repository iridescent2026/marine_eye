import React from 'react'

// The supplied lettering is displayed in four independently animated windows.
const cuts=[
 '0 0,29% 0,26% 36%,24% 100%,0 100%',
 '29% 0,52% 0,50% 100%,24% 100%,26% 36%',
 '52% 0,73% 0,72.7% 100%,50% 100%',
 '73% 0,100% 0,100% 100%,72.7% 100%'
]
export default function Wordmark(){
 return <h1 aria-label="智海渔图">
  <svg width="0" height="0" aria-hidden="true"><filter id="ink" colorInterpolationFilters="sRGB">
    <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 10 0 -6.25" result="blue"/>
    <feColorMatrix in="SourceGraphic" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 8 0 0 0 -5.4" result="gold"/>
    <feComposite in="blue" in2="gold" operator="over"/>
  </filter></svg>
  {cuts.map((cut,i)=><img key={i} alt="" src="/brush.png" style={{clipPath:'polygon('+cut+')',transformOrigin:(14+i*24)+'% 55%',animationDelay:i*.15+'s'}}/>)}
 </h1>
}
