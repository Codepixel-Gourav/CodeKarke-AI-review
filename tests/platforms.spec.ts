import {test,expect} from '@playwright/test'

test('offline lessons use only public files and retain local progress',async({page,context,baseURL})=>{
  test.skip(!baseURL?.includes(':4174'),'Test the compiled web app')
  await page.goto('./#/learning')
  await page.getByText('Install on this device').click()
  await expect(page.getByText('Bundled lessons are ready offline.')).toBeVisible({timeout:20000})
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
  await page.goto('./#/core-java/introduction')
  await page.getByRole('button',{name:'Mark as Completed',exact:true}).click()
  const cached=await page.evaluate(async()=>Promise.all((await caches.keys()).map(async name=>
    (await (await caches.open(name)).keys()).map(r=>r.url))))
  expect(cached.flat().some(url=>url.endsWith('/index.html'))).toBeTruthy()
  expect(cached.flat().some(url=>url.includes('/api/'))).toBeFalsy()
  await context.setOffline(true)
  try {
    await page.reload({waitUntil:'domcontentloaded'})
    await expect(page.getByRole('button',{name:'Completed',exact:true})).toHaveAttribute('aria-pressed','true')
    await page.getByRole('button',{name:'हिन्दी'}).click()
    await expect(page.locator('h1')).toHaveText('जावा का परिचय')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  } finally { await context.setOffline(false) }
})
