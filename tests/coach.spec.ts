import { test, expect } from '@playwright/test'

test('coach uses progress and validates generated questions before displaying them', async ({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('codekarke.core-java.progress.v1',JSON.stringify({completed:['introduction','variables'],scores:{variables:0}}))
  })
  await page.goto('./#/coach')
  await expect(page.locator('a[href="#/core-java/variables"]')).toBeVisible()
  await expect(page.locator('a[href="#/core-java/introduction"]')).toHaveCount(0)
  await page.route('**/api/tutor',route=>route.fulfill({json:{text:'invalid'}}))
  await page.getByText('Generate AI quiz').click()
  await expect(page.getByText(/AI quiz unavailable/)).toBeVisible()
  await page.route('**/api/tutor',route=>route.fulfill({json:{text:JSON.stringify({
    question:'Select an integer literal',choices:['7','false','null','true'],correct:0,explanation:'Whole number'
  })}}))
  await page.getByText('Generate AI quiz').click()
  await page.getByRole('button',{name:'7',exact:true}).click()
  await expect(page.getByText('Correct! Whole number')).toBeVisible()
  await page.getByText('हिन्दी').click()
  await expect(page.getByText('आपकी पढ़ाई का रास्ता')).toBeVisible()
})

test('server sandbox grades hidden cases and awards XP once',async ({page,baseURL})=>{
  test.skip(!baseURL?.includes(':4175'),'Requires Spring Boot')
  test.setTimeout(90000)
  const response = await page.request.post('/api/account/signup',{
    headers:{'X-Student':'guest'},data:{username:'coach_'+Date.now(),password:'test-only-password'},
  })
  expect(response.ok()).toBeTruthy()
  const headers = {"X-Student":(await response.json()).profile.id}
  const call = (action:string,data:object)=>page.request.post("/api/account/judge/"+action,{headers,data})
  const catalog=await (await page.request.get("/api/account/judge/catalog")).json()
  expect(catalog.server).toBe(true)
  expect(catalog.tasks).toHaveLength(106)
  expect((await call("start",{task:"positive"})).status()).toBe(400)
  expect((await call("grade",{outputs:[]})).status()).toBe(403)
  expect((await call("submit",{task:"positive",code:"function solve(){return false}"})).status()).toBe(422)
  expect((await call("submit",{task:"positive",code:"function solve(){while(true){}}"})).status()).toBe(422)
  await page.goto('./#/coach')
  const submit=page.getByRole('button',{name:'Submit solution'})
  await submit.click()
  await expect(page.getByText(/Check empty arrays/)).toBeVisible({timeout:15000})
  await page.getByLabel('JavaScript solution').fill('function solve(a){return a.reduce((s,v)=>s+Math.max(0,v),0)}')
  await submit.click()
  await expect(page.getByText('15 / 15 passed · Accepted')).toBeVisible({timeout:15000})
  await submit.click()
  await expect(submit).toBeEnabled({timeout:15000})
  await page.reload()
  await expect(page.getByText('25 XP · 1 day streak')).toBeVisible()
  await expect(page.locator(".weekly time")).toHaveCount(7)
  await page.getByLabel("Search exercises").fill("Rainwater")
  await page.getByRole("combobox",{name:/Exercise/}).selectOption("water")
  await expect(page.getByText(/trapped rainwater/)).toBeVisible()
})

test('career guidance sends only on request and calendar reminders download locally', async ({page})=>{
  let calls=0
  await page.route('**/api/tutor',route=>{
    calls++
    return route.fulfill({json:{text:'Build a small portfolio API.'}})
  })
  await page.goto('./#/coach')
  await page.getByText(/^Java backend developer ·/).click()
  await expect(page.getByText(/Build a REST API with a SQL database/)).toBeVisible()
  expect(calls).toBe(0)
  await page.getByText('Get AI career suggestions').click()
  await expect(page.getByText('Build a small portfolio API.')).toBeVisible()
  await page.getByLabel('Study time').fill('09:45')
  const pending=page.waitForEvent('download')
  await page.getByText('Download calendar file').click()
  const file=await pending
  expect(file.suggestedFilename()).toBe('codekarke-study.ics')
  let data=''
  for await (const chunk of await file.createReadStream()) data+=chunk.toString()
  expect(data).toContain('T094500')
  expect(data).toContain('RRULE:FREQ=DAILY;COUNT=30')
  expect(data).toContain('TRIGGER:-PT5M')
  expect(calls).toBe(1)
})
