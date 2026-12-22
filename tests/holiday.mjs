import assert from 'node:assert/strict';

// Exercise the real server-rendered picker before React has attached its handlers.
export async function checkEarlyHoliday(page, bookingUrl, holiday) {
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  const delayScripts = async route => {
    if (route.request().resourceType() === 'script') await gate;
    await route.continue();
  };
  await page.route('**/*', delayScripts);
  const picker = page.getByLabel('Date', {exact:true});
  try {
    await page.goto(bookingUrl, {waitUntil:'commit'});
    await picker.fill(holiday);
    assert.equal(await picker.inputValue(), holiday);
    resume();
    await page.getByRole('status').filter({hasText:'The business is closed on this date.'}).waitFor();
    assert.equal(await picker.inputValue(), holiday);
    assert.ok(await page.getByRole('button', {name:'Find times'}).isDisabled());
  } finally {
    resume();
    await page.unroute('**/*', delayScripts);
  }
}
