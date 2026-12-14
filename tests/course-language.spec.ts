import {test,expect} from '@playwright/test'

test('SQL and Python share progress, quiz scores and project checks across languages',async({page})=>{
  test.setTimeout(90000)
  await page.setViewportSize({width:375,height:812})
  await page.goto('./#/sql/select')
  const code=await page.locator('.lesson-content pre').first().textContent()
  await page.getByRole('button',{name:'हिन्दी'}).click()
  await expect(page.getByRole('heading',{name:'कॉलम चुनना और पंक्तियाँ छाँटना'})).toBeVisible()
  await expect(page.locator('.lesson-content pre').first()).toHaveText(code!)
  await page.getByRole('radio',{name:'WHERE'}).check()
  await page.getByRole('button',{name:'क्विज़ जमा करें'}).click()
  await expect(page.getByText(/क्विज़ के अंक/)).toContainText('1/1')
  await page.getByRole('button',{name:'पूरा चिह्नित करें'}).click()
  await page.getByRole('button',{name:'English'}).click()
  await expect(page.getByText(/Quiz score/)).toContainText('1/1')
  await page.reload()
  await expect(page.getByText(/Saved score/)).toContainText('1/1')
  await expect(page.getByRole('button',{name:'Completed',exact:true})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('button',{name:'हिन्दी'}).click()
  for (const [course,ids] of Object.entries({
    sql:['select','joins','aggregates','transactions','windows','indexes'],
    python:['values','collections','files','tests','generators','records'],
  })) {
    for (const id of ids) {
      await page.goto('./#/'+course+'/'+id)
      await expect(page.locator('h1')).toHaveText(/[अ-ह]/)
      await expect(page.locator('legend')).toHaveText(/[अ-ह]/)
      await expect(page.getByRole('heading',{name:'अभ्यास कार्य'})).toBeVisible()
    }
    await page.goto('./#/'+course+'/project')
    await expect(page.getByRole('heading',{name:'उन्नत चुनौती'})).toBeVisible()
    await page.getByRole('checkbox').first().check()
    await page.getByRole('button',{name:'English'}).click()
    await expect(page.getByRole('checkbox').first()).toBeChecked()
    await page.getByRole('button',{name:'हिन्दी'}).click()
  }
})
