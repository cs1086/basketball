import * as T from 'three'
import {createCourt} from './game/court.js'
import {createPlayers} from './game/players.js'

export function arena(container, team, index) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(42,1,.1,120)
  const renderer = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  container.prepend(renderer.domElement)
  const court = createCourt(scene)
  const players = createPlayers(scene,team.map(p=>p.character))
  const labels = container.querySelectorAll('.tag')
  function disk(parent,geometry,color,y,opacity=1) {
    const obj=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false}))
    obj.rotation.x=-Math.PI/2
    obj.position.y=y
    parent.add(obj)
    return obj
  }
  const marks=team.map((_,i)=>{
    const group=new T.Group()
    const local=i===index
    const r=local?.66:.51
    disk(group,new T.CircleGeometry(r,48),0x081027,.015,.33)
    if(local)disk(group,new T.RingGeometry(r-.12,r+.035,48),0x111119,.02)
    disk(group,new T.RingGeometry(r-(local?.09:.045),r,48),i%2 ? 0x27ddff : 0xffdc0c,.025)
    const owner=disk(group,new T.RingGeometry(r+.05,r+.078,48),0xffffff,.027)
    scene.add(group)
    return {group,owner}
  })
  let w=0,h=0,zoom=0,pan=0,aim=0,extra=0
  const point=new T.Vector3()
  function resize(){
    w=container.clientWidth
    h=container.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(2400000/(w*h)),2))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  resize()
  function draw(s,dt) {
    if (container.clientWidth!==w || container.clientHeight!==h) resize()
    const me=s.players[index]
    const back=Math.max(...s.players.map(p=>p.z))
    const narrow=Math.max(0,1.46-camera.aspect)
    const far=Math.max(0,back-9.2)
    const smoothing=1-Math.exp(-dt*5.3)
    const portrait=camera.aspect<1
    const ballX=s.ball.x
    // Pull back for the near sideline, compress vertical dead space on tall phones.
    zoom+=(far*(portrait?.65:.94)-zoom)*smoothing
    aim+=((Math.min(1,Math.max(-1,(s.ball.z-6)*.2)))-aim)*smoothing
    pan+=((me.x*.15+ballX*.085)*Math.min(1,camera.aspect*.72)-pan)*smoothing
    // Adapt the camera distance to the widest occupied passing lane.
    const setback=portrait ? Math.max(3,7.5/camera.aspect-3) : narrow*5
    let needed=0
    for(const p of s.players){
      const halfWidth=Math.abs(p.x-pan*.6)+.76
      const depth= .88*(19.1+zoom-p.z)+.46*(7.25+zoom*.22)
      needed=Math.max(needed,(halfWidth/(camera.aspect*.38)-depth)/1.1-setback)
    }
    extra+=(needed-extra)*(1-Math.exp(-dt*(needed>extra?10:2)))
    const offset=setback+extra
    camera.position.set(pan,9.25+zoom*.22+offset*.48,19.1+zoom+offset)
    camera.lookAt(pan*.35, .99 + aim*.12,5.7+aim*.52+zoom*.35)
    if(portrait){
      camera.setViewOffset(w,h,0,h*.075,w,h)
    }else if(camera.view?.enabled)camera.clearViewOffset()
    court(s.t,s.ball)
    players(s,dt)
    for (let i=0;i<marks.length;i++) {
      const p=s.players[i]
      const {group,owner}=marks[i]
      group.position.set(p.x,0,p.z)
      owner.visible=s.ball.owner===i
      if(owner.visible)owner.scale.setScalar(1+.04*Math.sin(s.t*7))
    }
    renderer.render(scene,camera)
    const heads=s.players.map(p=>{
      point.set(p.x,p.y+(p.character===2?2.32:2.12),p.z).project(camera)
      const x=(1+point.x)*w/2,y=(1-point.y)*h/2
      point.set(p.x,p.y,p.z).project(camera)
      return {x,y,feet:(1-point.y)*h/2}
    })
    labels.forEach((el,i)=>{
      const p=s.players[i],head=heads[i]
      const y=Math.max(28,head.y)
      const radius=(head.feet-head.y)*.27+18
      const obstacle=heads.find((q,j)=>i!==j && Math.abs(head.x-q.x)<radius && y>q.y-6 && y<q.feet+19)
      const direction=obstacle && Math.abs(obstacle.x-head.x)>5 ? Math.sign(head.x-obstacle.x) : (i%2?-1:1)
      const shift=obstacle ? direction*radius : 0
      const x=Math.max(26,Math.min(w-26,head.x+shift))
      el.classList.toggle('offset',!!obstacle)
      el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)'
      el.classList.toggle('calling',p.callTime>0)
      el.classList.toggle('possession',s.ball.owner===i)
    })
  }
  function dispose() {
    const resources=new Set()
    scene.traverse(node=>{
      if(node.geometry)resources.add(node.geometry)
      if(node.material) {
        for(const material of [].concat(node.material)){
          resources.add(material)
          for(const prop of Object.values(material))if(prop?.isTexture)resources.add(prop)
        }
      }
      if(node.shadow)resources.add(node.shadow)
      if(node.isInstancedMesh)resources.add(node)
    })
    for(const item of resources)item.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
  return {draw,dispose}
}
