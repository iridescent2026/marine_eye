import React,{useState} from 'react'
import {House,Ship,MapPin,ArrowUpRight,ChevronRight,Bell,Compass,Cloud,Folder,Thermometer,Waves,Bubbles,Leaf,Sparkles} from 'lucide-react'
import Intro from './Intro'
import {Location,Guide,readSite,sites} from './Welcome'

const tabs=['首页','巡测','预测','档案']
const icons=[House,Ship,Cloud,Folder]
const metricIcons=[Thermometer,Waves,Bubbles,Leaf]
const points=['A01 东侧','A02 中部','A03 西侧']
const species=['大黄鱼','青蟹','大黄鱼']
const values=[[22.6,30.8,6.7,2.8],[23.1,28.9,6.1,3.4],[24.3,31.2,6.4,2.5]]
const labels=['水温','盐度','溶解氧','叶绿素 a']
const units=['°C','PSU','mg/L','μg/L']
const offsets=[[0,.4,.2,.7,1.1,.9],[0,-.1,-.3,.1,.4,.2],[0,.1,-.2,-.5,-.3,-.6],[0,.2,.6,.3,.1,.4]]
const signed=n=>Math.abs(n)<.05?'0.0':(n>0?'+':'')+n.toFixed(1)
/* 渔业智能助手（fisheries-ai）分析页地址：可用构建环境变量 VITE_FISHERIES_AI_URL 覆盖，
   默认指向本机 uvicorn 运行的端口。 */
const agentUrl=import.meta.env.VITE_FISHERIES_AI_URL||'http://127.0.0.1:8000/static/chat.html'

/* 指标卡里的 30 天迷你趋势 */
function Spark({series}){
  const min=Math.min(...series),max=Math.max(...series),span=max-min||1
  const pt=(n,i)=>`${2+i*46/5},${17-13*(n-min)/span}`
  const line=series.map(pt).join(' ')
  return <svg className="spark" viewBox="0 0 50 20" preserveAspectRatio="none" aria-hidden="true">
    <polygon points={`2,20 ${line} 48,20`}/><polyline points={line}/>
  </svg>
}

/* 预测曲线：面积渐变 + 参考网格 + 逐点数值 */
function Trend({series,unit,id}){
  const W=302,H=178,L=14,R=14,T=26,B=26,last=series.length-1
  const min=Math.min(...series),max=Math.max(...series),pad=(max-min)*.4||1
  const lo=min-pad,hi=max+pad
  const x=i=>L+i*(W-L-R)/last
  const y=n=>T+(H-T-B)*(1-(n-lo)/(hi-lo))
  const line=series.map((n,i)=>`${x(i)},${y(n)}`).join(' ')
  return <svg className="trend" viewBox={`0 0 ${W} ${H}`} role="img"
    aria-label={`未来 30 天趋势：由 ${series[0].toFixed(1)} 变为 ${series[last].toFixed(1)} ${unit}`}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#36f2df" stopOpacity=".32"/><stop offset="1" stopColor="#36f2df" stopOpacity="0"/>
    </linearGradient></defs>
    {[0,.5,1].map(k=><line key={k} className="grid" x1={L} x2={W-R} y1={T+k*(H-T-B)} y2={T+k*(H-T-B)}/>)}
    <polygon points={`${x(0)},${H-B} ${line} ${x(last)},${H-B}`} fill={`url(#${id})`}/>
    <polyline className="line" points={line} pathLength="1"/>
    {series.map((n,i)=><g key={i}>
      <circle className={i===last?'dot on':'dot'} cx={x(i)} cy={y(n)} r={i===last?4.6:3.4}/>
      <text className="val" x={x(i)} y={y(n)-11} textAnchor="middle">{n.toFixed(1)}</text>
      <text className="axis" x={x(i)} y={H-B+17} textAnchor="middle">{i*6}天</text>
    </g>)}
  </svg>
}

function Stats({series,unit}){
  const a=series[0],b=series[series.length-1]
  return <div className="stats">
    <div><small>当前</small><b>{a.toFixed(1)}</b><span className="unit">{unit}</span></div>
    <div><small>30 天后</small><b>{b.toFixed(1)}</b><span className="unit">{unit}</span></div>
    <div><small>变化</small><b>{signed(b-a)}</b><span className="unit">{unit}</span></div>
  </div>
}

