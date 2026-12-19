import * as THREE from 'three'

const TAU = Math.PI * 2
const ink = '#152439'
const cream = '#fff1c9'
const gold = '#ffca17'
const tangerine = '#fd5723'

// The arena is deterministic across clients. Keep its randomness separate from gameplay.
function sequence() {
  let seed = 218
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
}

function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function polygon(c, color, points) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1])
  c.closePath()
  c.fill()
}

function circle(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}

// Wide, slanted sports lettering, sized by its actual font metrics.
function tag(c, text, x, z, width, height, color, outline = null, stroke = 0) {
  c.save()
  const cjk = /[一-鿿]/.test(text)
  c.font = cjk
    ? '900 100px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'
    : '1000 100px "Arial Black", "Helvetica Neue", Arial, sans-serif'
  if (cjk) c.letterSpacing = '6px'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.translate(x, z)
  c.transform(1, 0, cjk ? -.12 : -.21, 1, 0, 0)
  c.scale(width / c.measureText(text).width, height / (cjk ? 95 : 74))
  c.lineJoin = 'round'
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = stroke + 8
    c.strokeText(text, 0, 0)
  }
  c.fillStyle = color
  if (stroke) {
    c.strokeStyle = color
    c.lineWidth = stroke
    c.strokeText(text, 0, 0)
  }
  c.fillText(text, 0, 0)
  c.restore()
}

