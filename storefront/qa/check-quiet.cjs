// The Quiet rules (design.md, app-genre's cheap test): 44px targets, readable contrast, one scale and one face, bronze only
// on what can be acted on, numbers only on pathways, no motion but the press, and designed empty, error and loading states.
const {launch,go}=require('./browser.cjs');
const assert=require('node:assert/strict');
const URL=process.env.AXIOM_TEST_URL || 'http://127.0.0.1:8765/#/';
const ROUTES=['/','/products','/products/retatrutide','/compounds','/compounds/metabolic','/compounds/metabolic/retatrutide','/order','/standard','/faq','/contact','/products?q=zzzz','/products?saved=1'];
(async()=>{
const browser=await launch(),errors=[],bad={};
for(const [name,opt] of [['desktop',{viewport:{width:1440,height:900}}],['phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
  const ctx=await browser.newContext(opt);const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(URL);await page.waitForTimeout(500);
  for(const r of ROUTES){
    await go(page,r);await page.waitForTimeout(250);
    const found=await page.evaluate(phone=>{
      const out=[],vis=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>1&&b.height>1&&s.visibility!=='hidden'&&!e.closest('[hidden]')};
      const all=[...document.querySelectorAll('body *')].filter(vis);
      // Targets: 44px, footer links 32px with a mouse. Links inside a sentence are text.
      all.filter(e=>e.matches('a,button,input:not([type=checkbox]):not([type=hidden]),select,summary,textarea')&&getComputedStyle(e).display!=='inline'&&!e.matches('.skip,.sr-only')&&!(e.matches('.search button')&&getComputedStyle(e).clipPath!=='none')).forEach(e=>{
        const h=e.getBoundingClientRect().height,min=e.closest('.site-foot li')&&!phone?32:44;if(h<min-.6) out.push('target '+Math.round(h)+' '+(e.className||e.tagName)+' '+e.textContent.trim().slice(0,20));});
      const rgb=c=>c.match(/[\d.]+/g).map(Number),lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
      const texts=all.filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)>0);
      texts.forEach(e=>{const s=getComputedStyle(e),c=rgb(s.color),size=parseFloat(s.fontSize);
        // Contrast on the nearest solid ground (copy on the hero photograph is measured separately, in pixels).
        let p=e,bg=null,photo=false;while(p){const b=getComputedStyle(p),v=rgb(b.backgroundColor);if(v[3]===undefined||v[3]>.94){bg=v;break;}if(p.matches('.hero-scene,.ed-close,.stone-page-end,.stone-manifesto,.page-hero'))photo=true;p=p.parentElement;}
        if(bg&&!photo){const a=lum(c),b=lum(bg),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);const large=size>=24||(size>=18.6&&+s.fontWeight>=700);if((c[3]===undefined||c[3]>0)&&k<(large?3:4.5)) out.push('contrast '+k.toFixed(1)+' '+(e.className||e.tagName)+' '+e.textContent.trim().slice(0,24));}
        if(Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3))>45&&!e.closest('a,button,label,summary')) out.push('bronze '+(e.className||e.tagName)+' '+e.textContent.trim().slice(0,20));
        if(!/^Inter/.test(s.fontFamily)) out.push('face '+s.fontFamily);
        if(![400,500,600,700].includes(+s.fontWeight)) out.push('weight '+s.fontWeight);});
      all.filter(e=>getComputedStyle(e).animationName!=='none').forEach(e=>out.push('animation '+e.className));
      all.filter(e=>getComputedStyle(e).backdropFilter!=='none'&&!e.matches('.site-nav')).forEach(e=>out.push('glass '+e.className));
      document.querySelectorAll('#main .idx,#main summary .no,#main .hd .no,#main .pcard .no,#main .prow[href^="#/compounds/"][href*="/"]:not([href*="pathway"]) .no').forEach(e=>{const a=e.closest('.prow');if(!a||a.getAttribute('href').split('/').length>3) out.push('number '+e.textContent);});
      if(document.documentElement.scrollWidth>innerWidth) out.push('sideways scroll');
      return [...new Set(out)].slice(0,8);
    },name==='phone');
    if(found.length) bad[name+' '+r]=found;
  }
  // Twice the text size: nothing is pushed sideways.
  await page.addStyleTag({content:'html{font-size:200%!important}'});
  for(const r of ['/','/products/retatrutide','/order','/faq']){await go(page,r);await page.waitForTimeout(200);const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(over>0) bad[name+' 200% '+r]=over;}
  await ctx.close();
}
assert.deepEqual(bad,{},'Quiet rules');
const page=await browser.newPage({viewport:{width:1280,height:900}});page.on('pageerror',e=>errors.push(e.message));
await page.goto(URL);await page.waitForTimeout(400);
// Empty states: one sentence, one action that works.
await go(page,'/products?saved=1');assert.equal(await page.locator('.state h2').textContent(),'Nothing saved yet.');
await page.locator('.state .btn').click();await page.waitForTimeout(300);assert.equal(await page.locator('.pcard:visible').count(),24,'the full catalogue again, 24 at a time');
await go(page,'/products?q=zzzz');assert.equal(await page.locator('.state h2').textContent(),'Nothing matches “zzzz”.');
// Calm: no capitals on controls or labels, no promotion where people choose, and Back returns to the same place.
for(const r of ['/','/products','/order','/products/retatrutide']){await go(page,r);await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.site-nav a,.btn,.chip,.tlink,.kicker,.crumbs,dt,.ed-label')].filter(e=>e.offsetParent&&getComputedStyle(e).textTransform==='uppercase').map(e=>e.textContent.trim().slice(0,20))),[],'capitals on '+r);
  assert.equal(await page.locator('.stone-page-end').count(),0,'no closing band on '+r);}
