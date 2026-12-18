/**
 * Three.js motion studies for the Adityacoderx README.
 * With three@0.160.0 installed, run node neural-v5/src/render.cjs from the repo root.
 * To keep the README script-free, sample the projected meshes and export SVG keyframes.
 * The only regions this command updates are the marked scene blocks in the SVGs.
 */
const THREE = require('three')
const fs = require('node:fs')
const {join} = require('node:path')
const {sin,cos,PI,exp,pow} = Math
const TAU = PI*2
let seed=28
function rand(){ seed=seed*16807%2147483647; return seed/2147483647 }
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const loop=(n,fn)=>list(n+1,i=>fn(i%n/n))
const pt=(x,y,z)=>new THREE.Vector3(x,y,z)
const num=x=>+x.toFixed(1)
const xy=([x,y])=>num(x)+' '+num(y)
function camera(yaw,pitch,width){
  const cam = new THREE.OrthographicCamera(-width/2,width/2,width/2,-width/2,0.1,100)
  cam.position.setFromSphericalCoords(30,PI/2-pitch,yaw)
  cam.lookAt(0,0,0)
  cam.updateMatrixWorld()
  return (position)=>{
    const p=position.clone().project(cam)
    return [num(p.x*250),num(-p.y*250),p.z]
  }
}
const cmds=(points,closed=false)=>'M'+points.map(xy).join('L')+(closed?'Z':'')
const path=(d,fill='none',line='none',w=1,children='',more='')=>
  `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" ${more}>${children}</path>`
