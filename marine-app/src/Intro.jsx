import React,{useState,useCallback} from 'react'
import {ArrowRight,RotateCcw} from 'lucide-react'
import Sea from './Sea'

import Shoal from './Shoal'
import Wordmark from './Wordmark'

export default function Intro({enter}){
 const [ready,set]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const finish=useCallback(()=>set(true),[])
 return <main className={'intro '+(ready?'reveal':'swim')}>
  <Sea/>
  {!ready?<Shoal finish={finish}/>:<>
    
    <div className="title">
      <div className="seal"><img src="/logo.png" alt="智海渔图标志"/></div>
      <Wordmark/>
      <b>MARINE EYE</b><p>无人船巡测 · 海洋预测 · 智慧养殖</p>
    </div>
    <button className="enter" onClick={enter}>进入养殖工作台 <ArrowRight size={20}/></button>
  </>}
  <button className="skip" onClick={()=>set(!ready)}>{ready?<><RotateCcw size={14}/>重播</>:'跳过'}</button>
 </main>
}



