import { useSyncExternalStore } from 'react'

const key='codekarke.language'
let hindi=false
try { hindi=localStorage.getItem(key)==='hi' } catch { /* In-memory preference */ }
document.documentElement.lang=hindi?'hi':'en'
const listeners=new Set<()=>void>()
function subscribe(notify:()=>void) {
  listeners.add(notify)
  return ()=>{listeners.delete(notify)}
}
function apply(next:boolean) {
  hindi=next
  document.documentElement.lang=hindi?'hi':'en'
  listeners.forEach(notify=>notify())
}
window.addEventListener('storage',e=>{
  if (e.key===key || e.key===null) apply(e.newValue==='hi')
})
export function useHindi() {
  return useSyncExternalStore(subscribe,()=>hindi)
}
export function LanguageButton() {
  const hi=useHindi()
  return <button type="button" className="language-choice" lang={hi?'en':'hi'} onClick={()=>{
    try { localStorage.setItem(key,hi?'en':'hi') } catch { /* Private mode */ }
    apply(!hi)
  }}>{hi?'English':'हिन्दी'}</button>
}

const translations:Record<string,string>={
  Home:'होम', Courses:'कोर्स', Practice:'अभ्यास', 'AI Tutor':'AI शिक्षक', 'My learning':'मेरी पढ़ाई', About:'परिचय',
  Programming:'प्रोग्रामिंग','Web development':'वेब विकास','Backend and data':'बैकएंड और डेटा',
  'Developer tools':'डेवलपर टूल', Infrastructure:'इन्फ्रास्ट्रक्चर', AI:'एआई',
  Beginner:'शुरुआती', Intermediate:'मध्यम',
}
export function translate(text:string,hi:boolean) {
  return hi ? translations[text]??text : text
}
