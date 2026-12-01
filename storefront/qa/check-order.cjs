// The order form: every lot is a button, quantities add up, the WhatsApp message lists exactly what was chosen, the
// name and research-use confirmation are required, and personal details are never stored in the browser.
const {launch,go}=require('./browser.cjs');
const assert=require('node:assert/strict');
const shot=n=>require('path').join(__dirname,'latest',n);
const URL_=process.env.AXIOM_TEST_URL || 'http://127.0.0.1:8765/#/';
(async()=>{
const browser=await launch();
const errors=[];
const desktop=await browser.newContext({viewport:{width:1440,height:900}});
// WhatsApp itself is never contacted: the opened chat is recorded instead.
const opened=[];
await desktop.route('https://wa.me/**',r=>{opened.push(r.request().url());return r.fulfill({body:'ok'});});
const page=await desktop.newPage();page.on('pageerror',e=>errors.push(e.message));
await page.goto(URL_);await page.waitForTimeout(400);
await page.evaluate(()=>localStorage.removeItem('axiom-design-order'));await page.reload();await page.waitForTimeout(400);
await go(page,'/order');
// Every compound lot in the catalogue is offered, once.
const lots=await page.evaluate(()=>({form:[...document.querySelectorAll('.of-size')].map(e=>e.dataset.sku).sort(),data:window.__DATA.products.filter(p=>p.kind==='peptide').flatMap(p=>p.variants.map(v=>v.sku)).sort()}));
assert.deepEqual(lots.form,lots.data,'every lot is on the form');
const pick=sku=>page.locator(`.of-size[data-sku="${sku}"] .of-pick`);
const step=(sku,d)=>page.locator(`.of-size[data-sku="${sku}"] .of-step[data-step="${d}"]`);
const lines=()=>page.locator('.of-lines li').evaluateAll(l=>l.map(x=>x.querySelector('.of-line').textContent+' x'+x.querySelector('b').textContent));
// Nothing chosen: sending explains what is missing and opens nothing.
await page.locator('.of-send').click();
assert.equal(await page.locator('#of-err-lines').textContent(),'Choose at least one size.');
assert.equal(await page.locator('#of-err-name').textContent(),'Add your name.');
// Choosing, counting and removing, from the list and from the order.
await pick('reta10').click();await step('reta10',1).click();await step('reta10',1).click();
await pick('klowc100').click();
assert.equal((await lines())[0],'Retatrutide 10 mg x3');
await page.locator('.of-lines li').first().locator('[data-step="-1"]').click();
assert.equal((await lines())[0],'Retatrutide 10 mg x2');
await pick('sema10').click();await pick('sema10').click();
assert.equal((await lines()).some(l=>l.startsWith('Semaglutide')),false,'a second tap removes the size');
await pick('sema30').click();await step('sema30',-1).click();
assert.equal(await step('sema30',-1).isHidden(),true,'the steps go when the size does');
assert.equal(await page.evaluate(()=>document.activeElement.className),'of-pick','focus stays on the size');
// Search and pathway filters.
await page.locator('#of-q').fill('wolverine');
assert.deepEqual(await page.locator('.of-row:visible .of-name').allTextContents(),['BPC-157 + TB-500 (Wolverine)']);
await page.locator('#of-q').fill('zzzz');assert.ok(await page.locator('.of-none').isVisible());
await page.locator('[data-of-reset]').click();
assert.equal(await page.locator('[data-of-filter="therapy"]').count(),0,'no devices filter');
await page.locator('[data-of-filter="immune"]').click();
assert.equal(await page.locator('.of-row:visible').count(),await page.evaluate(()=>window.__DATA.products.filter(p=>p.pathway==='immune').length),'one pathway');
await page.locator('[data-of-filter=""]').click();
// The confirmation is needed, then the message says what was chosen.
await page.locator('#of-name').fill('Test Client');
await page.locator('#of-address').fill('Line one\nLine two');
await page.locator('.of-send').click();
assert.equal(await page.locator('#of-err-ruo').isVisible(),true);
assert.equal(opened.length,0,'nothing opens until the form is complete');
await page.locator('#of-ruo').check();
const before=await lines();
const [chat]=await Promise.all([desktop.waitForEvent('page'),page.locator('.of-send').click()]);
await chat.waitForLoadState();
const url=new URL(opened[0]);
assert.equal(url.pathname,'/628128573396');
assert.equal(url.searchParams.get('text'),['Hello AXIOM, I would like to order:','',...before.map((l,i)=>`${i+1}. *${l.replace(/ x(\d+)$/,' × $1')}*`),'','Name: *Test Client*','Address: *Line one, Line two*','','I confirm this order is for research use only.'].join('\n'));
assert.ok(before.includes('KLOW-C (KLOW + Cartalax) x1')||before.includes('KLOW-C (KLOW + Cartalax) 100 mg x1'));
await chat.close();
// A device kept from an earlier visit, when the site had them, is dropped rather than sent or counted.
await page.evaluate(()=>{const o=JSON.parse(localStorage['axiom-design-order']);o.mask=2;localStorage['axiom-design-order']=JSON.stringify(o);});
// Choices survive a reload and reach the header; personal details are not stored anywhere.
const stored=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}));
assert.ok(!/Test Client|Line one/.test(stored),'no personal details in browser storage');
await page.reload();await page.waitForTimeout(500);
assert.deepEqual(await lines(),before,'choices survive a reload');
assert.equal(await page.locator('#of-name').inputValue(),'','details do not');
assert.equal(await page.locator('.site-nav [data-order-count]').textContent(),String(before.reduce((n,l)=>n+Number(l.match(/x(\d+)$/)[1]),0)));
assert.ok(await page.locator('.of-send').evaluate(b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('.of-send')===b;}),'Send is on screen without scrolling');
await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(300);await page.screenshot({path:shot('order-desktop.png')});
// The sheet's fields are never under its footer: the empty sheet fits a short window, a long order scrolls above it.
await page.locator('[data-of-clear]').click();
const sheet=()=>page.evaluate(()=>{const b=document.querySelector('.of-body'),f=document.querySelector('.of-foot');return {gap:Math.round(f.getBoundingClientRect().top-b.getBoundingClientRect().bottom),cut:b.scrollHeight-b.clientHeight,foot:Math.round(f.getBoundingClientRect().bottom-innerHeight)};});
await page.setViewportSize({width:1000,height:650});await page.evaluate(()=>document.querySelector('.of-group ul').scrollIntoView({behavior:'instant'}));await page.waitForTimeout(300);
let s=await sheet();assert.ok(s.gap>=0&&s.foot<=0,JSON.stringify(s));
const notes=await page.evaluate(()=>document.querySelector('#of-notes').getBoundingClientRect().bottom<=document.querySelector('.of-foot').getBoundingClientRect().top);assert.ok(notes,'Notes sits clear of the footer');
await page.screenshot({path:shot('order-short.png')});
for(const sku of ['reta5','reta10','reta20','reta30','sema10','sema30']) await pick(sku).click();
s=await sheet();assert.ok(s.gap>=0&&s.foot<=0&&s.cut>0,JSON.stringify(s));
await page.screenshot({path:shot('order-short-full.png')});
await page.setViewportSize({width:1440,height:900});await page.locator('[data-of-clear]').click();await pick('klowc100').click();
// Product pages add the chosen size, once.
await go(page,'/products/retatrutide');
await page.locator('.buy .size').nth(2).click();
await page.locator('.buy [data-order]').click();await page.waitForTimeout(500);
const landed=await page.locator('.of-order').evaluate(f=>f.getBoundingClientRect().top);assert.ok(landed>=60&&landed<200,`the order is on screen: ${landed}`);
assert.deepEqual((await lines()).sort(),['KLOW-C (KLOW + Cartalax) 100 mg x1','Retatrutide 20 mg x1']);
assert.equal(await page.evaluate(()=>location.hash),'#/order');
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,true,'no sideways scroll');
// Widths: no sideways scroll, and the header stays on one line.
for(const width of [390,700,760,820,1000,1150]){
  await page.setViewportSize({width,height:850});await page.waitForTimeout(120);
  const m=await page.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,nav:[...document.querySelectorAll('.nav-links a')].filter(a=>a.offsetParent).map(a=>a.offsetHeight),tops:new Set([...document.querySelectorAll('.nav-links a')].filter(a=>a.offsetParent).map(a=>a.offsetTop)).size}));
  assert.ok(m.over<=0,`no sideways scroll at ${width}`);
  if(width>700) assert.ok(m.tops<=1&&Math.max(...m.nav)<=46,`header on one line at ${width}: ${JSON.stringify(m)}`);
}
// Phone: the bar leads to the order and steps aside there; targets are at least 44px tall.
const phone=await browser.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true});
const mobile=await phone.newPage();mobile.on('pageerror',e=>errors.push(e.message));
await mobile.goto(URL_);await mobile.waitForTimeout(400);await go(mobile,'/order');
await mobile.locator('.of-size[data-sku="reta10"] .of-pick').tap();await mobile.waitForTimeout(400);
assert.equal(await mobile.locator('.of-bar').evaluate(b=>!b.classList.contains('is-off')),true,'bar shows');
assert.equal(await mobile.locator('.of-bar .bb-name').textContent(),'1 item');
const small=await mobile.locator('.of-size button:visible, .of-lines button:visible').evaluateAll(b=>b.filter(x=>x.getBoundingClientRect().height<44||x.getBoundingClientRect().width<44).length);
assert.equal(small,0,'touch targets');
await mobile.screenshot({path:shot('order-phone.png')});
await mobile.locator('.of-bar .bb-add').tap();await mobile.waitForTimeout(2500);
const top=await mobile.locator('.of-order').evaluate(f=>f.getBoundingClientRect().top);assert.ok(top>=60&&top<200,`Review lands on the order: ${top}`);
assert.equal(await mobile.locator('.of-bar').evaluate(b=>b.classList.contains('is-off')),true,'bar steps aside');
await mobile.screenshot({path:shot('order-phone-form.png')});
assert.deepEqual(errors,[]);
console.log(JSON.stringify({result:'PASS',lots:lots.form.length,errors},null,2));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
