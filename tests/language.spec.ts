import { test,expect } from '@playwright/test'

test('language preference follows navigation, reloads and coach changes',async ({page})=>{
  await page.goto('./')
  await page.getByRole('button',{name:'हिन्दी'}).click()
  await expect(page.locator('html')).toHaveAttribute('lang','hi')
  await page.getByText('सभी कोर्स देखें').click()
  await page.getByLabel('श्रेणी').selectOption('Programming')
  await expect(page.getByRole('heading',{name:'Core Java'})).toBeVisible()
  await page.getByText('मेरी पढ़ाई',{exact:true}).click()
  await page.reload()
  await expect(page.getByRole('heading',{name:'मेरी पढ़ाई',exact:true})).toBeVisible()
  await page.getByText(/लर्निंग कोच ·/).click()
  await page.getByRole('button',{name:'English'}).click()
  await page.getByText('← My learning').click()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
})

test('classroom view loads only on demand and renders answers',async ({page,baseURL})=>{
  test.skip(!baseURL?.includes(':4175'),'Requires server routes')
  await page.route('**/api/account',route=>route.fulfill({json:{profile:{id:'demo',username:'learner',name:'Learner',goal:''},rows:[]}}))
  await page.route('**/api/account/hub/view',route=>route.fulfill({json:{items:[{
    entry:{id:'sql',category:'Live class',link:'https://example.org',title:'SQL',summary:'Joins'},
    author:'teacher',editable:false,saved:false,
  }]}}))
  let calls=0
  await page.route('**/api/account/classroom/sql/*',route=>{
    calls++
    const text=route.request().postDataJSON().text
    return route.fulfill({json:{moderator:false,questions:text?[{id:'q',author:'learner',question:text,answer:'Join on a shared key.',mine:true}]:[]}})
  })
  await page.goto('./#/hub')
  await expect(page.getByText('Class Q&A')).toBeVisible()
  expect(calls).toBe(0)
  await page.getByText('Class Q&A').click()
  await page.getByLabel('Your question').fill('How do I join tables?')
  await page.getByRole('button',{name:'Ask question'}).click()
  await expect(page.getByText('Join on a shared key.')).toBeVisible()
  await expect(page.getByRole('button',{name:'Publish answer'})).toHaveCount(0)
})
