import {useEffect,useState} from 'react'

export default function Install({hi}:{hi:boolean}) {
  const [offline,change]=useState(!navigator.onLine)
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    const update=()=>change(!navigator.onLine)
    window.addEventListener('online',update)
    window.addEventListener('offline',update)
    if('serviceWorker' in navigator) void navigator.serviceWorker.ready.then(()=>setReady(true))
    return ()=>{
      window.removeEventListener('online',update)
      window.removeEventListener('offline',update)
    }
  },[])
  if(import.meta.env.BASE_URL==='./') {
    const origin=import.meta.env.VITE_LEARNING_ORIGIN
    return origin?<p><a className="learning-back" href={origin+'/#/learning'} target="_blank" rel="noopener noreferrer">
      {hi?'ब्राउज़र में ऑनलाइन खाते से जुड़ें':'Open online account in browser'}</a></p>:null
  }
  return <>
    {offline && <p role="alert">{hi?'आप ऑफ़लाइन हैं। खाते की प्रगति के लिए ऑनलाइन आकर पेज दोबारा खोलें।':'Offline. Reconnect and reload for your account. Guest progress stays on this device.'}</p>}
    <details className="install-guide">
      <summary>{hi?'अपने डिवाइस पर इंस्टॉल करें':'Install on this device'}</summary>
      <p>{hi?'Windows, macOS, Linux और Android पर Chrome या Edge के मेन्यू में इंस्टॉल चुनें।':'On Windows, macOS, Linux or Android, use Install in the Chrome or Edge menu where available.'}</p>
      <p>{hi?'iPad और iPhone पर Safari में शेयर खोलकर होम स्क्रीन पर जोड़ें चुनें।':'On iPad or iPhone, use Safari → Share → Add to Home Screen. On recent Macs, use Safari → File → Add to Dock.'}</p>
      <p>{ready?(hi?'मूल पाठ ऑफ़लाइन तैयार हैं।':'Bundled lessons are ready offline.'):(hi?'पहली बार सुरक्षित कनेक्शन से खोलें।':'Open online over HTTPS to prepare offline lessons.')}</p>
      <p>{hi?'खाते, AI और कोड चलाने के लिए इंटरनेट की ज़रूरत हो सकती है।':'Account sync, AI, published editions and code runtimes may require a connection.'}</p>
    </details>
  </>
}
