import * as T from 'three'

const ink = 0x121329, black = 0x0a0a1c, white = 0xfffbeb
const teams = [0xffca15, 0x18d9ff], shade = [0xe5770e, 0x057cb8]
const styles = [
  { skin: 0xffb477, hair: ink, height: 1, width: 1, number: '07' },
  { skin: 0xc66a3d, hair: 0xf92876, height: 1.015, width: .91, number: '23' },
  { skin: 0x9c4e30, hair: black, height: 1.1, width: 1.13, number: '34' },
]
const v = (x, y, z) => new T.Vector3(x, y, z)
const up = v(0, 1, 0)
const { sin, cos, PI, max, min } = Math
const clamp = x => Math.min(1, Math.max(0, x))
const ease = x => (x = clamp(x), x * x * (3 - 2 * x))

// Bake all details, including the ink silhouette, into one indexed mesh
// per moving bone. Six players share a single toon ramp and material.
function part(parent, material) {
  const positions = [], normals = [], colors = [], indices = []
  function add(g, color, at, size, rotation, line = 0) {
    const q = rotation?.isQuaternion ? rotation
      : new T.Quaternion().setFromEuler(new T.Euler(...(rotation || [])))
    g.applyMatrix4(new T.Matrix4().compose(v(...at), q, v(...size)))
    const c = new T.Color(color), base = positions.length / 3
    const p = g.attributes.position.array, n = g.attributes.normal.array
    const count = p.length / 3
    for (let i = 0; i < p.length; i += 3) {
      positions.push(p[i], p[i+1], p[i+2])
      normals.push(n[i], n[i+1], n[i+2])
      colors.push(c.r, c.g, c.b)
    }
    for (const index of g.index.array) indices.push(index + base)
    if (line) {
      for (let i = 0; i < p.length; i += 3) {
        positions.push(p[i]+n[i]*line, p[i+1]+n[i+1]*line, p[i+2]+n[i+2]*line)
        normals.push(-n[i], -n[i+1], -n[i+2])
        colors.push(.002, .002, .009)
      }
      const idx = g.index.array
      for (let i = idx.length-1; i >= 0; i--) indices.push(idx[i]+base+count)
    }
  }
  function oval(color, at, size, rotation, line = 0, sides = 10) {
    add(new T.SphereGeometry(1, sides, Math.ceil(sides*.65)), color, at, size, rotation, line)
  }
  function tube(color, a, b, start, end = start, depth = 1, line = 0, sides = 12) {
    const delta = v(...b).sub(v(...a)), middle = v(...a).addScaledVector(delta,.5)
    const length = delta.length()
    const q = new T.Quaternion().setFromUnitVectors(up, delta.normalize())
    add(new T.CylinderGeometry(end,start,1,sides), color, middle.toArray(), [1,length,depth], q, line)
  }
  const band = (c, y1, y2, r1, r2, d = 1, line = 0, sides = 14) =>
    tube(c, [0,y1,0], [0,y2,0], r1, r2, d, line, sides)
  const box = (c, at, size, rotation) => add(new T.BoxGeometry(), c, at, size, rotation)
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  return { add, oval, box, tube, band, finish }
}

function jersey(root, mat, id, team) {
  const p = part(root, mat)
  const { skin, width: w, number } = styles[id]
  const main = teams[team]
  p.band(ink,-.06,.09,.213,.219,.74,.01)
  p.band(main,.015,.46,.241,.256,.708,.008,24)
  p.band(main,.46,.555,.256,.249,.707,.007,24)
  p.oval(ink,[0,.54,0],[.266,.082,.172])
  p.band(skin,.565,.748,.117,.098)
  p.band(ink,.58,.613,.144,.133,.91)
  p.band(white,.575,.591,.151,.143,.91)
  p.band(ink,.02,.058,.247,.248,.717)
  p.band(white,.07,.088,.247,.247,.717)
  for (const s of [-1,1]) {
    p.oval(shade[team],[s*.215,.27,0],[.047,.272,.096])
    p.box(ink,[s*.247,.26,0],[.027,.402,.065],[0,0,-s*.03])
    p.oval(main,[s*.176,.541,0],[.085,.063,.133])
    p.tube(ink,[0,.479,s*.187],[.138,.528,s*.15],.011)
    p.tube(ink,[0,.479,s*.187],[-.138,.528,s*.15],.011)
    numeral(p,number,s)
  }
  const mesh = p.finish()
  mesh.scale.x = w
  return mesh
}

