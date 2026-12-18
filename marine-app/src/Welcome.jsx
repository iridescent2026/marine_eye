import React,{useState} from 'react'
import './welcome.css'
import {MapPin,Check,ChevronRight,PenLine,LockKeyhole} from 'lucide-react'

export const sites=['象山港养殖区','三门湾养殖区','宁德养殖区']
const regions=['浙江 · 宁波','浙江 · 台州','福建 · 宁德','手动填写']
const key='marine-eye.location.v1'
export function readSite(){
 try{return localStorage.getItem(key)?.trim()||''}catch{return ''}
}
export function Location({current,onClose}){
 const [index,set]=useState(current&&!sites.includes(current)?3:sites.indexOf(current))
 const [text,edit]=useState(sites.includes(current)?'':current)
 const name=index===3?text.trim():sites[index]
 return <main className="shell setup marine"><header><img src="/logo.png" alt=""/><div>智海渔图<small>MARINE EYE</small></div><em>地点设置</em></header>
 <form onSubmit={e=>{
  e.preventDefault()
  if(!name)return
  try{localStorage.setItem(key,name)}catch{}
  onClose(name)
 }}>
 <div className="bay"><span><MapPin size={17}/> 常用地点</span>
 <h2>选择养殖区</h2></div>
 <p>选择一个常用地点，之后可在首页切换。</p>
 {[...sites,'其他地点'].map((label,i)=><button type="button" className="place" key={label} aria-pressed={index===i} onClick={()=>set(i)}>
 <i>{i===3?<PenLine size={20}/>:<MapPin size={21}/>}</i><span>{label}<small>{regions[i]}</small></span><i className="radio">{index===i&&<Check size={16}/>}</i></button>)}
 {index===3&&<><input autoFocus aria-label="自定义地点" placeholder="例如，舟山市普陀区东极镇" maxLength={40} value={text} onChange={e=>edit(e.target.value)}/><p>自定义地点暂未接入巡测和预测数据。</p></>}
 <button className="primary" disabled={!name}>{current?'保存地点':'下一步 · 认识工作台'}</button>
 {current&&<button type="button" className="cancel" onClick={()=>onClose(current)}>取消</button>}
 <footer><LockKeyhole size={13}/> 仅保存在本机浏览器，不读取 GPS 定位</footer>
 </form></main>
}

const steps=[
 ['打开三维海图','点首页的“进入可视化系统”查看海洋图层。用浏览器返回键回到工作台。'],
 ['对比不同测点','在“巡测”中切换东侧、中部和西侧，查看同一养殖区的水质差异。'],
 ['查看未来趋势','在“预测”中选择水温、盐度等指标。首页右上角的铃铛可以查看风险提醒。'],
 ['管理养殖区','点顶部地点可切换养殖区。以后想再看教学，点“档案”里的“新手教学”。']
]
export function Guide({step,move,custom}){
 return <aside className="guide" aria-live="polite">
 <div><b><small>0{step+1} / 04</small>{steps[step][0]}</b><button onClick={()=>move(-1)}>跳过</button></div>
 <p>{custom&&[1,2].includes(step)?'当前地点暂无数据。切换到象山港、三门湾或宁德即可体验示例。':steps[step][1]}</p>
 <div>{step>0?<button onClick={()=>move(step-1)}>上一步</button>:<span/>}<span className="progress">{steps.map((s,i)=><i key={s[0]} className={i===step?"now":""}/>)}</span><button className="next" onClick={()=>move(step===3?-1:step+1)}>{step===3?'完成教学':'下一步'} <ChevronRight size={16}/></button></div>
 </aside>
}