await go(page,'/products');await page.evaluate(()=>scrollTo(0,700));await page.waitForTimeout(250);
await page.locator('.pcard a.lk').nth(12).click();await page.waitForTimeout(500);assert.equal(await page.evaluate(()=>scrollY),0,'a new page starts at the top');
await page.goBack();await page.waitForTimeout(500);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-700)<60,'Back returns to the same place');
// One light: no dark ground behind the header, the closing bands or the footer.
for(const r of ['/','/faq']){await go(page,r);await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(()=>['.ribbon','.site-nav','.site-foot','.ed-close','.stone-page-end'].filter(s=>{const e=document.querySelector(s);if(!e)return false;const c=getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number);return c[0]<200||c[3]===0;})),[],'light throughout '+r);}
// The catalogue filters as you type, keeps the search in the address, and clears back to everything.
await go(page,'/products');await page.waitForTimeout(200);
await page.locator('#shop-q').pressSequentially('klow',{delay:30});await page.waitForTimeout(400);
assert.deepEqual(await page.locator('.pcard .nm').allTextContents(),['KLOW (BPC+TB+GHK+KPV)','KLOW-C (KLOW + Cartalax)']);
assert.equal(await page.locator('#shop-q').evaluate(e=>e===document.activeElement&&e.value==='klow'),true,'typing is not interrupted');
assert.ok(page.url().includes('q=klow'));assert.ok(await page.locator('.pcard img').first().evaluate(i=>i.naturalWidth>300),'photographs are there');
await page.locator('#shop-q').fill('');await page.waitForTimeout(400);assert.equal(await page.locator('.pcard').count(),24);
await page.locator('#shop-q').fill('zzz');await page.waitForTimeout(400);await page.locator('.state .btn').click();await page.waitForTimeout(300);assert.equal(await page.locator('.pcard').count(),24);
assert.equal(await page.locator('.pcard .cls').first().isVisible(),true,'cards say what the compound is');
// What is in the order is said on its card and on its page.
await go(page,'/order?add=reta10');await page.waitForTimeout(300);await go(page,'/products');await page.waitForTimeout(300);
assert.equal(await page.locator('.pcard[data-compound=retatrutide] .in-order').textContent(),'In your order');
await go(page,'/products/retatrutide');await page.waitForTimeout(300);
assert.ok((await page.locator('.in-order-line').textContent()).startsWith('In your order: 10 mg × 1.'));
// The product page is one view: photograph, name, what it is, sizes and the order button, without scrolling.
await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(200);
assert.deepEqual(await page.evaluate(()=>['.prod-fig img','.prod h1','.prod-sum','.sizes','.buy-foot .btn'].filter(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top<0||r.bottom>innerHeight;})),[],'in one view');
assert.equal(await page.locator('.prod-tabs').count(),0);
assert.deepEqual((await page.locator('#about dt').allTextContents()).slice(0,5),['Name','Compound class','Evidence','Half-life','Route']);
await page.evaluate(()=>localStorage.removeItem('axiom-design-order'));await page.setViewportSize({width:1280,height:900});
// Save waits for the pointer with a mouse and is always there on touch.
const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await touch.goto(URL);await go(touch,'/products');await touch.waitForTimeout(400);
assert.equal(await touch.locator('.pcard .save').first().evaluate(e=>getComputedStyle(e).opacity),'1');await touch.close();
// Press feedback, and none of it as movement when motion is reduced.
await go(page,'/');const btn=page.locator('.ed-actions .btn');const box=await btn.boundingBox();
await page.mouse.move(box.x+20,box.y+20);await page.mouse.down();await page.waitForTimeout(200);
assert.notEqual(await btn.evaluate(b=>getComputedStyle(b).transform),'none','pressed');await page.mouse.move(5,5);await page.mouse.up();
await page.emulateMedia({reducedMotion:'reduce'});await page.mouse.move(box.x+20,box.y+20);await page.mouse.down();await page.waitForTimeout(200);
assert.equal(await btn.evaluate(b=>getComputedStyle(b).transform),'none','reduced motion');await page.mouse.move(5,5);await page.mouse.up();
// A page that fails to load says so, keeps the order, and can be tried again. (The standalone file carries every page.)
if(URL.startsWith('http')){
  await page.route('**/pages/contact.js*',r=>r.abort());await page.evaluate(()=>location.hash='/contact');await page.locator('.state').waitFor();
  assert.equal(await page.locator('.state h1').textContent(),'This page did not load.');
  await page.unroute('**/pages/contact.js*');await page.locator('.state button').click();await page.locator('#main .dl').first().waitFor();
}
assert.deepEqual(errors,[]);
console.log(JSON.stringify({result:'PASS',routes:ROUTES.length},null,2));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
