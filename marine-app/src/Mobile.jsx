import React,{useState} from 'react'
import {House,Ship,MapPin,ArrowUpRight,ChevronRight,Bell,Compass} from 'lucide-react'
import Intro from './Intro'
import {Thermometer,Waves,Bubbles,Leaf,Folder,Cloud} from 'lucide-react'

const tabs=['首页','巡测','预测','档案']
const icons=[House,Ship,Cloud,Folder]
import {Location,Guide,readSite,sites} from './Welcome'
const species=['大黄鱼','青蟹','大黄鱼']
const values=[[22.6,30.8,6.7,2.8],[23.1,28.9,6.1,3.4],[24.3,31.2,6.4,2.5]]
const labels=['水温','盐度','溶解氧','叶绿素 a']
const units=['°C','PSU','mg/L','μg/L']
const offsets=[[0,.4,.2,.7,1.1,.9],[0,-.1,-.3,.1,.4,.2],[0,.1,-.2,-.5,-.3,-.6],[0,.2,.6,.3,.1,.4]]

export default function Mobile(){
 const [entered,enter]=useState(false)
 const [tab,go]=useState(0)
 const [name,choose]=useState(readSite)
 const [editing,edit]=useState(false)
 const [step,setStep]=useState(-1)
 const site=sites.indexOf(name)
 const custom=site<0
 function move(i){setStep(i);go(Math.max(0,i));pick(0)}
 const [metric,select]=useState(0)
 const [point,pick]=useState(0)
 const series=custom?[]:offsets[metric].map(n=>values[site][metric]+n)
 const y=n=>95-76*(n-Math.min(...series))/(Math.max(...series)-Math.min(...series))
 const points=series.map((n,i)=>[16+i*54,y(n)].join(',')).join(' ')
 const location=<button className="location" onClick={()=>edit(true)}><MapPin size={18}/><span>{name}</span><ChevronRight size={16}/></button>
 const empty=<section><h3>该地点暂无数据</h3><p>可查看三维海图，或切换到现有养殖区体验模拟数据。</p><button onClick={()=>edit(true)}>切换地点 →</button></section>
 const metrics=custom?null:<div className="metrics">{labels.map((l,i)=><button key={l} onClick={()=>{select(i);setStep(-1);go(2)}}><small>{React.createElement([Thermometer,Waves,Bubbles,Leaf][i],{size:17})}{l}</small><strong>{(values[site][i]+(tab===1?[0,.2,-.3][point]:0)).toFixed(1)}</strong> {units[i]}</button>)}</div>
 if(!entered)return <Intro enter={()=>enter(true)}/>
 if(!name||editing)return <Location current={name} onClose={next=>{
   choose(next);edit(false);move(name?-1:0)
 }}/>
 return <main className={step>=0?"shell marine touring":"shell marine"}>
 <header><img src="logo.png" alt=""/><div>智海渔图<small>MARINE EYE</small></div><em>模拟演示</em><button aria-label="预警" onClick={()=>{setStep(-1);go(4)}}><Bell size={21}/></button></header>
 <article key={tab} data-page={tab}>
 <div className="line">{location}</div>
 {tab===0?<><section className="hero">{!custom&&<span className="station">A01</span>}<div><h2>三维海图</h2><a href={import.meta.env.DEV?'http://127.0.0.1:5173/':'/map/index.html'}>进入可视化系统 <ArrowUpRight size={17}/></a></div></section>
 {custom?empty:<><div className="line"><h3>无人船巡测</h3><button onClick={()=>{setStep(-1);go(1)}}>全部测点 <ChevronRight size={16}/></button></div>
 <small>A01 · 网箱东侧　09:30　水深 0.5 m</small>{metrics}
 <button className="row" onClick={()=>go(4)}><Bell color="#ffa43e" fill="#ffa43e"/>溶解氧趋势提醒<ChevronRight/></button></>}</>:<>
 <h2 className="page-title">{tabs[tab]||'风险提醒'}</h2>
 {custom?(tab===3?<section><Compass/><h3>{name}</h3><p>自定义地点 · 暂未绑定设备</p></section>:empty):<>
 {tab===1&&<><p>无人船 01　·　巡测完成 3 / 3</p><div className="options">{['A01 东侧','A02 中部','A03 西侧'].map((s,i)=><button key={s} className={point===i?'on':''} onClick={()=>pick(i)}>{s}</button>)}</div><p>09:{30+point*10}　·　采样深度 0.5 m</p>{metrics}<p>点击水质指标，查看养殖区预测趋势。</p></>}
 {tab===2&&<><p>波塞冬模型 · 未来 30 天趋势示意</p><div className="options">{labels.map((s,i)=><button key={s} className={metric===i?'on':''} onClick={()=>select(i)}>{s}</button>)}</div>
 <section><h3>{labels[metric]}　{units[metric]}</h3><svg viewBox="0 0 302 132"><polyline points={points} fill="none" stroke="#00999b" strokeWidth="2"/>{series.map((n,i)=><g key={i} textAnchor="middle" fontSize="11" fill="#265065"><circle cx={16+i*54} cy={y(n)} r="4" fill="#00aca9"/><text x={16+i*54} y={y(n)-9}>{n.toFixed(1)}</text><text x={16+i*54} y="122">{i*6}天</text></g>)}</svg></section><p>示例曲线，尚未接入模型服务。</p></>}
 {tab===3&&<section><Compass/><h3>{name}</h3><p>养殖品种　{species[site]}</p><p>巡测设备　无人船 01</p><p>监测点位　A01、A02、A03</p><button onClick={()=>{setStep(-1);go(1)}}>查看巡测记录 →</button></section>}
 {tab===4&&<section><h3>溶解氧呈下降趋势</h3><p>示例预测显示，30 天内溶解氧从 {seriesValue(site)} 降至 {(values[site][2]-.6).toFixed(1)} mg/L。</p><button onClick={()=>{select(2);go(2)}}>查看预测曲线 →</button></section>}</>} {tab===3&&<button className="row" onClick={()=>move(0)}>新手教学 <ChevronRight/></button>}</>}
 <footer>巡测、预测和提醒均为模拟数据，仅供展示</footer></article>
 {step>=0&&<Guide step={step} move={move} custom={custom}/>}
 <nav>{tabs.map((s,i)=>{const Icon=icons[i];return <button key={s} aria-current={tab===i?"page":undefined} className={tab===i?'active':''} onClick={()=>{setStep(-1);go(i)}}><Icon size={22}/>{s}</button>})}</nav></main>
}
function seriesValue(site){return values[site][2].toFixed(1)}