function pavement(c, w, h) {
  const rand = sequence()
  c.save()
  c.scale(w / 20, h / 18)
  c.translate(10, 2.5)
  c.fillStyle = '#253547'
  c.fillRect(-10, -2.5, 20, 18)
  c.fillStyle = '#34465a'
  for (let x = -10; x < 10; x+=2)
    for (let z = -2.5; z < 15.5; z+=1.5) c.fillRect(x+.01, z+.01, 1.98, 1.48)

  const rim = 1.575, radius = 6.75
  const cornerAngle = Math.acos(6.6 / radius)
  function threePoint() {
    c.beginPath()
    c.moveTo(6.6, 0)
    c.arc(0, rim, radius, cornerAngle, Math.PI - cornerAngle)
    c.lineTo(-6.6, 0)
  }

  c.fillStyle = '#173952'
  c.fillRect(-7.77, -.26, 15.54, 14.02)
  c.fillStyle = '#226580'
  c.fillRect(-7.5, 0, 15, 13.5)
  c.save()
  c.beginPath()
  c.rect(-7.5, 0, 15, 13.5)
  c.clip()
  // Loose screen-printed brush marks at the edge of the playing area.
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    polygon(c, '#205571', [7.5,0,7.5,13.5,1.2,13.5,6,8.5,3.6,10,7.4,4])
    polygon(c, '#254962', [7.5,4.9,7.5,13.5,2.6,13.5,6.5,10,5,10.9])
    for (let i=0; i<28; i++) {
      const x=6+rand()*2, z=8+rand()*7, n=rand()*2
      polygon(c, rand()<.6 ? '#19405d78' : '#38b7bc46', [x,z,x-n,z+n*1.23,x-.05,z+.2])
    }
    for (let i=0; i<45; i++) for(let j=0; j<13; j++) {
      circle(c, 7.45-j*.102, 7+i*.115+j*.065, .035*(1-j/14), '#74efec55')
    }
    c.restore()
  }
  threePoint()
  c.fillStyle = '#25838b'
  c.fill()
  c.strokeStyle = '#359795'
  c.lineWidth = .58
  c.stroke()
  c.fillStyle = '#dd6d35'
  c.fillRect(-2.45, 0, 4.9, 5.8)
  c.fillStyle = '#f49843'
  c.fillRect(-2.31, 0, 4.62, 5.66)
  circle(c, 0, rim, 1.25, '#f5ac49')
  circle(c, 0, 13.5, 1.8, '#183a56')
  // Printed stripes and lane ticks.
  for(const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    c.fillStyle = cream
    for(const z of [1.75,2.6,3,3.85,4.7,5.55]) c.fillRect(2.44, z, .17, z===2.6 ? .13 : .06)
    for(let i=0;i<3;i++) {
      const z = .31+i*.42
      polygon(c, '#fff6bb88', [6.77,z,7.3,z+.27,7.3,z+.39,6.77,z+.12])
    }
    c.restore()
  }

  c.lineWidth = .066
  c.strokeStyle = '#fff6d9'
  c.strokeRect(-2.45, -.2, 4.9, 6)
  threePoint()
  c.stroke()
  function semi(z,r,top=false) {
    c.beginPath()
    c.arc(0,z,r,top?Math.PI:0,top?TAU:Math.PI)
    c.stroke()
  }
  semi(5.8,1.8)
  semi(13.5,1.8,true)
  c.setLineDash([.32, .246])
  semi(5.8,1.8,true)
  c.setLineDash([])
  c.beginPath()
  c.moveTo(1.25,1.1)
  c.arc(0,rim,1.25,0,Math.PI)
  c.lineTo(-1.25,1.1)
  c.stroke()
  // Court identity remains muted under the players.
  c.globalAlpha = .42
  tag(c,'貓哥籃球',0,10.31,4.65,1.39,'#6dd6cf',ink)
  polygon(c, '#66ccc2', [-3.5,11.23, 3,11.06, 1.4,11.35])
  c.restore()
  c.strokeStyle = cream
  c.lineWidth = .075
  c.strokeRect(-7.5,0,15,13.5)
  for(const side of [-1,1]) {
    tag(c,'T A I P E I',side*4.45,-.85,3.38,.64,cream,null,2)
    c.save()
    c.translate(side * 8.04,6.75)
    c.rotate(side * Math.PI/2)
    tag(c,'貓哥籃球',0,0,2.3,.43,cream)
    for(let j=0;j<7;j++) {
      for(const dir of [-1,1]) {
        const x = dir * (1.75+j*.24)
        polygon(c, j < 3 ? gold : '#617378',[x,-.19,x+.14,-.19,x+.04,.19,x-.1,.19])
      }
    }
    c.restore()
  }
  // Contact shading at the perimeter, slight bleached concrete and scuff marks.
  const edge = c.createLinearGradient(0,-2.5,0,.55)
  edge.addColorStop(0,'#0b1027ed')
  edge.addColorStop(.35,'#0b102749')
  edge.addColorStop(1,'#0b102700')
  c.fillStyle = edge
  c.fillRect(-10,-2.5,20,3.05)
  const sun = c.createLinearGradient(-5,0,4,14)
  sun.addColorStop(0,'#ffe38d2a')
  sun.addColorStop(.6,'#ffffff00')
  sun.addColorStop(1,'#07083132')
  c.fillStyle = sun
  c.fillRect(-10,-2.5,20,18)
  for(let i=0;i<620;i++) {
    const x=rand()*20-10, z=rand()*18-2.5
    polygon(c, rand()<.5 ? '#14203327' : '#fff5cf23', [x,z,x+rand()*.22,z-rand()*.08,x+.035,z+.013])
  }
  c.restore()
  const pixels=c.getImageData(0,0,w,h)
  for(let i=0; i<pixels.data.length; i+=4) {
    const noise = (rand()-.5)*20
    pixels.data[i]+=noise
    pixels.data[i+1]+=noise
    pixels.data[i+2]+=noise
  }
  c.putImageData(pixels,0,0)
}

function mural(c, w, h) {
  const rand=sequence()
  c.fillStyle=ink
  c.fillRect(0,0,w,h)
  for(let i=0;i<280;i++) {
    const x=rand()*w, y=rand()*h, size=rand()*.45*h
    const color=['#234059','#31618b','#1da3ad','#ffae17','#ff5134'][Math.floor(rand()*5)]
    if(i<160) polygon(c, color,[x,y,x+size*1.5,y-size,x+size*.6,y-size*.21,x-size*.9,y+size*.85])
    else circle(c,x,y,rand()*8,color)
  }
  c.lineWidth=2
  c.strokeStyle='#18223888'
  for(let y=0; y<h; y+=34) {
    c.strokeRect(0,y,w,34)
    for(let x=y%68; x<w; x+=95) c.strokeRect(x,y,95,34)
  }
  for(const [x, word, color] of [[.24,'貓哥',cream],[.76,'籃球',gold]]) {
    c.save()
    c.translate(w*x,h*.47)
    c.rotate(-.075)
    tag(c,word,-6,7,w*.108,h*.61,'#ec4c32',ink,3)
    tag(c,word,0,0,w*.108,h*.61,color,ink)
    polygon(c, ink, [-w*.076,h*.31,w*.069,h*.39,-w*.05,h*.5])
    polygon(c, cream, [-w*.076,h*.31,w*.062,h*.38,-w*.05,h*.42])
    c.restore()
  }
}