// Bold jersey digits formed by small curved strips following the torso.
function numeral(p, number, face) {
  const strokes = {
    0:[[0,0],[0,2],[1,2],[1,0],[0,0]], 7:[[0,2],[1,2],[.23,0]],
    2:[[0,2],[1,2],[1,1],[0,1],[0,0],[1,0]],
    3:[[0,2],[1,2],[1,1],[.17,1],[1,1],[1,0],[0,0]],
    4:[[0,2],[0,1],[1,1],[1,2],[1,0]],
  }
  for(let i = 0; i < 2; i++) {
    const pts = strokes[number[i]].map(([u,w]) => {
      const x = (.089*u + i*.136 - .1125 + (w-1)*.008)*face
      return [x, .169 + w*.114, face*(.183 - x*x*1.36)]
    })
    for(let j = 1; j < pts.length; j++) p.tube(ink,pts[j-1],pts[j],.022)
    for(const at of pts) p.oval(ink,at,[.022,.022,.022],null,0,6)
  }
}

function face(body, mat, id, team) {
  const p = part(body,mat)
  const { skin, hair, width } = styles[id]
  const main = teams[team], nova = id === 1
  const band = id === 0 ? teams[0] : main
  p.oval(skin,[0,0,0],[.234,.247,.217],null,.011,18)
  p.oval(hair,[0,.045,-.071],[.25,.239,.216],null,.008,14)
  p.oval(skin,[0,-.067,.207],[.032,.029,.028])
  p.oval(black,[0,-.116,.191],[.047,.008,.009],[0,0,.08])
  for (const s of [-1,1]) {
    p.oval(skin,[s*.222,-.026,.004],[.046,.061,.039],null,.006)
    if(nova) p.add(new T.TorusGeometry(.03,.009,4,12),0xffdc42,[s*.249,-.084,.029],[1,1,1])
    else p.oval(white,[s*.243,-.063,.029],[.017,.017,.016])
    p.oval(white,[s*.091,-.024,.198],[.056,.035,.015],[0,s*.4,s*.16])
    p.oval(black,[s*.081,-.021,.211],[.023,.035,.013],[0,s*.4,0])
    p.oval(white,[s*.089,-.01,.225],[.007,.007,.005])
    p.oval(black,[s*.095,.019,.203],[.071,.016,.013],[0,s*.4,s*.30])
    if (nova) p.tube(ink,[s*.135,-.015,.181],[s*.162,.012,.177],.012,.002)
  }
  if (id === 0) {
    p.oval(ink,[0,.157,-.019],[.265,.166,.241],null,.01)
    for(let i=0;i<14;i++) {
      const a = 2*PI*i/14
      p.tube(i%3===1?0x272541:ink,[.15*sin(a),.16,.143*cos(a)],
        [.286*sin(a)+.064,.27+.066*sin(i*2.4),.226*cos(a)-.089],.084,.004,1,.004,7)
    }
    p.tube(0x26243e,[-.056,.23,0],[.089,.399,-.126],.105,.005)
    p.band(ink,.052,.15,.249,.253,.968)
    p.band(band,.058,.139,.255,.26,.964)
    p.tube(0x135ddb,[.103,.267,-.099],[.183,.344,-.219],.027,.002)
    p.tube(0x135ddb,[.018,.315,-.048],[.122,.36,-.127],.013,.003)
    for(const s of [-1,1]) {
      p.tube(ink,[s*.115,.216,.155],[s*.057,.04,.259],.049,.004)
      p.tube(band,[0,.096,-.223],[s*.132,s*.08+.04,-.383],.045,.031)
      p.tube(band,[s*.132,s*.08+.04,-.383],[s*.242,s*.062+.087,-.538],.031,.009)
    }
  } else if (nova) {
    p.oval(hair,[0,.122,-.014],[.258,.197,.246],null,.009,16)
    p.band(ink,.059,.126,.255,.258,.96)
    p.box(main,[0,.095,.247],[.07,.035,.012],[0,0,-.16])
    for(const s of [-1,1]) {
      p.tube(hair,[s*.153,.186,.109],[s*.206,-.121,.156],.069,.011,1,.004)
      for(let i=0;i<3;i++) p.oval(i===1?0xff75a5:0xc91565,
        [s*(.056+i*.066),.21-i*.028,-.069],[.044,.12,.185],[.2,0,-s*.31])
    }
    p.oval(ink,[0,.257,-.195],[.115,.113,.111])
    p.oval(main,[0,.273,-.217],[.114,.114,.11])
  } else {
    p.band(hair,.073,.205,.247,.25,.95,.008,18)
    p.oval(hair,[0,.192,0],[.267,.13,.25],null,.01,14)
    for(let i=0;i<15;i++) {
      const a = 2*PI*i/15
      p.oval(i%3===0?0x281d32:ink,[.208*sin(a),.221,.187*cos(a)],[.078,.081,.075],null,0,7)
    }
    p.oval(hair,[0,-.158,.018],[.208,.12,.17],null,.008)
    for(const s of [-1,1]) {
      p.tube(hair,[s*.211,.062,.053],[s*.143,-.162,.103],.028,.057)
      p.tube(hair,[0,-.092,.211],[s*.091,-.124,.168],.012,.02)
      p.tube(0xcf794b,[s*.244,.077,.051],[s*.237,.139,-.076],.011)
      p.tube(0xcf794b,[s*.244,.043,.039],[s*.237,.105,-.088],.008)
    }
  }
  const head = p.finish()
  head.position.y = .864
  head.scale.x = 1/width
  if(nova) {
    const braid = part(head,mat)
    for(let i=0;i<8;i++) {
      const r = .096 - i*.005
      braid.oval(i%2 ? hair : 0xc31960,[i%2 ? .021 : -.021,-i*.074,-.098-i*.025],[r,r*1.12,r],null,.007,8)
    }
    braid.tube(main,[0,-.55,-.283],[0,-.598,-.303],.062)
    braid.tube(hair,[0,-.598,-.303],[0,-.759,-.366],.075,.006)
    head.braid = braid.finish()
    head.braid.position.set(0,.274,-.25)
  }
  return head
}

