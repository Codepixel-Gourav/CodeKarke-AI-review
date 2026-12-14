import { test, expect } from '@playwright/test'

test('mobile practice, weekly contest, discussion and public certificate lifecycle', async ({ page, baseURL }) => {
  test.skip(!baseURL?.includes(':4175'), 'Requires Spring Boot')
  test.setTimeout(90000)
  await page.setViewportSize({ width: 375, height: 812 })
  const api = page.request
  const signup = await api.post('/api/account/signup', {
    headers: { 'X-Student': 'guest' }, data: { username: 'mobile_'+Date.now(), password: 'example-only-password' },
  })
  const id = (await signup.json()).profile.id
  await page.goto('/#/hub')
  await expect(page.getByRole('heading',{name:'Browse opportunities'})).toBeVisible()
  await expect(page.getByText('No matching listings yet.')).toBeVisible()
  const post = (path:string, data:unknown) => api.post('/api/account/'+path,{headers:{'X-Student':id},data})
  const board = await (await post('practice/view',{})).json()
  expect(board.metrics).toBeUndefined()
  expect(board.answer).toBeUndefined()
  await page.goto('/#/practice')
  await page.getByLabel('Your output').fill('-999')
  await page.getByRole('button',{name:'Submit answer'}).click()
  await expect(page.getByText(/Try again tomorrow/)).toBeVisible()
  const replay = await (await post('practice/submit',{day:board.day,body:'0'})).json()
  expect(replay.correct).toBe(false)
  await page.getByLabel('Discussion message').fill('How do Java arrays work?')
  await page.getByRole('button',{name:'Post message'}).click()
  await expect(page.getByText('How do Java arrays work?')).toBeVisible()
  await page.getByRole('button',{name:'Delete post'}).click()
  await expect(page.getByText('How do Java arrays work?')).toHaveCount(0)
  await page.getByLabel('Interview answer').fill('I measured API latency.')
  await page.getByText('Next question').click()
  await expect(page.getByText('Question 2 of 3')).toBeVisible()
  await page.getByText('Resume analyzer').click()
  await page.getByLabel('Resume excerpt').fill('Built a Java API')
  await expect(page.getByText(/Add a measurable outcome/)).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  expect((await post('award/issue',{body:'sql'})).status()).toBe(400)
  for (const [slot,value] of Object.entries({
    progress:{completed:['select','joins','aggregates','transactions','windows','indexes']},
    project:['schema','filter','join','transaction'],
  })) {
    expect((await post('progress',{slot:'codekarke.sql.'+slot+'.v1',payload:JSON.stringify(value),revision:crypto.randomUUID()})).ok()).toBeTruthy()
  }
  const [token] = await (await post('award/issue',{body:'sql'})).json()
  await page.goto('/#/verify/'+token)
  await expect(page.getByText(/Verified record/)).toBeVisible()
  await post('award/revoke',{body:'sql'})
  expect((await api.get('/api/account/verify/'+token)).status()).toBe(404)
})