const poly=(points,fill,line='none',w=1)=>path(cmds(points,true),fill,line,w)
const dot=([x,y],r,c,inside='',opacity=1)=>`<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${c}" opacity="${opacity}">${inside}</circle>`
const group=(svg,transform='',more='')=>`<g transform="${transform}" ${more}>${svg}</g>`
const place=(x,y,svg)=>group(svg,'translate('+xy([x,y])+')')
const cycle=(duration,offset)=>`dur="${duration}s" begin="-${num(offset)}s" repeatCount="indefinite"`
const anim=(name,values,duration,offset=0)=>`<animate attributeName="${name}" values="${values.join(';')}" ${cycle(duration,offset)}/>`
const move=(type,values,duration,offset=0)=>`<animateTransform attributeName="transform" type="${type}" values="${values.join(';')}" ${cycle(duration,offset)}/>`
const pulse=(values,duration=3,offset=0)=>anim('opacity',values,duration,offset)
function beam(d,color,width,time,offset=0,length=7){
  return path(d,'none',color,width,anim('stroke-dashoffset',[0,-100],time,offset),
    `pathLength="100" stroke-dasharray="${length} ${100-length}" stroke-linecap="round"`)
}
function particle(d,color,r,time,offset=0){
  return '<g><animateMotion path="'+d+'" '+cycle(time,offset)+' />'+dot([0,0],r*4,'url(#glow)', '',.7)+dot([0,0],r,color)+'</g>'
}
function ring(x,y,rx,ry,color,opacity=1,inner='',width=1.1){
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" stroke="${color}" opacity="${opacity}" stroke-width="${width}" fill="none">${inner}</ellipse>`
}
function ripple([x,y],color,delay){
  return place(x,y,group(ring(0,0,17,7,color,1,'',2)+move('scale',[.22,1.6],2.3,delay)+pulse([1,0],2.3,delay)))
}
const white='#fff6ce', mint='#69ffe1', tangerine='#ffae44'
function field(){
  return list(58,i=>{
    const x=rand()*550-275,y=rand()*315-160,k=rand()
    return dot([x,y],num(.4+1.25*k),i%4?mint:white,i%5?'':pulse([.1,.95,.1],num(2+4*k),num(k*4)),num(.17+k*.44))
  }).join('')
}
function grid(project,y,size) {
  return group(list(27,i=>{
    const x=(i-13)*size
    return path([cmds([project(pt(x,y,-18)),project(pt(x,y,18))]),cmds([project(pt(-18,y,x)),project(pt(18,y,x))])].join(''),'none',mint,.84)
  }).join(''),'','opacity=".115"')
}
// A rigid triangulated crystal. Interpolate each projected facet with its own depth and lighting.
function crystal(radius,n,seconds){
  const geo=new THREE.IcosahedronGeometry(radius,0)
  const pos=geo.getAttribute('position')
  const frames=loop(n,f=>{
    const rotation=new THREE.Euler(.38+.22*sin(f*TAU),f*TAU+.5,.23)
    return list(pos.count,i=>{
      const p=pt().fromBufferAttribute(pos,i).applyEuler(rotation)
      const s=4*radius/(4*radius-p.z)
      return [p.x*s,p.y*s,p.z/radius]
    })
  })
  const result=list(pos.count/3,i=>{
    const faces=frames.map(a=>a.slice(i*3,i*3+3))
    const d=faces.map(f=>cmds(f,true))
    const opacity=faces.map(f=>num(.5+f.reduce((sum,p)=>sum+p[2],0)*.17))
    return path(d[0],['#2f62a0','#2bf2de','#006a93','#c4feff','#fdb444'][i%5],'#bbfff5',1.15,
      anim('d',d,seconds)+anim('opacity',opacity,seconds),'fill-opacity=".58" opacity="'+opacity[0]+'"')
  }).join('')
  geo.dispose()
  return result
}
function halo(){
  const light=dot([0,0],69,'url(#glow)','',.41)
  let s=light+crystal(40,26,10)
  for(const k of [-1,1]){
    const curve=list(66,i=>{
      const p=pt(66*cos(i*TAU/66),16*sin(i*TAU/66),0).applyEuler(new THREE.Euler(0,0,.55*k))
      return [p.x,p.y]
    })
    const d=cmds(curve,true)
    s+=path(d,'none',k>0?mint:tangerine,1.35,'','opacity=".6"')
    s+=particle(d,k>0?white:mint,3.5,k>0?5.3:3.9,1.1)
  }
  return place(501,75,group(s+move('translate',['0 0','0 -5','0 0'],4)))
}
// Bengaluru. Orthographic projection makes the road grid and tower edges share their vanishing direction.
function city(){
  const p=camera(.78,.482,12.2)
  let s=grid(p,0,.79)
  const ground=y=>[[-4,-4],[4,-4],[4,4],[-4,4]].map(([x,z])=>p(pt(x,y,z)))
  s+=poly(ground(-.24),'#041722','#266775',2)+poly(ground(0),'#092435','#65b8bd',1)
  for(let i=-4;i<=4;i++){
    for(const along of [true,false]){
      const road=cmds([-4,4].map(j=>p(along?pt(i,0,j):pt(j,0,i))))
      s+=path(road,'none','#1b5869',3.6)
      s+=beam(road,(i+along)%3?mint:white,1.9,num(3+rand()*2),num(rand()*5),2)
    }
  }
  const blocks=[]
  const cube=new THREE.BoxGeometry()
  const cities=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial(),64)
  for(let i=0;i<64;i++){
    const x=(i%8)-3.5,z=Math.floor(i/8)-3.5
    const h=.14+1.18*rand()**1.9+1.34*exp(-.2*((x+1)**2+(z+.5)**2))
    const size=.45+rand()*.32
    const matrix=new THREE.Matrix4().makeScale(size,h,size).setPosition(x,h/2,z)
    cities.setMatrixAt(i,matrix)
    blocks.push({i,h,depth:p(pt(x,0,z))[2]})
  }
  blocks.sort((a,b)=>b.depth-a.depth)
  for(const {i,h} of blocks){
    const matrix=new THREE.Matrix4()
    cities.getMatrixAt(i,matrix)
    const base=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
    const [a,b,c,d]=base.map(([x,z])=>p(pt(x,.5,z).applyMatrix4(matrix)))
    const under=q=>[q[0],q[1]+h*36.3]
    const lights=rand()>.55
    s+=poly([c,d,under(d),under(c)],'url(#glass)','#358592',.7)
    s+=poly([c,b,under(b),under(c)],'#103248','#23798c',.66)
    s+=poly([a,b,c,d],lights?'#52e6cd':'#28aec3','#b7fff4',.8)
    const rows=[]
    for(let j=5;j<h*36-1;j+=4.6){
      rows.push(cmds([[d[0]+2,d[1]+j+1],[c[0]-2,c[1]+j-1]]))
    }
    if(rows.length)s+=path(rows.join(''),'none',lights?'#ffdb8c':'#6af7f2',1.4,i%7?'':pulse([.25,1,.25],3.5,i*.4),'opacity=".65"')
    if(h>1.27){
      const x=(a[0]+c[0])/2,y=(a[1]+c[1])/2
      s+=path('M'+xy([x,y])+'v-13','none','#9cb8d1',1.2)+dot([x,y-13],2.1,'#ff7964',pulse([1,.18,1],1.9,i*.16))
    }
  }
  cube.dispose();cities.material.dispose()
  // Seven stops and three intermediate bends. A moving light traces the patrol.
  const stops=[[-3,-2],[0,-2],[0,-3],[3,-3],[3,1],[1,1],[1,3],[-2,3],[-2,1],[-3,1]].map(([x,z])=>pt(x,1.96,z))
  const line=cmds(stops.map(p),true)
  for(const i of [0,2,3,4,6,7,9]){
    const a=stops[i],b=a.clone();b.y=0
    s+=path(cmds([p(a),p(b)]),'none',tangerine,1.45,'','opacity=".83"')
  }
  s+=path(line,'none','#ff8939',16,'','opacity=".19"')+path(line,'none','#2a1b2a',9)+path(line,'none','#ff944e',5.4)+path(line,'none','#ffe8a2',2.7)
  for(const i of [0,2,3,4,6,7,9]){
    const b=p(stops[i])
    s+=ripple(b,tangerine,i*.56)+dot(b,7.7,'#342035')+dot(b,5.6,tangerine)+dot(b,3.1,white)
  }
  s+=beam(line,'#fff8d4',5,5.8,0,10)+particle(line,'white',5.3,5.8,.58)
  cities.dispose()
  return place(0,16,s)
}
// Pairs of record streams meet inside a spinning classifier.
function matching(){
  let s=ring(0,91,81,14,mint,.34)+ring(0,91,104,20,mint,.18)
  for(const sign of [-1,1]){
    for(let j=0;j<4;j++){
      const col=sign<0?'#67ffe0':'#ffb857'
      const y=(j-1.5)*62
      const x=sign*(169+12*(j%2))
      const to=(j%2?1:-1)*39
      const spline=new THREE.CubicBezierCurve3(pt(x,y,0),pt(x*.6,y,7),pt(x*.64,to,6),pt(sign*44,0,0))
      const d=cmds(spline.getPoints(28).map(q=>[q.x,q.y]))
      s+=path(d,'none',col,1.5,'','opacity=".49"')+beam(d,col,2.9,2.9,j*.74,15)+particle(d,white,3.2,2.9,j*.74+.44)
      const record= '<rect width="82" height="39" rx="9" y="5" fill="#040f23" stroke="#344666"/><rect width="82" height="39" rx="9" fill="#111f36" stroke="'+col+'" stroke-width="1.6"/>'+
        dot([16,19],6.5,col,pulse([.4,1,.4],2.9,j*.74))+
        path('M32 14h35M32 24h'+(21+4*(j%3)),'none','#e9f6ff',3,'','stroke-linecap="round"')
      s+=place(x-41,y-20,group(group(record,'skewY('+(-sign*4)+')')+move('translate',['0 0','0 -5','0 0'],3.8,.85*j)))
    }
  }
  s+=dot([0,0],102,'url(#glow)','',.41)+crystal(77,27,10.5)
  for(let i=0;i<2;i++){
    const d=cmds(list(54,j=>[109*cos(j*TAU/54),44*sin(j*TAU/54)]),true)
    s+=group(path(d,'none',i?tangerine:mint,1.25,'','opacity=".65"')+particle(d,white,3.6,5.1,i*2),'rotate('+(i?36:-36)+')')
  }
  s+=dot([0,0],31,'#072934','',.95)+ring(0,0,31,31,mint,.97,'',2.4)+path('M-14 0l10 10 20-21','none','#affff0',6,'','stroke-linecap="round" stroke-linejoin="round"')
  return s
}
// A 21-landmark hand. Each fingertip follows a chain of three rotations.
function hand(){
  const model=new THREE.Group()
  const nodes=[]
  function joint(parent,x,y,z){
    const o=new THREE.Object3D()
    parent.add(o);o.position.set(x,y,z);nodes.push(o);return o
  }
  joint(model,.14,-2.68,0)
  const bones=[
    [-.75,-1.88,.27,.96,[.90,.74,.53]],
    [-1.07,-.28,-.18,.19,[1.22,.91,.55]],
    [-.34,-.08,.02,.05,[1.32,.95,.65]],
    [.42,-.21,-.02,-.08,[1.2,.86,.58]],
    [1.10,-.53,-.19,-.20,[.98,.67,.47]]
  ]
  bones.forEach(([x,y,z,spread,lengths])=>{
    let link=joint(model,x,y,z)
    for(const len of lengths)link=joint(link,0,len,0)
  })
  const frames=loop(20,f=>{
    const t=f*TAU,k=pow(.5-.5*cos(t),1.6)
    model.rotation.set(-.1+.16*sin(t),.37*sin(t),-.05+.09*sin(t*2))
    bones.forEach(([x,y,z,spread],i)=>{
      const a=1+4*i
      nodes[a].rotation.z=spread*(1-.25*k)
      for(let j=0;j<3;j++){
        nodes[a+j].rotation.x=i===0?.22:.09+.06*sin(t+j*.7+i)+((i===2||i===3)?[1.24,1.54,.87][j]*k:0)
      }
    })
    nodes[2].rotation.z=-.23;nodes[3].rotation.z=-.18
    model.updateMatrixWorld()
    return nodes.map(n=>{
      const v=pt().setFromMatrixPosition(n.matrixWorld)
      const m=40.7/(1-v.z*.056)
      return [num(v.x*m+12),num(-v.y*m)]
    })
  })
  const edge=[0,1,2,3,4,3,2,1,5,6,7,8,7,6,5,9,10,11,12,11,10,9,13,14,15,16,15,14,13,17,18,19,20,19,18,17,0,5]
  const d=frames.map(a=>cmds(edge.map(i=>a[i])))
  const polygons=frames.map(a=>cmds([0,1,5,9,13,17].map(i=>a[i]),true))
  let s=path('M-97 -124h-27v27M97 -124h27v27M-97 124h-27v-27M97 124h27v-27','none',mint,3)
  for(let i=-5;i<=5;i++){
    const x=i*21
    s+=path(`M${x} -118v236M-118 ${x}h236`,'none',mint,1,'','opacity=".09"')
  }
  s+=path(polygons[0],'#56ecdf',mint,1,anim('d',polygons,6.5),'fill-opacity=".19"')
  s+=path(d[0],'none','#04f4d3',13,anim('d',d,6.5),'opacity=".15"')
  s+=path(d[0],'none',mint,4,anim('d',d,6.5))+path(d[0],'none',white,1.25,anim('d',d,6.5))
  for(let i=0;i<21;i++){
    const tip=i>0&&i%4===0
    let n=dot([0,0],tip?7:4.6,tip?tangerine:'#c4fff8')+dot([-1,-1],2.3,'white')
    if(tip)n+=ring(0,0,11,11,'#ffedb5',1,pulse([1,.25,1],2.1,i*.53),1.7)
    const loc=frames.map(q=>xy(q[i]))
    s+=group(n+move('translate',loc,6.5),'translate('+loc[0]+')')
  }
  s+=group('<rect width="238" height="43" y="-43" x="-119" fill="url(#scan)"/>'+path('M-119 0h238','none','#ceffff',1.75)+move('translate',['0 -97','0 113','0 -97'],4.8,1.6))
  for(const side of [-1,1])for(let i=0;i<15;i++){
    const x=side*(140+i*7.2)
    const height=loop(12,f=>num(3+(9+49*sin(f*TAU+i*.29)**2)*sin(PI*(i+1)/16)))
    const bars=height.map(y=>'M'+x+' '+(-y)+'V'+y)
    s+=path(bars[0],'none',i%6?mint:white,3.8,anim('d',bars,1.9),'opacity=".8" stroke-linecap="round"')
  }
  return s
}
// A wave travels across samples of a height field. The markers bob with the terrain.
function terrain(){
  const project=camera(-.61,.52,12.3)
  const mesh=new THREE.PlaneGeometry(9.35,6.5,29,18)
  mesh.rotateX(-PI/2)
  function point(x,z,t){
    const height=.16*cos(x+z*1.6)+.20*sin(2.5*x+.58*z-TAU*t)+.75*exp(-.39*((x+2.68)**2+(z+.48)**2))+1.11*exp(-.77*((x-2.33)**2+(z+.42)**2))+.42*exp(-.96*((x-1.2)**2+(z-1.81)**2))
    return project(pt(x,height-.51,z))
  }
  let s=grid(project,-1,.81)
  const attr=mesh.getAttribute('position')
  const frames=loop(10,t=>list(attr.count,i=>point(attr.getX(i),attr.getZ(i),t)))
  for(let z=0;z<19;z++){
    const rows=frames.map(f=>f.slice(z*30,z*30+30))
    const a=rows.map(pts=>cmds(pts))
    const d=rows.map(pts=>cmds([...pts,[pts.at(-1)[0],pts.at(-1)[1]+18],[pts[0][0],pts[0][1]+18]],true))
    s+=path(d[0],'#0b2541','none',0,anim('d',d,6.1),'opacity=".71"')
    s+=path(a[0],'none',z%3?'#589ef4':'#73ffe6',1.6,anim('d',a,6.1))
  }
  list(30,x=>{
    const d=frames.map(f=>cmds(list(19,z=>f[z*30+x])))
    s+=path(d[0],'none','#8de6ff',1.13,anim('d',d,6.1),'opacity=".58"')
  })
  mesh.dispose()
  const stops=[[-2.74,-1.68],[2.59,-1.19],[-2.48,1.73],[2.2,1.76],[.25,-.15]]
  const points=stops.map(a=>point(...a,0))
  for(let j=0;j<4;j++){
    const [x,y]=points[j],[u,v]=points[4]
    const d='M'+xy([x,y])+'Q'+xy([(x+u)/2,(y+v)/2-70])+' '+xy([u,v])
    s+=path(d,'none','#ffd78b',1.7)+particle(d,white,3,2.6,j*.68)
  }
  points.forEach(([x,y],j)=>{
    const big=j===4, scale=big?1:.56
    const pin=path('M0 0C-8-12-29-34-29-54a29 29 0 1 1 58 0C29-34 8-12 0 0Z','url(#pin)','#ffeab1',1.45)+dot([0,-53],12.3,'#441e38')+dot([-2,-55],8,'#191d34')
    s+=dot([x,y+3],6,tangerine)+ripple([x,y],white,.74*j)+place(x,y-3,group(group(pin+move('translate',['0 0','0 -10','0 0'],3.2,j*.6)),'scale('+scale+')'))
  })
  return place(0,4,s)
}
// A tilted gas giant. Rings are split into far and near arcs to preserve occlusion.
function planet(){
  function bands(near){
    let rings=''
    for(let j=0;j<9;j++){
      const r=117+j*11
      const d=cmds(list(46,i=>{
        const a=PI*i/45+(near?0:PI)
        return [r*cos(a),r*.237*sin(a)]
      }))
      const color=[white,tangerine,'#ff7754',mint][j%4]
      rings+=path(d,'none',color,j===3?3.6:1,'','opacity="'+(j===3?.78:.44)+'"')
      rings+=beam(d,color,j%3?1.5:2.8,3+j/4,j*.94,5)
      if(j%3===0)rings+=particle(d,white,2.8,4+j/4,j*1.5)
    }
    return rings
  }
  const grad=dot([0,0],134,'url(#sunrise)','',.65)
  let ball=dot([0,0],94,'url(#planet)')
  const clips='<clipPath id="rim"><circle r="93"/></clipPath>'
  let code=''
  const tokens=['Java','API','{}','SQL','AI','git','POST','01','JS','AWS','ML','REST','GET','if']
  for(let i=0;i<11;i++){
    const lat=(i-5)*.221
    const r=sin(lat)*94
    const edge=cos(lat)*94
    const d='M'+xy([-edge,r])+'q'+xy([edge,26*cos(lat)])+' '+xy([2*edge,0])
    const id='latitude'+i
    const line=list(10,j=>tokens[(j+5*i)%tokens.length]).join('  ')+'  '
    code+='<defs><path d="'+d+'" id="'+id+'"/></defs>'
    code+='<text fill="'+(i%3===0?white:'#fff6b2')+'" font-size="11.6" font-weight="bold" font-family="monospace" xml:space="preserve"><textPath xlink:href="#'+id+'" startOffset="-60" textLength="900" lengthAdjust="spacingAndGlyphs">'+anim('startOffset',[-300,0],10+i*.46,i*.59)+line.repeat(3)+'</textPath></text>'
  }
  ball+=clips+group(code,'','clip-path="url(#rim)" opacity=".88"')+ring(0,0,93,93,'#ffc487',1,'',2)
  let moons=''
  for(const [x,y,r] of [[-139,-91,14],[127,100,21],[182,76,8]]){
    moons+=place(x,y,group(dot([0,0],r,'url(#planet)')+ring(0,0,r,r,'#ffc493',1)+move('translate',['0 -5','0 6','0 -5'],5.4,r/4)))
  }
  return group(grad+bands(false)+ball+bands(true)+moons,'rotate(-24)')
}
// Mesh stream for section dividers and the closing signature.
function ribbon(w,h){
  const curve=(i,t)=>new THREE.CatmullRomCurve3(list(10,j=>{
    const f=j/9
    return pt((f-.5)*w, h*(.56*sin(8*f+TAU*t+i*.16)+.45*cos(i*.17+f*4))*sin(PI*f),.44*h*cos(i*.24+f*6+TAU*t))
  }))
  let s=''
  for(let i=0;i<12;i++){
    const d=loop(8,t=>cmds(curve(i,t).getPoints(23).map(q=>[q.x,q.y+q.z*.28])))
    s+=path(d[0],'none',i<7?'#5ef9dc':'#ffaa51',1.4,anim('d',d,9),'opacity=".44"')
  }
  return s
}
const projects={gridlock:city,entity:matching,asl:hand,location:terrain,portfolio:planet}
const artifacts={
  'aditya':halo(),
  'signature':place(550,81,ribbon(1150,80)),
  'work':place(890,52,ribbon(403,43)),
  'stack':place(890,52,ribbon(403,43)),
  'credentials':place(936,52,ribbon(310,43)),
  'activity':place(890,52,ribbon(403,43))
}
for(const [key,draw] of Object.entries(projects)){
  const body=field()+group(draw()+move('translate',['0 2','0 -3','0 2'],6.2))
  artifacts[key]=place(833,150,body)
}
for(const [key,scene] of Object.entries(artifacts)){
  const filename=join(__dirname,'..',key+'.svg')
  const original=fs.readFileSync(filename,'utf8')
  const region=/<!--scene-->[\s\S]*?<!--end-scene-->/
  if(!region.test(original)||/NaN|Infinity/.test(scene)) throw Error('Invalid scene in '+filename)
  fs.writeFileSync(filename,original.replace(region,'<!--scene-->'+scene+'<!--end-scene-->'))
}