function limbs(root, mat, id, team, side) {
  const { skin } = styles[id], main = teams[team], accent = shade[team]
  const sleeve = side === -1 && id === 1
  const upper = part(root,mat), fore = part(root,mat), palm = part(root,mat)
  // Limb meshes extend down -Y, stretching from the proximal to distal joint.
  const biceps = id === 2 ? .104 : .085, arm = sleeve ? ink : skin
  upper.oval(id === 0 ? ink : arm,[0,0,0],[biceps,.098,biceps],null,.008)
  upper.band(arm,-.333,0,.071,biceps,1,.007)
  if(id === 0) upper.band(ink,-.156,-.02,.097,.091,1,.007)
  if(id === 2 && side===-1) upper.band(ink,-.213,-.093,.099,.109)
  fore.oval(arm,[0,0,0],[.076,.075,.076],null,.005)
  fore.band(arm,-.308,0,.056,.075,1,.006)
  fore.band(side===1 ? main : ink,-.292,-.219,.066,.069,1,.004)
  fore.band(white,-.278,-.261,.067,.067)
  palm.oval(skin,[0,-.028,0],[.068,.1,.062],null,.007)
  palm.oval(skin,[side*-.039,-.029,.036],[.038,.058,.034])
  const thigh = part(root,mat), leg = part(root,mat), foot = part(root,mat)
  const tights = id === 2 || side === -1
  thigh.band(tights ? ink : skin,-.423,-.135,.098,.123,.98,.007)
  thigh.oval(ink,[0,0,0],[.129,.117,.136])
  thigh.band(ink,-.304,0,.153,.127,1.03,.008)
  thigh.band(main,-.309,-.269,.154,.151,1.04)
  thigh.band(white,-.25,-.238,.152,.152,1.04)
  thigh.box(main,[side*.143,-.173,0],[.016,.224,.065],[0,0,side*.091])
  const knee = tights ? ink : skin
  leg.oval(knee,[0,0,0],[.097,.103,.097],null,.005)
  leg.band(knee,-.24,0,.086,.094,.98,.007)
  leg.band(white,-.416,-.198,.072,.092,1,.005)
  leg.band(ink,-.241,-.223,.093,.094)
  leg.band(main,-.269,-.253,.091,.092)
  foot.oval(ink,[0,-.078,.065],[.127,.056,.225],null,.007,14)
  foot.oval(white,[0,-.062,.066],[.128,.056,.227],null,0,14)
  foot.oval(main,[0,-.023,.078],[.124,.078,.207],null,.006)
  foot.oval(accent,[0,-.007,-.046],[.122,.12,.122])
  foot.band(ink,.068,.118,.102,.094,1.05,.005)
  foot.oval(ink,[0,.023,.108],[.081,.053,.098],[.65,0,0])
  for(let i=0;i<3;i++) foot.box(white,[0,.075-i*.018,.11+i*.028],[.121,.015,.017],[.52,0,0])
  foot.box(white,[side*.114,.006,.055],[.018,.043,.132],[.58,0,0])
  return { side, arm:upper.finish(), fore:fore.finish(), hand:palm.finish(), grip:v(),
           thigh:thigh.finish(), calf:leg.finish(), shoe:foot.finish() }
}