export default function Mobile(){
  const [entered,enter]=useState(false)
  const [tab,go]=useState(0)
  const [name,choose]=useState(readSite)
  const [editing,edit]=useState(false)
  const [step,setStep]=useState(-1)
  const site=sites.indexOf(name)
  const custom=site<0
  const [metric,select]=useState(0)
  const [point,pick]=useState(0)
  function move(i){setStep(i);go(Math.max(0,i));pick(0)}
  const trend=m=>custom?[]:offsets[m].map(n=>values[site][m]+n)
  const series=trend(metric)
  const location=<button className="location" onClick={()=>edit(true)}><MapPin size={18}/><span>{name}</span><ChevronRight size={16}/></button>
  const empty=<section><Compass/><h3>该地点暂无数据</h3><p>可查看三维海图，或切换到现有养殖区体验模拟数据。</p><button onClick={()=>edit(true)}>切换地点 <ChevronRight size={16}/></button></section>
  const metrics=custom?null:<div className="metrics">{labels.map((l,i)=>{
    const t=trend(i),d=t[t.length-1]-t[0]
    return <button key={l} onClick={()=>{select(i);setStep(-1);go(2)}}>
      <small>{React.createElement(metricIcons[i],{size:17})}{l}</small>
      <span className="num"><strong>{(values[site][i]+(tab===1?[0,.2,-.3][point]:0)).toFixed(1)}</strong><span className="unit">{units[i]}</span></span>
      {tab===0&&<span className={d<-.05?'chg down':d>.05?'chg up':'chg'}>30 天 {signed(d)}</span>}
      {tab===1&&<><Spark series={t}/><span className={d<-.05?'chg down':d>.05?'chg up':'chg'}>30 天 {signed(d)}</span></>}
    </button>})}</div>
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
  <button className="row" onClick={()=>go(4)}><Bell color="#ffa43e" fill="#ffa43e"/>溶解氧趋势提醒<ChevronRight/></button></>}
  <button className="ai-entry" onClick={()=>{const w=window.open(agentUrl,'_blank','noopener');if(!w)location.href=agentUrl}}><span className="ai-ic"><Sparkles size={18}/></span><span className="ai-tx"><b>渔业智能助手</b><small>AI 养殖分析 · 智能问答</small></span><ArrowUpRight size={18} className="ai-go"/></button>
  </>:<>
  <h2 className="page-title">{tabs[tab]||'风险提醒'}</h2>
  {custom?(tab===3?<section><Compass/><h3>{name}</h3><p>自定义地点 · 暂未绑定设备</p></section>:empty):<>
  {tab===1&&<><p>无人船 01　·　巡测完成 3 / 3</p>
  <div className="options tour-rail" style={{'--idx': point}}>
    {points.map((s,i)=><button key={s} className={point===i?'on':''} onClick={()=>pick(i)}>{s}</button>)}
    <input className="tour-slider" type="range" min="0" max="2" step="1" value={point}
      aria-label="切换测点" onChange={e=>pick(Number(e.target.value))}/>
  </div>
  <p>09:{30+point*10}　·　采样深度 0.5 m</p>{metrics}
  <section className="cmp"><h3>三点对比</h3>
  <table className="cmp-portrait"><thead><tr><th>指标</th>{points.map((s,i)=><th key={s} className={point===i?'on':''}>{s.slice(0,3)}</th>)}</tr></thead>
  <tbody>{labels.map((l,i)=><tr key={l}><th><button onClick={()=>{select(i);setStep(-1);go(2)}}>{l}<ChevronRight size={14}/></button></th>
  {values.map((v,j)=><td key={j} className={point===j?'on':''}>{v[i].toFixed(1)}</td>)}</tr>)}</tbody></table>
  <table className="cmp-landscape"><thead><tr><th>测点</th>{labels.map((l,i)=><th key={l}><button onClick={()=>{select(i);setStep(-1);go(2)}}>{l}</button></th>)}</tr></thead>
  <tbody>{points.map((s,j)=><tr key={s} className={point===j?'row-on':''}><th><button onClick={()=>pick(j)}>{s.slice(0,3)}</button></th>
  {values[j].map((v,i)=><td key={i} className={point===j?'on':''}>{v.toFixed(1)}</td>)}</tr>)}</tbody></table>
  <p>点指标名称查看该指标的 30 天预测。</p></section></>}
  {tab===2&&<><p>波塞冬模型 · 未来 30 天趋势示意</p><div className="options">{labels.map((s,i)=><button key={s} className={metric===i?'on':''} onClick={()=>select(i)}>{s}</button>)}</div>
  <section className="chart"><h3>{labels[metric]}<span className="unit">{units[metric]}</span></h3><Trend series={series} unit={units[metric]} id="fg"/><Stats series={series} unit={units[metric]}/></section><p>示例曲线，尚未接入模型服务。</p></>}
  {tab===3&&<section className="profile"><div className="who"><Compass/><div><h3>{name}</h3><p>养殖品种　{species[site]}</p></div></div>
  <dl><div><dt>巡测设备</dt><dd>无人船 01</dd></div><div><dt>监测点位</dt><dd>A01 · A02 · A03</dd></div><div><dt>采样深度</dt><dd>0.5 m</dd></div><div><dt>最近巡测</dt><dd>09:30</dd></div></dl>
  <button onClick={()=>{setStep(-1);go(1)}}>查看巡测记录 <ChevronRight size={16}/></button></section>}
  {tab===4&&<section className="alert"><span className="tag"><Bell size={13}/>溶解氧</span><h3>溶解氧呈下降趋势</h3>
  <p>示例预测显示，30 天内溶解氧从 {values[site][2].toFixed(1)} 降至 {(values[site][2]-.6).toFixed(1)} mg/L。</p>
  <Trend series={trend(2)} unit={units[2]} id="al"/>
  <button onClick={()=>{select(2);go(2)}}>查看预测曲线 <ChevronRight size={16}/></button></section>}</>} {tab===3&&<button className="row" onClick={()=>move(0)}>新手教学 <ChevronRight/></button>}</>}
  <footer>巡测、预测和提醒均为模拟数据，仅供展示</footer></article>
  {step>=0&&<Guide step={step} move={move} custom={custom}/>}
  <nav>{tabs.map((s,i)=>{const Icon=icons[i];return <button key={s} aria-current={tab===i?"page":undefined} className={tab===i?'active':''} onClick={()=>{setStep(-1);go(i)}}><Icon size={22}/>{s}</button>})}</nav></main>
}
