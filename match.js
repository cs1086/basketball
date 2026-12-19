import {arena} from './arena.js'
import {controls} from './input.js'
import {square, $, escape} from './ui.js'
import {roster} from './game/roster.js'
import {step,shotWindow} from './game/sim.js'
import {play} from './game/sound.js'

const clock=n=>String(Math.ceil(n)).padStart(2,'0')
const teamClass=i=>i%2?'blue':'gold'
function hud(team,index){
  const me=team[index], p=roster[me.character]
  return `<div id="overlay" class="${teamClass(index)}">
    <div class="matchName"><i class="avatar ${p.id}"></i><div><strong>${escape(me.name)}</strong><span>${p.pos}　${p.role}</span></div></div>
    <div class="scoreboard"><div class="score gold"><span>黃隊</span><strong>0</strong></div><div id="timer">14</div><div class="score blue"><strong>0</strong><span>藍隊</span></div></div>
    ${square('pause','比賽選單')}
    <div class="nameplates">${team.map((t,i)=>`<div class="tag ${teamClass(i)} ${i===index?'local':''}"><span>${i===index?'YOU':escape(t.name)}</span></div>`).join('')}</div>
    <div id="meter" hidden><i></i><b></b></div>
    <div id="count" hidden></div>
    <div id="feedback" hidden></div>
    <div id="hint"></div>
    <div class="buttons">
      <div id="stick"><b></b></div>
      <div class="move"><kbd></kbd>移動</div>
      ${['dash','pass','shoot'].map(k=>`<button data-control="${k}"><kbd></kbd><span></span><i></i></button>`).join('')}
    </div></div>`
}
function sample(a,b,t){
  if(!a || t>=1 || t<0 || a.phase!==b.phase) return b
  const mix=(u,v)=>u+(v-u)*t
  const pose=(before,p)=>({...p,x:mix(before.x,p.x),y:mix(before.y,p.y),z:mix(before.z,p.z)})
  return {...b,t:mix(a.t,b.t),players:b.players.map((p,i)=>pose(a.players[i],p)),
    ball:a.ball.kind===b.ball.kind?pose(a.ball,b.ball):b.ball}
}
export function playMatch({team,index,state,network,pause,end,keys}){
  const root=$('#match')
  root.innerHTML=hud(team,index)
  const view=arena(root,team,index)
  const labels=root.querySelectorAll('.tag span')
  const count=$('#count'),hint=$('#hint'),feedback=$('#feedback'),timer=$('#timer'),meter=$('#meter')
  const scores=root.querySelectorAll('.score strong')
  const buttons=root.querySelectorAll('[data-control]')
  const caps=root.querySelectorAll('.buttons kbd')
  const queue=[]
  let previous,received=0,latest={},input={},paused=false,finished=false
  let animation, last=performance.now(), accumulator=0, eventId=0, lastCount, lastBounce=0
  let powerStart=0, hintKey='',lastSent=0,dirty=false
  const inputDevice=controls(root,keys,v=>{
    if (v.shoot && !latest.shoot && state.phase==='play' && !state.clear &&
        state.ball.owner===index && ['idle','run'].includes(state.players[index].action)) powerStart=performance.now()
    if (!v.shoot)powerStart=0
    const edge=['dash','pass','shoot'].some(key=>!!v[key]!==!!latest[key])
    latest=v
    if(network){
      if(edge || !v.x&&!v.z || performance.now()-lastSent>18){
        network(v);lastSent=performance.now();dirty=false
      }else dirty=true
    }else if (edge) queue.push(v)
  },pause)
  function drawUI(s,now){
    const p=s.players[index],ball=s.ball
    const offense=s.offense===index%2,onBall=ball.owner===index
    timer.textContent=clock(s.clock)
    timer.classList.toggle('urgent',s.clock<=4)
    scores.forEach((el,i)=>{
      el.textContent=s.scores[i]
      el.parentElement.classList.toggle('attack',i===s.offense)
    })
    const countdown=s.phase==='countdown'?String(Math.max(1,Math.ceil(s.timer))):s.t<3.46?'GO!':''
    if(lastCount!==countdown){
      count.hidden=!countdown
      count.textContent=countdown
      if(countdown) {count.animate([{scale:'1.3',opacity:0},{scale:'1',opacity:1}],{duration:210});play(countdown==='GO!'?'start':'tick')}
      lastCount=countdown
    }
    if(s.phase==='play' && ball.kind==='held' && s.players[ball.owner].action!=='charge' && s.t>=lastBounce) {
      const owner=s.players[ball.owner]
      lastBounce=s.t+1/(1.98+Math.min(1,Math.hypot(owner.vx,owner.vz)/4.2)*.63)
      play('bounce')
    }
    const ev=s.event
    if(ev && ev.id!==eventId){
      eventId=ev.id
      play(ev.type)
      if(ev.type==='score'||ev.type==='turnover'||ev.type==='block'||ev.type==='steal'||ev.type==='miss'||ev.player===index) {
        feedback.className=teamClass(ev.player)
        feedback.textContent=(ev.points?'+'+ev.points+'　':'')+ev.text
        feedback.hidden=false
        feedback.animate([{opacity:0,scale:1.2},{opacity:1,scale:1}],{duration:150})
      }else feedback.hidden=true
    }
    if(ev && s.t-ev.time>(ev.points?1.45:.95))feedback.hidden=true
    const shooting=p.action==='charge'
    meter.hidden=!shooting
    if(shooting) {
      const {target,width}=shotWindow(s,index)
      const charge=network && powerStart?Math.min(1,(now-powerStart)/1000):p.charge
      meter.firstChild.style.left=(target-width/2)*100+'%'
      meter.firstChild.style.width=width*100+'%'
      meter.lastChild.style.left=charge*100+'%'
    }
    const rebound=['shot','loose'].includes(ball.kind)
    const clear=s.clear && offense
    const pad=keys()
    const hintId=[s.phase,offense,onBall,rebound,clear,shooting,pad[0]].join()
    if(hintId!==hintKey){
      hintKey=hintId
      caps.forEach((el,i)=>el.textContent=pad[i])
      const actions=[onBall?'突破':'衝刺',!offense?'抄截':onBall?'傳球':'要球',rebound?'籃板':onBall?'投籃':'阻攻']
      buttons.forEach((el,i)=>{
        el.querySelector('span').textContent=actions[i]
        el.hidden=i===1 && offense && team.length===2 || i===2 && offense && !onBall && !rebound
      })
      hint.textContent=s.phase==='check'?'交換球權':clear?'先退到三分線外':shooting?'綠區放開！':rebound?'搶籃板':onBall?'按住投籃，綠區放開':offense?'空檔要球':'防守'
      hint.classList.toggle('alert',clear)
    }
    for(const [i,v] of [[0,p.dashCD],[1,offense?0:p.stealCD]]){
      buttons[i].classList.toggle('cooldown',v>0)
      buttons[i].lastChild.textContent=v>0?v.toFixed(1):''
    }
  }
  function render(now){
    const dt=Math.min(.12,Math.max(0,(now-last)/1000))
    last=now
    if(!paused) {
      if(!network){
        accumulator+=dt
        while(accumulator>=1/60){
          input=queue.shift()??latest
          step(state,[input])
          accumulator-=1/60
        }
      }else if(dirty){network(latest);dirty=false;lastSent=now}
      const shown=network && previous?sample(previous,state,Math.min(1,(now-received)/50)):state
      view.draw(shown,dt)
      drawUI(state,now)
      if(state.phase==='over' && !finished){
        finished=true
        end(state.winner===index%2,state.scores,state.stats,team,index)
        return
      }
    }
    animation=requestAnimationFrame(render)
  }
  animation=requestAnimationFrame(render)
  return {
    update(next){previous=state;state=next;received=performance.now()},
    replace(i){
      team[i].name=roster[team[i].character].id.toUpperCase()
      team[i].bot=true
      labels[i].textContent=team[i].name
    },
    setPaused(flag){paused=flag&&!network;inputDevice.reset()},
    destroy(){cancelAnimationFrame(animation);inputDevice.dispose();view.dispose()}
  }
}
