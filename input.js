// One control state for keys, touch and pointer input. Keep discrete presses
// in order even when a tap starts and finishes inside a single frame.
export function controls(root, keys, onChange, pause) {
  const events = new AbortController()
  const opt = {signal:events.signal}
  const stick=root.querySelector('#stick')
  const nub=stick.querySelector('b')
  const down=new Set()
  let x=0,z=0,stickId=null
  const active = name=>Number(down.has(name))
  function emit(){
    const alt=keys()[0]==='WASD'
    const held=key=>active('Key'+key)
    const shared=!!(active('pass') || held(keys()[2]))
    onChange({
      x:x+active('ArrowRight')-active('ArrowLeft')+(alt?held('D')-held('A'):0),
      z:z+active('ArrowDown')-active('ArrowUp')+(alt?held('S')-held('W'):0),
      pass:shared,steal:shared,
      dash:!!(active('dash')||held(keys()[1])||active('ShiftLeft')||active('ShiftRight')),
      shoot:!!(active('shoot')||held(keys()[3])||active('Space'))
    })
  }
  function key(e){
    if(document.querySelector('dialog[open]') || e.type==='keydown' && (e.altKey || e.ctrlKey || e.metaKey))return
    if(e.code==='Escape' && e.type==='keydown' && !e.repeat) {e.preventDefault();pause();return}
    if(!/^(Arrow(Up|Left|Down|Right)|Key[WASDJLK]|Space|Shift(Left|Right))$/.test(e.code))return
    e.preventDefault()
    if(e.repeat)return
    if(e.type==='keydown')down.add(e.code)
    else down.delete(e.code)
    emit()
  }
  function reset(){
    down.clear()
    x=z=0
    stickId=null
    nub.style.translate='0 0'
    root.querySelectorAll('.pressed').forEach(btn=>btn.classList.remove('pressed'))
    emit()
  }
  window.addEventListener('keydown',key,opt)
  window.addEventListener('keyup',key,opt)
  window.addEventListener('blur',reset,opt)
  document.addEventListener('visibilitychange',reset,opt)
  root.addEventListener('contextmenu',e=>e.preventDefault(),opt)
  function steer(e){
    if(stickId!==e.pointerId)return
    const rect=stick.getBoundingClientRect()
    const radius=rect.width*.39
    const dx=e.clientX-rect.left-rect.width*.5, dz=e.clientY-rect.top-rect.height*.5
    const d=Math.hypot(dx,dz)
    x=d<radius*.13?0:dx/Math.max(radius,d)
    z=d<radius*.13?0:dz/Math.max(radius,d)
    nub.style.translate=x*radius+'px '+z*radius+'px'
    emit()
  }
  stick.addEventListener('pointerdown',e=>{
    e.preventDefault()
    if(stickId!==null)return
    stickId=e.pointerId
    stick.setPointerCapture(stickId)
    steer(e)
  },opt)
  stick.addEventListener('pointermove',steer,opt)
  stick.addEventListener('lostpointercapture',e=>{
    if(e.pointerId!==stickId)return
    stickId=null
    x=z=0
    nub.style.translate='0 0'
    emit()
  },opt)
  root.querySelectorAll('[data-control]').forEach(el=>{
    const name=el.dataset.control
    el.addEventListener('pointerdown',e=>{
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      down.add(name)
      el.classList.add('pressed')
      emit()
    },opt)
    el.addEventListener('lostpointercapture',()=>{
      el.classList.remove('pressed')
      down.delete(name)
      emit()
    },opt)
  })
  return {reset,dispose:()=>events.abort()}
}