// Painterly, layered skyline behind the rooftop. Place it well below the court
// so the city still reads from the elevated gameplay camera.
function city(c,w,h) {
  const rand=sequence()
  const sky=c.createLinearGradient(0,0,0,h*.7)
  sky.addColorStop(0,'#817abb')
  sky.addColorStop(.25,'#ff9578')
  sky.addColorStop(.53,'#ffcc79')
  sky.addColorStop(.8,'#ffe7a4')
  sky.addColorStop(1,'#f17a74')
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  const sx=w*.386, sy=h*.395
  const glow=c.createRadialGradient(sx,sy,10,sx,sy,360)
  glow.addColorStop(0,'#fffccbee')
  glow.addColorStop(1,'#ff9f5100')
  c.fillStyle=glow
  c.fillRect(0,0,w,h)
  circle(c,sx,sy,53,'#fffbc1')
  for(let i=0;i<62;i++) {
    const x=rand()*w, y=rand()*h*.56, n=rand()*215
    polygon(c,'#fff6bc75',[x,y,x+n,y-rand()*7,x+n*1.21,y-15,x+n*1.5,y-14,x+n*1.47,y-9,x+n*1.9,y-3])
  }
  for(let i=0;i<2;i++) {
    c.fillStyle=i ? '#cf797f' : '#ed9182'
    c.beginPath()
    for(let x=0;x<w+40;x+=30) c.lineTo(x, .45*h+Math.cos(x/134+i)*41+rand()*30+i*34)
    c.lineTo(w,h); c.lineTo(0,h); c.fill()
  }
  for(const [layer, base, side, light] of [
    [0,'#be7181','#f29577','#ffc589'],
    [1,'#915d78','#da8172','#f4af74'],
    [2,'#664e73','#bd6c67','#ffb063'],
    [3,'#403e61','#a46070','#fda352']
  ]) {
    for(let x=-10; x<w;) {
      const width=16+rand()*23+layer*9
      const y=436+layer*97+rand()*103-(rand()<.17?85:0)
      c.fillStyle=base
      c.fillRect(x,y,width,h-y)
      c.fillRect(x+width*.21,y-9,width*.6,9)
      if(rand()<.3) c.fillRect(x+width*.6,y-29,2,25)
      c.fillStyle=side
      c.fillRect(x,y,width*.18,h-y)
      c.fillRect(x,y,width,2)
      for(let row=y+6;row<y+190;row+=10) {
        for(let col=x+width*.23;col<x+width-5;col+=8) {
          c.fillStyle=rand()<.18?light:'#342e572e'
          c.fillRect(col,row,5,4)
        }
      }
      x+=width+rand()*3-1
    }
    // Taipei's tiered bamboo landmark.
    if(layer===1) {
      c.save()
      c.translate(w*.63, h*.258)
      c.fillStyle=base
      c.fillRect(-18,72,36,335)
      c.fillRect(-9,39,18,42)
      c.fillRect(-2,0,4,52)
      c.fillStyle=light
      c.fillRect(-2,0,2,45)
      for(let i=0;i<8;i++) {
        const y=i*29+70
        polygon(c,base,[-26,y,26,y,19,y+30,-19,y+30])
        polygon(c,side,[-26,y,-13,y,-10,y+30,-19,y+30])
        c.fillStyle=light
        c.fillRect(-26,y,48,2)
        for(let j=0;j<5;j++) c.fillRect(-9+j*6,y+6,1,19)
      }
      c.restore()
    }
  }
}

