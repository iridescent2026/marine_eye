import React,{useEffect,useRef} from 'react'
import * as T from 'three'

export default function Shark({finish}){
 const ref=useRef()
 useEffect(()=>{
  const canvas=ref.current
  let renderer
  try {renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
  catch {finish();return}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.03,60)
  const fish=new T.Group()
  scene.add(fish,new T.HemisphereLight(0xbaffff,0x75b8ce,1.7))
  const sun=new T.DirectionalLight(0xeaffff,3)
  sun.position.set(3,6,2)
  scene.add(sun)
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize',resize)
  const materials=[],geos=[],moving=[]
  function mesh(g,color,flex=false){
    const m=new T.MeshStandardMaterial({color:color||0xffffff,vertexColors:!color,side:T.DoubleSide,roughness:.48})
    const obj=new T.Mesh(g,m)
    fish.add(obj)
    materials.push(m);geos.push(g)
    if(flex)moving.push([g.attributes.position,g.attributes.position.array.slice()])
    return obj
  }
  // Cross sections run from the broad snout to the tail.
  const TAU=Math.PI*2
  function surface(u,a){
    const r=Math.sqrt(1-Math.exp(-u*36))*(1-.9*u**1.32)
    return [1.32*r*Math.sin(a),r*(.76+.21*Math.sin(u*TAU))*Math.cos(a),-9*u]
  }
  const pos=[],colors=[],idx=[]
  for(let i=0;i<=120;i++)for(let j=0;j<=96;j++){
    const u=(i/120)**1.5,a=j*TAU/96,k=i*97+j
    pos.push(...surface(u,a))
    const c=new T.Color(0x135478).lerp(new T.Color(0x032a47),Math.max(0,Math.cos(a)))
    c.lerp(new T.Color(0xe1f5ee),T.MathUtils.smoothstep(-Math.cos(a),.12,.38))
    colors.push(c.r,c.g,c.b)
    if(i&&j)idx.push(k-98,k,k-1,k-98,k-97,k)
  }
  const body=new T.BufferGeometry()
  body.setIndex(idx)
  body.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  body.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  body.computeVertexNormals()
  mesh(body,null,true)
  const dots=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0x99dae0}),420)
  let count=0
  for(let i=0;i<20;i++)for(let j=-9;j<=9;j++){
    const u=.004+.0014*i*i+.001*Math.sin(j*12+i)
    const a=j*.17+.04*Math.sin(i*3+j)
    const [x,y,z]=surface(u,a)
    if(y<.05&&u<.04)continue
    const s=.018+.017*(1+Math.cos(i*71+j*22))*.5
    dots.setMatrixAt(count++,new T.Matrix4().makeScale(s,s,s).setPosition(x,y,z))
  }
  dots.count=count;fish.add(dots)
  function oval(x,y,z,w,h,d,color){
    const o=mesh(new T.SphereGeometry(1,36,20),color)
    o.scale.set(w,h,d);o.position.set(x,y,z);return o
  }
  for(const side of [-1,1]){
    oval(side*1.026,.03,-.25,.126,.127,.107,0x062238)
    oval(side*1.044,.04,-.176,.079,.079,.056,0xbd944a)
    oval(side*1.044,.04,-.141,.059,.059,.044,0x020912)
    oval(side*1.029,.065,-.1,.017,.017,.012,0xffffff)
  }
  function lip(y,r,color){
    const path=[]
    for(let i=-20;i<=20;i++){
      const x=i/20
      path.push(new T.Vector3(x*.91,y+.094*x*x,-.012-.146*x*x-.04*x**6))
    }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),48,r,10,false),color)
  }
  lip(-.167,.082,0x94c3cd);lip(-.132,.062,0x03172b);lip(-.065,.028,0x548799)
  function fin(points){
    const g=new T.BufferGeometry()
    const p=[],indexes=[]
    for(const [x,y,z] of points)p.push(x,y,z)
    for(let i=1;i<points.length-1;i++)indexes.push(0,i,i+1)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(indexes);g.computeVertexNormals();mesh(g,0x115372,true)
  }
  for(const s of [-1,1]){
    fin([[s*.7,-.26,-2],[s*1.5,-.24,-2.35],[s*2.7,-.42,-3.3],[s*3.48,-.72,-4.5],[s*2.42,-.47,-3.97],[s*1,-.36,-3.91]])
    fin([[0,0,-8.5],[0,s*.4,-9],[0,s*1.7,-10.2],[0,s*.55,-9.65],[0,0,-9.26]])
  }
  fin([[0,.45,-3],[0,1.1,-3.7],[0,1.64,-4.7],[0,.5,-4.6],[0,.25,-5.4]])
  let frame,start
  function animate(now){
    start??=now
    const t=(now-start)/1000,p=Math.min(t/3.3,1)
    for(const [attr,base] of moving){
      for(let i=0;i<attr.count;i++){
        const z=base[i*3+2]
        attr.setX(i,base[i*3]+Math.sin(t*5+z*.68)*Math.max(0,-z-4)**2*.055)
      }
      attr.needsUpdate=true
    }
    const distance=15*(1-p)+.35
    fish.position.set((1-p)*(-2.6+Math.sin(t*3)),(1-p)*1.05,-distance/Math.min(camera.aspect,1.35))
    fish.rotation.set(-.12*(1-p),(.94*Math.cos(p*3)+.15*Math.sin(t*5))*(1-p),.09*Math.sin(t*3))
    renderer.render(scene,camera)
    if(p<1)frame=requestAnimationFrame(animate)
    else finish()
  }
  frame=requestAnimationFrame(animate)
  return ()=>{
    cancelAnimationFrame(frame)
    window.removeEventListener('resize',resize)
    for(const resource of [...materials,...geos,dots,dots.geometry,dots.material,renderer])resource.dispose()
  }
 },[finish])
 return <canvas ref={ref} className="shark"/>
}