function basketball(scene, mat) {
  const p = part(scene,mat)
  p.oval(0xff6514,[0,0,0],[.168,.168,.168],null,.01,24)
  for(const [x,y,z] of [[0,0,0],[PI/2,0,0],[0,PI/2,0]])
    p.add(new T.TorusGeometry(.168,.006,5,32),black,[0,0,0],[1,1,1],[x,y,z])
  for(const s of [-1,1]) {
    const points = []
    for(let i=0;i<32;i++) {
      const a = i*PI/16, z = s*(.093+.045*cos(a*2)), r = Math.sqrt(.168**2-z*z)
      points.push(v(r*sin(a),r*cos(a),z))
    }
    p.add(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),32,.006,5,true),black,[0,0,0],[1,1,1])
  }
  const ball = p.finish()
  const shadow = new T.Mesh(new T.CircleGeometry(.17,16),
    new T.MeshBasicMaterial({color:ink,transparent:true,opacity:.5,depthWrite:false}))
  shadow.rotation.x = -PI/2
  scene.add(shadow)
  return { ball, shadow }
}

// A pole vector selects the knee / elbow bending plane. Use equal segment
// lengths so neither joint can flip as the endpoint comes close to the body.
const down = v(0,-1,0), axis = v(), joint = v(), segment = v()
function solve(first, second, start, end, pole, length) {
  axis.subVectors(end,start)
  const reach = axis.length()
  axis.normalize()
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  joint.lerpVectors(start,end,.5).addScaledVector(pole,Math.sqrt(max(0,length*length-.25*reach*reach)))
  function point(bone, a, b, rest) {
    segment.subVectors(b,a)
    bone.position.copy(a)
    bone.scale.y = segment.length()/rest
    bone.quaternion.setFromUnitVectors(down,segment.normalize())
  }
  point(first,start,joint,length)
  point(second,joint,end,length)
}

