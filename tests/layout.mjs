import assert from 'node:assert/strict';

export async function checkTargets(page, screen, width) {
  const small = await page.evaluate(() => {
    const controls = document.querySelectorAll('a, button, summary, input, textarea, select');
    return Array.from(controls).flatMap(el => {
      const target = el.matches('[type=radio],[type=checkbox]') ? el.closest('label') : el;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height || (rect.width>=44 && rect.height>=44)) return [];
      return [el.tagName+' '+Math.round(rect.width)+' × '+Math.round(rect.height)];
    });
  });
  assert.deepEqual(small,[],screen+' at '+width+'px has undersized controls '+small.join(', '));
}

export async function checkPublicPages(browser, site) {
  const page = await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
  try {
    await page.goto(site+'/');
    await page.getByRole('searchbox').waitFor();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link',{name:'Skip to content'});
    assert.ok(await skip.evaluate(el=>el===document.activeElement && getComputedStyle(el).outlineWidth==='3px'));
    await page.keyboard.press('Enter');
    assert.ok(await page.getByRole('main').evaluate(el=>el===document.activeElement));
    assert.equal(await page.getByRole('button',{name:'Search'}).evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    await page.evaluate(()=>document.fonts.ready);
    const loaded = await page.evaluate(()=>Array.from(document.fonts).filter(font=>font.status==='loaded').map(font=>font.family));
    for(const family of ['Inter Variable','Manrope Variable']) assert.ok(loaded.some(font=>font.includes(family)));
    for (const [path,name] of [['/missing-page','missing'],['/book/no-matching-shop','unavailable'],['/recover','recovery']]) {
      await page.goto(site+path);
      await page.getByRole('heading',{level:1}).waitFor();
      assert.ok((await page.getByRole('main').ariaSnapshot()).includes('heading'));
      for(const width of [375,768,1024,1440]) {
        await page.setViewportSize({width,height:900});
        await checkTargets(page,name,width);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(process.env.WAKATI_SHOTS) await page.screenshot({path:process.env.WAKATI_SHOTS+'/'+name+'-'+width+'.png',fullPage:true});
      }
    }
  } finally {
    await page.close();
  }
  console.log('Skip navigation, focus, loaded fonts, reduced motion, missing pages and recovery passed');
}
