// The storefront is a showcase: every route shows the catalogue and the compound guide in English, with no price,
// basket, certificate, account, subscription or Indonesia wording, and every way to order opens the order
// form with the chosen size, which ends in one WhatsApp message (check-order.cjs).
const {launch,go,routes}=require('./browser.cjs');
const assert=require('node:assert/strict');
const URL=process.env.AXIOM_TEST_URL || 'http://127.0.0.1:8765/#/';
const BANNED=/\bRp\b|\bIDR\b|rupiah|Indones|Bahasa|Jabodetabek|\bWIB\b|basket|certificate|\bCoA\b|\bquotes?\b|account|subscri|\bprices?\b|price list|sign in|checkout|apparel|\bmerch\b|\bshop\b|\bvials?\b|lyophili|reconstitut|once mixed|\bdevices?\b|red.light|leg compression/i;
const REMOVED=/^#\/(coas|how-to-read-a-coa|price-list|request|sign-in|account|console|process|terms|privacy|legal|merch)(\/|\?|$)/;
const message=href=>decodeURIComponent(new URL_(href).searchParams.get('text')||'');
const URL_=globalThis.URL;
(async()=>{
const browser=await launch();
const errors=[],found={};
const desktop=await browser.newContext({viewport:{width:1440,height:900}});
const page=await desktop.newPage();page.on('pageerror',e=>errors.push(e.message));
await page.goto(URL);await page.waitForTimeout(500);
assert.equal(await page.evaluate(()=>document.documentElement.lang),'en','page language');
assert.equal(await page.locator('[data-lang], .nav-lang').count(),0,'no language switch');
assert.equal(await page.locator('.site-nav a[href="#/request"], .site-nav a[href="#/account"]').count(),0,'no basket or account in the header');
// Every route: no banned wording on screen (header and footer included) and no link to a removed page.
const all=await routes(page);
for(const r of all){
  await go(page,r);await page.waitForTimeout(60);
  const {text,links}=await page.evaluate(()=>({text:document.body.innerText,links:[...document.querySelectorAll('a[href^="#/"]')].map(a=>a.getAttribute('href'))}));
  const hit=text.match(BANNED);if(hit) found[r]=text.slice(Math.max(0,hit.index-60),hit.index+60).replace(/\s+/g,' ');
  const dead=links.find(h=>REMOVED.test(h));if(dead) found[r+' link']=dead;
}
assert.deepEqual(found,{},'banned wording or dead links');
// A removed route opens the homepage rather than a stale page.
await go(page,'/coas');await page.waitForTimeout(100);
assert.equal(await page.evaluate(()=>document.querySelector('#main').dataset.view),'home','removed routes fall back to home');
// Product page: the order button opens the order form with the chosen size.
await go(page,'/products/retatrutide');
const order=page.locator('.buy [data-order]');
assert.equal(await order.getAttribute('href'),'#/order?add=reta5');
assert.equal(await order.evaluate(a=>a.target),'','the order form opens in place');
await page.locator('.buy .size').nth(2).click();
assert.equal(await order.getAttribute('href'),'#/order?add=reta20');
assert.equal(await order.evaluate(a=>getComputedStyle(a).fontWeight),'700','bold order button');
const facts=await page.locator('.prod-sec#about .dl dt').allTextContents();
assert.ok(!facts.includes('Verification')&&!facts.includes('Cold chain'),'no verification or cold chain rows');
assert.equal(await page.locator('.buy .order-note').textContent(),'Pen');
assert.ok((await page.locator('#handling').innerText()).includes('Supplied as a ready solution in a sealed pen. Keep it in the fridge, 2–8 °C.'),'handling for a ready pen');
assert.ok((await page.locator('#about').innerText()).includes('Supplied as a pen, HPLC/MS verified per lot.'),'supplied as a pen');
assert.equal(await page.locator('.buy [type=submit], .buy .qty, .buy .opts').count(),0,'no basket controls');
// Compounds only: a device link opens the homepage, and nothing in the catalogue is a device.
await go(page,'/products/red-light-therapy-mask');await page.waitForTimeout(100);
assert.equal(await page.evaluate(()=>document.querySelector('#main').dataset.view),'home','device pages are gone');
assert.ok(await page.evaluate(()=>window.__DATA.products.every(p=>p.kind==='peptide')&&window.__DATA.pathways.every(w=>w.kind==='peptide')),'compounds only');
// Counts say what the catalogue holds (the build holds it to the price list).
const n=await page.evaluate(()=>({products:window.__DATA.products.length,lots:window.__DATA.products.reduce((t,p)=>t+p.variants.length,0)}));
assert.deepEqual(n,{products:70,lots:88});
assert.equal(await page.locator('.ed-facts strong').first().textContent(),'70');
await go(page,'/compounds');
assert.ok((await page.locator('.page-hero').innerText()).toLowerCase().includes('70 compounds · 88 lots'));
assert.deepEqual(await page.locator('dl.dl dd').allTextContents(),['70','88','9']);
// Cards open their product page; compound guide lots open the order form by dose, and Ask on WhatsApp names the compound.
await go(page,'/products');
assert.equal(await page.locator('.pcard .add a').first().getAttribute('href'),'#/products/retatrutide');
assert.equal(await page.locator('.pcard .add form').count(),0,'cards carry no basket form');
assert.equal(await page.locator('.pcard[data-compound="retatrutide"] .pr').first().textContent(),'6 sizes','cards state their sizes');
await go(page,'/');
assert.equal(await page.locator('.ed-products .pcard .add a').first().getAttribute('href'),'#/products/retatrutide');
await go(page,'/compounds/metabolic/retatrutide');
const lots=await page.locator('.doses-tbl a').evaluateAll(a=>a.map(x=>x.getAttribute('href')));
assert.deepEqual([...new Set(await page.locator('.doses-tbl td:nth-child(2)').allTextContents())],['Pen']);
assert.deepEqual(lots,['5','10','20','30','40','60'].map(d=>`#/order?add=reta${d}`));
assert.equal(message(await page.locator('a[href*="text="]').first().getAttribute('href')),'Hello AXIOM, I would like to order Retatrutide.');
// Phone: the order bar mirrors the box's link once the box is out of view.
const phone=await browser.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true});
const mobile=await phone.newPage();mobile.on('pageerror',e=>errors.push(e.message));
await mobile.goto(URL);await mobile.waitForTimeout(400);
await go(mobile,'/products/retatrutide');await mobile.waitForTimeout(300);
await mobile.locator('.buy .size').nth(1).click();
await mobile.evaluate(()=>document.querySelector('.prod-body').scrollIntoView());await mobile.waitForTimeout(500);
const bar=await mobile.evaluate(()=>{const b=document.querySelector('.buy-bar');return {on:!b.classList.contains('is-off'),size:b.querySelector('.bb-size').textContent,href:b.querySelector('.bb-add').href,box:document.querySelector('.buy [data-order]').href};});
assert.ok(bar.on,'order bar shows once the box scrolls away');
assert.equal(bar.size,'10 mg');assert.equal(bar.href,bar.box);assert.ok(bar.href.endsWith('#/order?add=reta10'));
await mobile.screenshot({path:require('path').join(__dirname,'latest','showcase-phone-bar.png')});
assert.deepEqual(errors,[]);
console.log(JSON.stringify({result:'PASS',routes:all.length,orderBar:bar.size,errors},null,2));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
