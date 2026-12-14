import {test,expect} from '@playwright/test'

test('test checkout asks the server to verify and cannot change membership',async({page,baseURL})=>{
  test.skip(!baseURL?.includes(':4175'),'Server routes')
  await page.route('**/api/account',r=>r.fulfill({json:{profile:{id:'sample',username:'demo',name:'Demo',goal:''},rows:[]}}))
  await page.route('**/api/account/hub/view',r=>r.fulfill({json:{items:[],active:false}}))
  let paid=false
  await page.route('**/api/account/test-checkout/*',r=>{
    const action=r.request().url().split('/').pop()
    expect(r.request().postDataJSON()).toEqual({})
    return r.fulfill({json:{enabled:true,price:10000,state:action==='view'?'ready':paid?'paid':'created',
      url:'https://rzp.io/i/example',verified:paid?'2026-12-14':null}})
  })
  await page.goto('/#/hub')
  await page.getByText('Create test checkout').click()
  await expect(page.getByRole('link',{name:/Open Razorpay/})).toHaveAttribute('href','https://rzp.io/i/example')
  await page.getByText('Verify test payment').click()
  await expect(page.getByText(/Payment still pending/)).toBeVisible()
  paid=true
  await page.getByText('Verify test payment').click()
  await expect(page.getByText(/Test payment verified/)).toBeVisible()
  await expect(page.getByText(/Free membership/)).toBeVisible()
})