// Batch solid props by shape. Hundreds of individual pickets, cables, leaves
// and net knots still share a few draw calls.
function scenery(scene) {
  const batches = new Map()
  const obj = new THREE.Object3D()
  const yAxis = new THREE.Vector3(0,1,0)
  const shapes = {
    cube: new THREE.BoxGeometry(),
    pole: new THREE.CylinderGeometry(1,1,1,8),
    leaf: new THREE.DodecahedronGeometry(1,0)
  }
  function stamp(type, color, shadow) {
    obj.updateMatrix()
    const key=type+(shadow?'Caster':'')
    if(!batches.has(key)) batches.set(key, {type, shadow, stamps:[]})
    batches.get(key).stamps.push([obj.matrix.clone(), new THREE.Color(color)])
  }
  return {
    box(x,y,z,w,h,d,color,shadow=true,tilt=0) {
      obj.position.set(x,y,z)
      obj.scale.set(w,h,d)
      obj.rotation.set(tilt,0,0)
      stamp('cube',color,shadow)
    },
    rod(from,to,r,color,shadow=true) {
      const start=new THREE.Vector3(...from)
      const delta=new THREE.Vector3(...to).sub(start)
      obj.position.copy(start).addScaledVector(delta,.5)
      obj.scale.set(r,delta.length(),r)
      obj.quaternion.setFromUnitVectors(yAxis,delta.normalize())
      stamp('pole',color,shadow)
    },
    leaf(x,y,z,r,color) {
      obj.position.set(x,y,z)
      obj.scale.set(r,r*.8,r)
      obj.rotation.set(x,y,z)
      stamp('leaf',color,false)
    },
    finish() {
      const material = new THREE.MeshLambertMaterial()
      for(const {type,shadow,stamps} of batches.values()) {
        const mesh=new THREE.InstancedMesh(shapes[type],material,stamps.length)
        stamps.forEach(([m,c],i) => {
          mesh.setMatrixAt(i,m)
          mesh.setColorAt(i,c)
        })
        mesh.castShadow=shadow
        mesh.receiveShadow=true
        scene.add(mesh)
      }
    }
  }
}

function panel(scene,w,h,x,y,z,paint,lit=false,props={}) {
  const Material = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new Material({map:paint,...props}))
  mesh.position.set(x,y,z)
  mesh.receiveShadow=lit
  scene.add(mesh)
  return mesh
}

function basket(scene, {box,rod}) {
  const steel='#52647c'
  box(0,.115,-.78,.94,.23,.95,ink)
  box(0,1.65,-.78,.32,3.26,.32,steel)
  box(0,.93,-.78,.49,1.54,.5,ink)
  box(0,1.53,-.78,.506,.13,.514,gold)
  box(0,1.36,-.78,.503,.046,.512,tangerine)
  box(0,3.29,.06,.245,.23,1.94,steel)
  for (const sign of [-1,1]) {
    rod([0,2.2,-.78],[sign*.1,3.27,.67],.067,ink)
    rod([0,3.28,-.5],[sign*.78,3.7,1.05],.043,steel)
  }
  box(0,3.49,1.08,2.01,1.26,.115,ink)
  const paint=canvasMap(512,320,(c,w,h) => {
    c.fillStyle='#b7dfe3'
    c.fillRect(0,0,w,h)
    polygon(c,'#e8f6eb',[0,0,240,0,0,204])
    polygon(c,'#e8f6eb',[66,h,426,0,490,0,130,h])
    c.strokeStyle=cream
    c.lineWidth=12
    c.strokeRect(7,7,w-14,h-14)
    c.strokeStyle=ink
    c.lineWidth=14
    c.strokeRect(171,143,170,130)
    c.fillStyle=tangerine
    c.fillRect(0,h-20,w,20)
    tag(c,'貓哥籃球',w/2,64,245,53,ink)
    for(const x of [29,w-29]) for(const y of [28,h-38]) circle(c,x,y,5,'#6189a0')
  })
  panel(scene,1.92,1.17,0,3.49,1.14,paint)
  box(0,3.01,1.225,.25,.17,.18,'#e93f1c')
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.27,.033,8,40),
    new THREE.MeshBasicMaterial({color:'#ff4412'}))
  ring.position.set(0,3.05,1.575)
  ring.rotation.x=Math.PI/2
  ring.castShadow=true
  scene.add(ring)
  // Anchor the net's motion at the rim, independently of the static batches.
  const net = new THREE.Group()
  net.position.set(0,3.037,1.575)
  scene.add(net)
  const cords=scenery(net)
  const point=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r]
  const nodes=[.256,.231,.196,.167,.147,.156]
  const n=12
  for(let level=0;level<nodes.length-1;level++) {
    for(let i=0;i<n;i++) {
      const a = (i+(level%2)*.5)*TAU/n
      const y=-level*.102
      for(const dir of [-1,1])
        cords.rod(point(a,nodes[level],y),point(a+dir*Math.PI/n,nodes[level+1],y-.102),.009,'#ffffff',false)
    }
  }
  cords.finish()
  // Exponentially damped strings pull down with the ball and snap back up.
  let previousMade=false, start=-Infinity
  return function swish(time, ball) {
    const made=ball?.kind==='made'
    if (made && !previousMade) start=time
    previousMade=made
    const t=time-start
    const pull=t>=0 && t<1.35 ? Math.exp(-4*t)*Math.sin(14*t) : 0
    const flex=ball?.dunk ? .095*pull : 0
    ring.rotation.x=Math.PI/2+flex
    ring.position.y=3.05-.27*flex
    net.position.y=ring.position.y-.013
    net.scale.y=1+.46*pull
    net.rotation.x=flex+.095*pull
    net.rotation.z=-.12*pull
  }
}