function makePlayer(scene, mat, id, index) {
  const team = index%2, style = styles[id]
  const root = new T.Group()
  root.scale.setScalar(style.height)
  scene.add(root)
  const body = jersey(root,mat,id,team)
  const head = face(body,mat,id,team)
  const sides = [-1,1].map(s=>limbs(root,mat,id,team,s))
  const ballLocal = v(), ankle = v(), hip = v(), wrist = v(), shoulder = v(), pole = v()
  let stride = index*PI*.53, run = 0, bounce = 0, hand = -1, previousAction
  let lastTime, hipHeight, tilt, yaw, catchAge = 0
  return function updatePlayer(state, dt, ball) {
    const p = state.players[index]
    const { x,z,y,action,actionTime:remain } = p
    const t = state.t
    const reset = lastTime == null || t < lastTime || t-lastTime>.35
    if (reset) {
      yaw = p.yaw
      hand = -1
      run = 0
      previousAction = null
    }
    lastTime = t
    const hasBall = state.ball.owner === index
    const passing = state.ball.kind === 'pass' && state.event?.type === 'pass' && state.event.player === index
    const next = passing ? state.players[state.ball.target] : null
    const heading = next ? Math.atan2(next.x-x,next.z-z) : p.yaw
    const turn = heading - yaw
    const turnSpeed = action === 'run' || action === 'idle' ? 19 : 39
    yaw += Math.atan2(sin(turn),cos(turn)) * (1-Math.exp(-turnSpeed*dt))
    const caught = hasBall && !reset && catchAge === 0
    catchAge = hasBall ? (reset ? 1 : catchAge + dt) : 0
    if (caught) bounce = .5
    const defense = team !== state.offense
    const speed = Math.hypot(p.vx,p.vz)
    const forward = speed > .01 ? (p.vx*sin(yaw) + p.vz*cos(yaw))/speed : 1
    const lateral = speed > .01 ? (p.vx*cos(yaw) - p.vz*sin(yaw))/speed : 0
    const charge = action === 'charge'
    const shoot = action === 'shoot'
    const dunk = action === 'dunk'
    const jumping = shoot || dunk || action === 'block' || action === 'rebound'
    const dash = action === 'dash'
    const steal = action === 'steal' ? sin(PI*clamp(remain/.42)**2) : 0
    const stagger = action === 'stun' ? sin(PI*clamp(remain/.38)) : 0
    const land = jumping ? ease(remain/.18) : 0
    const crossover = dash ? ease(1-remain/.27) : 0
    const reach = dunk ? ease((.67-remain)/.29) : 0
    const gather = charge ? ease(p.charge/.4) : (shoot || dunk ? 1 : 0)
    if (dash && previousAction !== action && hasBall) hand *= -1
    previousAction = action
    const holding = hasBall && !charge && !jumping
    const runGoal = jumping || charge ? 0 : clamp(speed/4.2)
    run += (runGoal-run)*(1-Math.exp(-dt*16))
    stride += (7 + 1.42*min(6,speed))*dt
    bounce += dt*(1.98 + run*.63)
    const dribble = dash ? Math.abs(cos(PI*crossover)) : 1 - (2*(bounce%1)-1)**2
    const step = sin(stride)*run
    const leanGoal = .11 + .205*run + .22*steal + (dash ? .21 : 0)
       + (defense ? .081 : 0) - .18*gather - .4*stagger - .115*land
    const heightGoal = .829 - (defense ? .084 : 0) - .07*run + .043*run*cos(2*stride)
      + .016*sin(4.1*t+index) - .12*steal - (charge ? .158 : 0) - (dash ? .094 : 0) + .123*land
    const smoothing = reset ? 1 : 1-Math.exp(-dt*26)
    tilt = reset ? leanGoal : tilt + (leanGoal-tilt)*smoothing
    hipHeight = reset ? heightGoal : hipHeight+(heightGoal-hipHeight)*smoothing
    const lean = tilt, height = hipHeight
    root.position.set(x,y,z)
    root.rotation.y = yaw
    body.position.set(-lateral*run*.058,height,0)
    body.rotation.set(lean,-step*.225*forward + (holding ? .129*hand : 0),.048*step-lateral*run*.118)
    head.rotation.set(-lean*.86-.21*gather-.09*land,-body.rotation.y*.7,-body.rotation.z*.48)
    if(head.braid) head.braid.rotation.set(run*.58+.12*sin(stride*2)+land*.24,0,step*.31)

    // Raise the ball from the hip to the shooting pocket, then to the
    // release coordinates shared with the simulation.
    if (shoot || dunk || charge) {
      const lift = shoot ? ease((.56-remain)/.16) : reach
      ballLocal.set(hand*.25*(1-gather),1.02+.68*gather,.45)
      const release = dunk ? (3.25-.92) / style.height : 2.06/style.height
      ballLocal.y += lift*(release-ballLocal.y)
      ballLocal.z += lift*((dunk ? .55 : .49)/style.height-.45)
    } else if(hasBall && jumping) {
      ballLocal.set(0,1.23+.86*land,.383)
    } else {
      const side = dash ? hand*(2*crossover-1) : hand
      ballLocal.set(side*.506,.177/style.height+dribble*(.768-.104*run),.32+run*.175)
      if(hasBall && catchAge<.18) ballLocal.lerp(pole.set(0,1.3,.41),1-ease(catchAge/.18))
    }
    if(hasBall) {
      const localX = ballLocal.x*style.height, localZ = ballLocal.z*style.height
      ball.position.set(x+localX*cos(yaw)+localZ*sin(yaw),
        y+ballLocal.y*style.height, z+localZ*cos(yaw)-localX*sin(yaw))
    }
    for(const limb of sides) {
      const { side:s, arm, fore, hand:palm, thigh, calf, shoe } = limb
      const swing = step*s
      const lifted = max(0,s*cos(stride))*run
      const spread = (defense ? .363 : .255)-.108*run
      hip.set(s*.119*style.width,height,0)
      ankle.set(s*spread + swing*.26*lateral,.134 + lifted*.245,
        .095*s*(1-run) + .393*swing*forward-.133*lifted)
      if (jumping) {
        ankle.x = s*(.238-land*.072)
        ankle.y = .134+land*(dunk && s===1 ? .328 : .088)
        ankle.z = land*((dunk ? .296 : .08)*s-.178)
      }
      if(steal) ankle.z += s*steal*.29
      solve(thigh,calf,hip,ankle,pole.set(.31*s,0,1),.42)
      shoe.position.copy(ankle)
      shoe.rotation.set(lifted*.72+land*.44,s*.164+lateral*.49*run,0)

      // Guard stance, running arm swing and a raised hand for a pass call.
      shoulder.set(s*.248*style.width,.538,0).applyQuaternion(body.quaternion).add(body.position)
      wrist.set(s*(defense ? .746 : .401),height+(defense ? .389 : .058),.242)
      wrist.lerp(pole.set(s*.346,height+.207-.235*swing*forward,.194-.348*swing*forward),run)
      let bend = 0
      if (shoot || charge || dunk) {
        if (dunk && s===1) {
          wrist.set(.731,height+.34,-.121)
        } else {
          wrist.copy(ballLocal)
          wrist.x += s*(dunk ? .064 : .152)
          wrist.y -= s===-1 ? .121 : .047
          wrist.z -= .053
          if(shoot && !hasBall) {
            bend = ease((.4-remain)/.11)
            wrist.z += .094*bend
            wrist.y += .09*bend
            if(s===1) wrist.x += .245*bend
          }
          if (jumping) wrist.lerp(pole.set(s*.464,1.058,.31),1-land)
        }
      } else if(holding) {
        if(s*ballLocal.x>=0) {
          wrist.copy(ballLocal)
          wrist.y = .686+dribble*(.458-.103*run)
          wrist.z -= .037
        } else wrist.set(s*.558,height+.36,.445)
        if(catchAge<.18) wrist.lerp(pole.set(.167*s,1.3,.39),1-ease(catchAge/.18))
      } else if(hasBall && jumping) {
        wrist.set(s*.15,ballLocal.y-.03,.34)
      } else if(passing) {
        const extend = ease(state.ball.age/.07)
        wrist.set(s*.188,1.31,.4+.327*extend)
      } else if (jumping) {
        const contest = s===-1 || action === 'rebound'
        wrist.lerp(pole.set(s*(contest ? .225 : .6),contest ? 2.105 : 1.833,.325),land)
      } else if(steal && s===1) {
        wrist.lerp(pole.set(-.056,1.023,.902),steal)
      } else if(p.callTime>0 && s===1) {
        wrist.set(.427+.128*sin(t*22),2.008,.116)
      } else if (state.ball.target===index && state.ball.kind==='pass') {
        wrist.set(.193*s,1.264,.543)
      }
      if(stagger) wrist.lerp(pole.set(s*.741,1.3,-.343),stagger)
      limb.grip.lerp(wrist,jumping || hasBall ? 1 : smoothing)
      wrist.copy(limb.grip)
      pole.set(s*.403,-.691,(charge||shoot||dunk) ? .175 : -.873)
      solve(arm,fore,shoulder,wrist,pole,.323)
      palm.position.copy(wrist)
      palm.quaternion.copy(fore.quaternion)
      if(bend) palm.rotation.set(-.75,0,0)
    }
  }
}

