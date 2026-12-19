import {createRooms} from './game/rooms.js'

// The Pages build runs the room authority in the captain's browser. PeerJS
// establishes the data channel only when someone creates or joins a room.
const prefix='rr-cs1086-v1-'
const randomId=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')
const clientTypes=new Set(['join','leave','profile','move','input','ping'])
const hostTypes=new Set(['room','state','start','replacement','error','left','pong'])
function parse(raw) {
  if(typeof raw!=='string')return null
  try {return JSON.parse(raw)} catch {return null}
}

export function pagesChannel(){
  let session
  const channel={
    readyState:1,
    send(raw){
      const msg=parse(raw)
      switch(msg.type) {
        case 'create':case 'join':return open(msg)
        case 'leave':reset();emit({type:'left'});return
        case 'list':return
      }
      if(!session?.connected)return
      if(session.host)session.rooms.handle(session.local,msg)
      else if(session.conn?.open)session.conn.send(raw)
    },
    cancel(){
      if(!session?.connected)reset()
    }
  }
  function emit(data,owner=null){
    queueMicrotask(()=>{
      if(!owner || session===owner)channel.onmessage?.({data:typeof data==='string'?data:JSON.stringify(data)})
    })
  }
  function reset(){
    const old=session
    session=null
    if(!old)return
    clearTimeout(old.deadline)
    clearInterval(old.tick)
    clearTimeout(old.reconnect)
    old.peer.destroy()
  }
  function fail(active,message){
    if(session!==active)return
    reset()
    if(active.connected)emit({type:'left'})
    emit({type:'error',message})
  }
  function attach(active,conn){
    const remote={
      get readyState(){return conn.open?1:3},
      get bufferedAmount(){return conn.dataChannel?.bufferedAmount??0},
      send(raw){if(conn.open)conn.send(raw)}
    }
    let tokens=160,prev=performance.now()
    const stale=setTimeout(()=>{if(!remote.room)conn.close()},12000)
    const drop=()=>{
      clearTimeout(stale)
      active.rooms.leave(remote)
    }
    conn.on('error',drop)
    conn.on('close',drop)
    conn.on('data',raw=>{
      if(session!==active || typeof raw!=='string' || raw.length>2048)return
      const now=performance.now()
      tokens=Math.min(160,tokens+(now-prev)*.12)-1
      prev=now
      if(tokens<0)return
      const msg=parse(raw)
      if(!clientTypes.has(msg?.type))return
      if(msg.type==='join')msg.code=active.code
      active.rooms.handle(remote,msg)
    })
  }
  function open(msg){
    reset()
    const host=msg.type==='create'
    const code=host?randomId(5):msg.code
    if(!/^[A-Z2-9]{5}$/.test(code))return emit({type:'error',message:'請確認 5 碼房號'})
    let peer
    try {
      peer=new Peer(prefix+(host?code:'guest-'+randomId(16)),{secure:true})
    } catch {
      emit({type:'error',message:'無法使用瀏覽器連線，請試試單人練習'})
      return
    }
    const active=session={host,code,peer}
    const closed=()=>fail(active,'隊長已離開或連線中斷，請重新加入')
    active.deadline=setTimeout(()=>fail(active,'連線逾時，請確認房號或更換網路後重試'),16000)
    peer.on('error',error=>{
      if(active.connected && (host || active.conn?.open))return
      fail(active,error.type==='peer-unavailable'?'找不到這個房間，請確認房號':'無法建立連線，請稍後再試')
    })
    peer.on('close',closed)
    peer.on('disconnected',()=>{
      if(session!==active)return
      if(!active.connected)return fail(active,'連線中斷，請再試一次')
      if(host)active.reconnect=setTimeout(()=>{
        if(session===active && peer.disconnected && !peer.destroyed)peer.reconnect()
      },2500)
    })
    peer.on('connection',conn=>{
      if(host && active.connected)attach(active,conn)
      else conn.close()
    })
    peer.on('open',()=>{
      if(session!==active || active.connected || active.conn)return
      if(host){
        clearTimeout(active.deadline)
        active.connected=true
        active.rooms=createRooms(()=>code)
        active.local={readyState:1,bufferedAmount:0,send:raw=>emit(raw,active)}
        active.rooms.handle(active.local,{...msg,public:false})
        active.tick=setInterval(active.rooms.advance,8)
        return
      }
      const conn=active.conn=peer.connect(prefix+code,{serialization:'json',reliable:true})
      conn.on('open',()=>conn.send(JSON.stringify(msg)))
      conn.on('close',closed)
      conn.on('error',closed)
      conn.on('data',raw=>{
        if(session!==active || typeof raw!=='string' || raw.length>32768)return
        const m=parse(raw)
        if(!hostTypes.has(m?.type))return
        if(!active.connected) {
          if(m.type==='error')return fail(active,m.message)
          if(m.type!=='room')return
          clearTimeout(active.deadline)
          active.connected=true
        }
        if(m.type==='room' && m.code!==code)return
        emit(raw,active)
      })
    })
  }
  window.addEventListener('pagehide',reset)
  emit({type:'hello'})
  return channel
}