function enclosure(scene, {box,rod,leaf}) {
  const rand=sequence()
  box(0,.576,-2.42,20,1.16,.2,ink)
  box(0,1.184,-2.42,20,.066,.26,'#697086')
  panel(scene,20,1.1,0,.58,-2.305,canvasMap(2048,128,mural))
  const diamonds=canvasMap(128,128,(c,w,h)=>{
    c.strokeStyle='#172641'
    c.lineWidth=6
    for (const x of [-w,0,w]) {
      c.beginPath()
      c.moveTo(x,0)
      c.lineTo(x+w,h)
      c.moveTo(x,h)
      c.lineTo(x+w,0)
      c.stroke()
    }
  })
  diamonds.wrapS=diamonds.wrapT=THREE.RepeatWrapping
  diamonds.repeat.set(54,9)
  const fence={transparent:true,opacity:.51,depthWrite:false,side:THREE.DoubleSide}
  panel(scene,20,3.45,0,2.93,-2.43,diamonds,false,fence)
  for(let x=-10;x<=10;x+=2.5) {
    rod([x,1.17,-2.4],[x,4.72,-2.4],.047,ink)
    rod([x,4.66,-2.4],[x,4.75,-2.4],.057,gold)
  }
  for(const y of [1.27,2.83,4.63]) box(0,y,-2.4,20,.05,.055,ink)
  for(const sign of [-1,1]) {
    const x=sign*9.9
    box(x,.4,6.55,.2,.8,18,ink)
    box(x,.84,6.55,.25,.07,18,'#6f7791')
    for(let z=-2.4; z<15.5; z+=2.5) {
      rod([x,.8,z],[x,4.68,z],.04,ink)
    }
    for(const y of [1.25,2.83,4.63]) box(x,y,6.5,.05,.055,18,ink)
    panel(scene,18,3.78,x,2.74,6.5,diamonds,false,fence).rotation.y=-sign*Math.PI/2

    // Edge trees catch the last sunlight.
    for(const z of [-4.4,-1,4,7,11,14]) {
      const tx=sign*(z===-4.4?8.6:11.9)
      const top=3.6+rand()*1.25
      rod([tx,-3,z],[tx,top,z],.21,'#4e3445',false)
      for(let k=0;k<6;k++) {
        const a=k*TAU/6
        const bx=tx+Math.cos(a)*1.4,bz=z+Math.sin(a)*1.4
        rod([tx,top-2,z],[bx,top,bz],.085,'#553c43',false)
        leaf(bx,top,bz,1.44,'#1c575c')
        leaf(bx+.32,top+.6,bz,1.16,k%2?'#469576':'#317966')
        leaf(bx-.15,top+1.1,bz,.87,'#9ab954')
      }
      leaf(tx,top+1.4,z,1.53,'#759e49')
    }
    const lx=sign*7.5
    box(lx,3.16,-2.81,.14,6.32,.14,ink)
    box(lx,6.3,-2.76,1.46,.73,.25,ink)
    for(let i=-1;i<=1;i++) for(let j=0;j<2;j++) {
      box(lx+i*.455,6.14+j*.32,-2.61,.39,.255,.075,'#ffeb9a')
    }
    // Benches with slatted wood and metal frames.
    for(const center of [2.45,8.4]) {
      const bx=sign*9.11
      for(let i=-1; i<=1; i++) {
        box(bx+i*.177,.49,center,.16,.085,3.3,'#dc7541')
        box(bx+sign*.28,.81+i*.164,center,.071,.146,3.3,'#e08e4e')
      }
      for(const z of [center-1.23,center+1.23]) {
        box(bx,.24,z,.46,.47,.09,ink)
        box(bx+sign*.336,.65,z,.08,.75,.08,ink)
      }
    }
    // Soft goods, a pair of bottles and portable speakers along the baseline.
    const bx=sign*8.8
    box(bx,.245,5.56,.65,.49,.92,sign<0?'#cf3747':'#2286ab')
    box(bx,.53,5.56,.69,.11,.98,cream)
    for(let n=0;n<2;n++) {
      const px=bx+.1,z=5.36+n*.24
      rod([px,.58,z],[px,.87,z],.072,'#dcf3fd')
      rod([px,.87,z],[px,.91,z],.054,'#fd4034')
    }
    box(sign*7.88,.47,-1.64,.63,.94,.51,ink)
    for(const [y,r] of [[.32,.245],[.728,.131]]) {
      rod([sign*7.88,y,-1.4],[sign*7.88,y,-1.36],r,'#657184')
      rod([sign*7.88,y,-1.38],[sign*7.88,y,-1.34],r*.77,'#152131')
      rod([sign*7.88,y,-1.36],[sign*7.88,y,-1.33],r*.35,gold)
    }
  }
}