// Batch dash marks and the ball's curved wake into one transparent pass.
// Sample the shot in simulation time to keep the trail length independent
// of the display refresh rate and network update frequency.
function speedLines(scene, playerCount) {
  const segments = 12
  const capacity = (playerCount * 4 + 2 * segments) * 6 * 3
  const position = new T.BufferAttribute(new Float32Array(capacity), 3)
  const color = new T.BufferAttribute(new Float32Array(capacity), 3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', color)
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
    side: T.DoubleSide, transparent: true, opacity: .77, depthWrite: false, vertexColors: true
  }))
  mesh.material.forceSinglePass = true
  mesh.frustumCulled = false
  scene.add(mesh)
  const palette = [...teams, white].map(c => new T.Color(c))
  const history = Array.from({length:segments + 1}, () => v())
  const a = v(), b = v(), dir = v(), normal = v()
  const view = v(0,.55,.84)
  const sample = v(), interval = 1/60
  let last, size = 0, cursor

  function point(p, h, c) {
    position.setXYZ(cursor, p.x+normal.x*h, p.y+normal.y*h, p.z+normal.z*h)
    color.setXYZ(cursor++, c.r,c.g,c.b)
  }
  function strip(a, b, w1, w2, c) {
    dir.subVectors(a,b)
    normal.crossVectors(dir,view).normalize()
    point(a,w1,c)
    point(a,-w1,c)
    point(b,w2,c)
    point(a,-w1,c)
    point(b,-w2,c)
    point(b,w2,c)
  }
  return (state, ball) => {
    cursor = 0
    for (let i=0; i<playerCount; i++) {
      const p = state.players[i]
      if(p.action !== 'dash') continue
      const distance = 1.65 * sin(PI*clamp(p.actionTime/.27))
      const dx = sin(p.yaw), dz = cos(p.yaw)
      for(let j=0; j<4; j++) {
        const side = (j%2 ? -1 : 1)*.312
        const length = distance*(1-.155*j)
        a.set(p.x + side*dz,.41+j*.249,p.z - side*dx)
        b.set(a.x-dx*length,a.y+.095*length,a.z-dz*length)
        strip(a,b,.037*distance,.001,palette[j===2 ? 2 : i%2])
      }
    }
    const shot = state.ball
    if(shot.kind !== 'shot' || !state.players[shot.shooter] || shot.dunk) {
      size = 0
    } else {
      if(!size || state.t<last || state.t-last>.095) {
        size = 1
        sample.copy(ball.position)
        last = state.t
      }
      while(state.t-last >= interval) {
        size = min(size+1,segments+1)
        for(let i=size-1; i>1; i--) history[i].copy(history[i-1])
        history[1].copy(sample)
        sample.lerp(ball.position,interval/(state.t-last))
        last += interval
      }
      history[0].copy(ball.position)
      for(let i=1; i<size; i++) {
        const start = .128*(1-(i-1)/size)
        const end = .128*(1-i/size)
        strip(history[i-1],history[i],start,end,palette[shot.shooter%2])
        strip(history[i-1],history[i],start*.35,end*.35,palette[2])
      }
    }
    mesh.visible = cursor>0
    geometry.setDrawRange(0,cursor)
    if(cursor) position.needsUpdate = color.needsUpdate = true
  }
}

export function createPlayers(scene, characters) {
  const gradientMap = new T.DataTexture(new Uint8Array([8,8,20,20,128,128,244,255]),8,1,T.RedFormat)
  gradientMap.magFilter = gradientMap.minFilter = T.NearestFilter
  gradientMap.needsUpdate = true
  const mat = new T.MeshToonMaterial({gradientMap,vertexColors:true})
  const { ball, shadow } = basketball(scene,mat)
  const actors = characters.map((id,index)=>makePlayer(scene,mat,id,index))
  const trails = speedLines(scene,characters.length)
  return function update(state,dt=1/60) {
    const delta = Math.min(.08,dt)
    const b = state.ball
    if(b.owner<0) ball.position.set(b.x,b.y,b.z)
    for (const actor of actors) actor(state,delta,ball)
    trails(state,ball)
    ball.rotation.set(state.t*(b.owner<0?8:2),.37,state.t*2.8)
    shadow.position.set(ball.position.x,.026,ball.position.z)
    shadow.scale.setScalar(1+ball.position.y*.22)
    shadow.material.opacity = .53/(1+ball.position.y*.39)
  }
}
