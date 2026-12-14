import { useEffect, useState } from 'react'
import { account } from '../account/client'

type Payment = {enabled:boolean,price:number,state:'ready'|'created'|'paid',url?:string,verified?:string}

export default function TestCheckout({student}:{student:string}) {
  const [payment,setPayment]=useState<Payment>()
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    let active=true
    account<Payment>('/test-checkout/view',{},student).then(p=>{if(active)setPayment(p)}).catch(()=>{})
    return ()=>{active=false}
  },[student])
  async function update(action:'create'|'verify') {
    setBusy(true)
    setNotice('')
    try {
      const result=await account<Payment>('/test-checkout/'+action,{},student)
      setPayment(result)
      if(action==='verify') {
        if(result.state==='created') setNotice('Payment still pending. Complete the test checkout and check again.')
        if(result.state==='ready') setNotice('The previous link is closed. You can start a new test.')
      }
    } catch {setNotice('Unable to confirm with Razorpay. Try again later.')}
    finally {setBusy(false)}
  }
  if(!payment?.enabled) return null
  return <section aria-label="Razorpay sandbox">
    <h2>Premium checkout · Test mode</h2>
    <p>₹{(payment.price/100).toFixed(2)} simulation. Use Razorpay test details only. No real charge or premium access.</p>
    {payment.state==='ready' && <button disabled={busy} onClick={()=>void update('create')}>Create test checkout</button>}
    {payment.state==='created' && <>
      <p><a href={payment.url} target="_blank" rel="noopener noreferrer">Open Razorpay test checkout ↗</a></p>
      <button disabled={busy} onClick={()=>void update('verify')}>Verify test payment</button>
    </>}
    {payment.state==='paid' && <p>Test payment verified · {payment.verified} UTC</p>}
    {notice && <p role="status">{notice}</p>}
  </section>
}