function railway(scene,{box}) {
  box(0,-2.02,-10,84,.72,2.4,'#635174',false)
  box(0,-1.62,-10,84,.12,2.5,'#e6976f',false)
  for(let x=-30;x<=30;x+=6) box(x,-6,-10,.83,8,1.6,'#624a68',false)
  const train=canvasMap(1024,96,(c,w,h)=>{
    for(let j=0;j<4;j++) {
      const x=j*256
      c.fillStyle='#4a3b59'
      c.fillRect(x,9,256,82)
      c.fillStyle='#f1c69d'
      c.fillRect(x+4,3,248,77)
      c.fillStyle='#507194'
      c.fillRect(x+4,52,248,14)
      c.fillStyle='#c94844'
      c.fillRect(x+4,67,248,6)
      for(let k=0;k<8;k++) {
        c.fillStyle='#524863'
        c.fillRect(x+14+k*29,15,23,28)
        c.fillStyle='#ed9f77'
        c.fillRect(x+15+k*29,16,21,10)
      }
      for(const d of [1,6]) {
        c.strokeStyle='#6d5268'
        c.lineWidth=2
        c.strokeRect(x+11+d*29,10,29,69)
      }
    }
  })
  return panel(scene,21,1.83,-32,-.64,-10,train,false,{alphaTest:.5})
}

export function createCourt(scene) {
  const sun = new THREE.DirectionalLight(0xffe6bb,2)
  sun.position.set(-10,12,-1)
  sun.target.position.set(0,0,6)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:36})
  sun.shadow.normalBias=.022
  sun.shadow.bias=-.00025
  const fill=new THREE.DirectionalLight(0xb5dcff,.6)
  fill.position.set(5,4,3)
  scene.add(sun,sun.target,fill,new THREE.HemisphereLight(0xfff5ea,0xffd3ba,1.8))
  // Extend the edges past the nominal camera frustum for ultra-wide monitors
  // and taller mobile FOVs without stretching the central skyline.
  scene.background=new THREE.Color('#817abb')
  const horizon=canvasMap(2048,1024,city)
  horizon.wrapS=THREE.MirroredRepeatWrapping
  horizon.repeat.set(3,3)
  horizon.offset.set(-1,-1)
  panel(scene,252,105,0,-5.5,-24,horizon)
  const solid=scenery(scene)
  solid.box(0,-.65,6.5,20,1.29,18,ink,false)
  panel(scene,20,18,0,0,6.5,canvasMap(2048,2048,pavement),true).rotation.x=-Math.PI/2
  const swish=basket(scene,solid)
  enclosure(scene,solid)
  const train=railway(scene,solid)
  solid.finish()
  return (timeSeconds, ball) => {
    swish(timeSeconds,ball)
    train.position.x = (timeSeconds*5.5+8)%126-40
  }
}
