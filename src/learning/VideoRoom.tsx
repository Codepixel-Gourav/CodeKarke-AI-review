import {useEffect,useState} from 'react'
import {account} from '../account/client'
import {useHindi} from '../language'

export default function VideoRoom({student,room,link}:{student:string,room:string,link:string}) {
  const hi=useHindi()
  const [joining,setJoining]=useState(false)
  const [connected,setConnected]=useState(false)
  const [error,setError]=useState(false)
  useEffect(()=>{
    if(!joining) return
    let disposed=false
    async function check() {
      try {
        const result=await account<{url:string}>('/classroom/'+room+'/meeting',{},student)
        if(result.url!==link) throw Error()
        if(!disposed) setConnected(true)
      } catch {
        if(!disposed) {
          setConnected(false)
          setJoining(false)
          setError(true)
        }
      }
    }
    void check()
    const timer=setInterval(check,30000)
    return ()=>{disposed=true;clearInterval(timer)}
  },[joining,student,room,link])
  return <div>
    {!joining && <p>{hi?'जुड़ने पर वीडियो सेवा कैमरे और माइक्रोफ़ोन की अनुमति माँग सकती है।':'Joining connects to the video provider, which may request camera and microphone access.'} {new URL(link).hostname}</p>}
    <button onClick={()=>{setConnected(false);setError(false);setJoining(!joining)}}>
      {joining?(hi?'क्लास छोड़ें':'Leave video room'):(hi?'वीडियो क्लास में जुड़ें':'Join video room')}
    </button>
    {error && <p role="alert">{hi?'क्लास की अनुमति जाँचें।':'Could not confirm meeting access. Refresh the listing.'}</p>}
    {connected && <iframe title="Class video conference" src={link+'#config.startWithAudioMuted=true&config.startWithVideoMuted=true'}
      allow="camera; microphone; display-capture; fullscreen; autoplay" referrerPolicy="no-referrer"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"
      style={{width:'100%',height:'min(68vh,640px)',borderRadius:12}}/>}
  </div>
}
