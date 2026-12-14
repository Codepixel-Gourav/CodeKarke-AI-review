import {test,expect} from '@playwright/test'

test('class video requires an explicit join and a fresh access check',async({page,baseURL})=>{
  test.skip(!baseURL?.includes(':4175'),'Requires Spring headers')
  const link='https://meeting.example.org/ExampleRoom'
  await page.route('**/api/account',r=>r.fulfill({json:{profile:{id:'demo',username:'student',name:'Demo',goal:''},rows:[]}}))
  await page.route('**/api/account/hub/view',r=>r.fulfill({json:{items:[{
    video:true,entry:{id:'room',category:'Live class',title:'SQL',summary:'Join tables',link},
    author:'teacher',editable:false,saved:false,
  }]}}))
  let granted=true
  let connections=0
  await page.route('**/api/account/classroom/room/meeting',r=>granted?r.fulfill({json:{url:link}}):r.fulfill({status:403}))
  await page.route('https://meeting.example.org/**',r=>{
    connections++
    return r.fulfill({contentType:'text/html',body:'<h1>Test conference</h1>'})
  })
  await page.goto('/#/hub')
  const join=page.getByText('Join video room')
  await expect(join).toBeVisible()
  expect(connections).toBe(0)
  await join.click()
  await expect(page.frameLocator('iframe').getByText('Test conference')).toBeVisible()
  await page.getByText('Leave video room').click()
  await expect(page.locator('iframe')).toHaveCount(0)
  granted=false
  await join.click()
  await expect(page.getByText(/Could not confirm meeting access/)).toBeVisible()
  expect(connections).toBe(1)
})
