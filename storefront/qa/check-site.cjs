// The storefront: every lot, one page per compound, an order that stays, the exact WhatsApp message the invoice
// reads, old addresses, banned wording, and the calm rules (design.md).
const {launch}=require('./browser.cjs');
const assert=require('node:assert/strict'),path=require('path');
const URL_=process.env.AXIOM_TEST_URL||'http://127.0.0.1:8765/#/';
const BANNED=/\bRp\b|\bIDR\b|rupiah|Indones|Bahasa|\bWIB\b|basket|certificate|\bCoA\b|\bquotes?\b|account|subscri|\bprices?\b|sign in|checkout|apparel|\bmerch\b|\bshop\b|\bvials?\b|lyophili|reconstitut|once mixed|\bdevices?\b|red.light|leg compression|once a week|per week|\btwice\b|under the skin|into muscle|by mouth|half-life|appetite|weight[- ]loss|fat[- ]loss|side effects?|your body|\binjections?\b|wellness|human-performance/i;
const go=async(p,r)=>{await p.evaluate(h=>{location.hash=h;},r);await p.waitForTimeout(160);};
(async()=>{
const browser=await launch(),errors=[],ctx=await browser.newContext({viewport:{width:1440,height:900}}),opened=[];
await ctx.route('https://wa.me/**',r=>{opened.push(r.request().url());return r.fulfill({body:'ok'});});
const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto(URL_);await page.waitForTimeout(500);
const data=await page.evaluate(()=>window.AXIOM);
assert.deepEqual([data.compounds.length,data.compounds.flatMap(c=>c.lots).length,data.pathways.length],[70,88,9]);
assert.ok(!JSON.stringify(data).match(/price|available|cold"/),'no prices or stock in the browser');
// Every page: wording, dead links, photographs.
const bad={};
for(const r of ['/','/catalogue','/standard','/faq','/contact',...data.compounds.map(c=>'/catalogue/'+c.slug)]){
  await go(page,r);
  const {text,dead}=await page.evaluate(()=>({text:document.body.innerText,dead:[...document.querySelectorAll('a[href^="#/"]')].map(a=>a.getAttribute('href').slice(1).split('?')[0]).filter(h=>!/^\/(catalogue|standard|faq|contact)?$/.test(h)&&!window.AXIOM.compounds.some(c=>'/catalogue/'+c.slug===h)&&!window.AXIOM.pathways.some(c=>'/catalogue/'+c.slug===h))}));
  const m=text.match(BANNED);if(m)bad[r]=text.slice(Math.max(0,m.index-40),m.index+40).replace(/\s+/g,' ');if(dead.length)bad[r+' link']=dead[0];
}
assert.deepEqual(bad,{});
// One page holds what the two used to.
await go(page,'/catalogue/retatrutide');
for(const t of ['For in-vitro laboratory research only.','Not a medicine, food, cosmetic or supplement, and not for human or veterinary use.','Supplied as a ready solution in a sealed pen. Store refrigerated at 2–8 °C, protected from light. Do not freeze.','HPLC / MS','≥ 98%','Also in Metabolic','It is not usage guidance.']) assert.ok((await page.locator('main').innerText()).includes(t),t);
// Research Use Only: no compound page speaks to a person using it (route, half-life, cautions, summaries).
for(const t of ['Route','Half-life','Under the skin','appetite','your ','Evidence']) assert.ok(!(await page.locator('main').innerText()).includes(t),'retatrutide says '+t);
await go(page,'/catalogue/semax');assert.ok((await page.locator('main').innerText()).includes('sealed spray bottle'));assert.ok((await page.locator('.lots').innerText()).includes('Nasal spray'));
// Photographs load, the hero scene among them.
await go(page,'/');await page.waitForTimeout(500);assert.ok(await page.locator('.scene>img').evaluate(i=>i.naturalWidth>2000));await go(page,'/catalogue/mots-c');await page.waitForTimeout(400);assert.ok(await page.locator('.top figure img').evaluate(i=>i.naturalWidth>=640));
// Catalogue: every lot once, chosen without anything moving, kept across pages and reloads.
await go(page,'/catalogue');
assert.deepEqual((await page.locator('.size').evaluateAll(e=>e.map(x=>x.dataset.sku))).sort(),data.compounds.flatMap(c=>c.lots.map(l=>l[0])).sort());
const boxes=()=>page.locator('.path[data-path=metabolic] .size').evaluateAll(e=>e.map(x=>{const b=x.getBoundingClientRect();return [b.x,b.y,b.width].map(Math.round).join();}));
const was=await boxes();await page.locator('#main [data-sku=reta10] .pick').click();await page.locator('[data-sku=klowc100] .pick').click();await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(200);
assert.deepEqual(await boxes(),was,'nothing moves when a size is chosen');
assert.equal(await page.locator('[data-in=metabolic]').textContent(),'1 chosen');
assert.equal(await page.locator('.basket [data-basket-count]').textContent(),'2 items');
await go(page,'/standard');assert.ok(await page.locator('.basket').isVisible(),'the order stays on every page');
await page.reload();await page.waitForTimeout(400);assert.equal(await page.locator('[data-count]').textContent(),'2');
await go(page,'/catalogue/retatrutide');await page.locator('#main [data-sku=reta10] [data-step="1"]').click();await page.locator('#main [data-sku=reta10] [data-step="1"]').click();
assert.equal(await page.locator('#main [data-sku=reta10] .pick b').textContent(),'× 3');
await page.locator('#main [data-sku=reta5] .pick').click();await page.locator('#main [data-sku=reta5] [data-step="-1"]').click();assert.equal(await page.evaluate(()=>document.activeElement.className),'pick','focus stays');
// Search as you type; the address keeps it; Back returns to it. "Nothing matches" offers the way out.
await go(page,'/catalogue');await page.locator('#q').pressSequentially('klow',{delay:15});await page.waitForTimeout(200);
assert.deepEqual(await page.locator('.row:visible h3').allTextContents(),['KLOW (BPC+TB+GHK+KPV)','KLOW-C (KLOW + Cartalax)']);assert.ok(page.url().endsWith('q=klow'));
await page.locator('.row:visible h3 a').first().click();await page.waitForTimeout(300);await page.goBack();await page.waitForTimeout(400);
assert.equal(await page.locator('.row:visible').count(),2,'Back keeps the search');
await page.locator('#q').fill('zzz');assert.equal(await page.locator('.none h2').textContent(),'Nothing matches “zzz”.');await page.locator('[data-all]').click();assert.equal(await page.locator('.row:visible').count(),70);
await page.evaluate(()=>scrollTo(0,2400));await page.waitForTimeout(250);const at=await page.evaluate(()=>scrollY);
await page.locator('.row h3 a').nth(30).evaluate(a=>a.click());await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>scrollY),0);await page.goBack();await page.waitForTimeout(400);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-at)<80,'Back returns to the same place');
await page.locator('.jump a').nth(3).click();await page.waitForTimeout(900);assert.ok(await page.locator('#p-neuro h2').evaluate(e=>{const t=e.getBoundingClientRect().top;return t>100&&t<420;}),'a pathway link lands on its pathway');
assert.equal(await page.locator('.jump [aria-current]').textContent(),'Neuro');
// The photograph beside a pathway follows the pointer and the keyboard.
await page.locator('.row[data-slug=dihexa] h3 a').focus();await page.waitForTimeout(900);assert.ok((await page.locator('#p-neuro .look img').last().getAttribute('alt')).startsWith('Dihexa'));
// The order: what is missing is said, then the exact message goes to WhatsApp, and details are stored nowhere.
await page.locator('.order-open').click();await page.locator('#order .wide').click();
for(const k of ['name','phone','address','area','city','postal'])assert.equal(await page.locator('#err-'+k).textContent(),'Required');await page.locator('#f-phone').fill('abc');assert.equal(await page.locator('#err-phone').textContent(),'Enter a valid phone number.');assert.equal(await page.locator('#err-ruo').textContent(),'Confirm the request is for research use only.');assert.equal(opened.length,0);
await page.locator('#f-name').fill('Test Client');await page.locator('#f-phone').fill('+62 812 0000 0000');await page.locator('#f-address').fill('Line one\nLine two');await page.locator('#f-detail').fill('Blok A');await page.locator('#f-area').fill('Kebayoran Baru');await page.locator('#f-city').fill('Jakarta Selatan');await page.locator('#f-postal').fill('121');assert.equal(await page.locator('#err-postal').textContent(),'Enter a 5-digit postcode.');await page.locator('#f-postal').fill('12a 1104');assert.equal(await page.locator('#f-postal').inputValue(),'12110','the postcode keeps five digits');await page.locator('#f-notes').fill('Courier after 3 x call');await page.locator('#f-ruo').check();
const [chat]=await Promise.all([ctx.waitForEvent('page'),page.locator('#order .wide').click()]);await chat.waitForLoadState();
const url=new URL(opened[0]);assert.equal(url.pathname,'/628128573396');const text=url.searchParams.get('text');
assert.equal(text,['Hello AXIOM, I would like to order:','','1. *Retatrutide 10 mg × 3*','2. *KLOW-C (KLOW + Cartalax) 100 mg × 1*','','Name: *Test Client*','Phone: *+62 812 0000 0000*','Address: *Line one, Line two, Blok A, Kebayoran Baru, Jakarta Selatan 12110*','Notes: *Courier after 3 x call*','','I confirm this order is for research use only.'].join('\n'));
assert.ok(!/Test Client|Line one/.test(await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}))),'details are not stored');
await chat.close();await page.keyboard.press('Escape');assert.equal(await page.locator('#order').evaluate(d=>d.open),false);
assert.equal(await page.evaluate(()=>document.activeElement.className),'order-open','focus returns');
// Every lot, read by the invoice builder at the price list's prices.
await page.evaluate(()=>{const o={};window.AXIOM.compounds.forEach((c,i)=>c.lots.forEach((l,j)=>o[l[0]]=1+(i+j)%4));localStorage['axiom-design-order']=JSON.stringify(o);});await page.reload();await page.waitForTimeout(400);
const want=await page.evaluate(()=>{const o=JSON.parse(localStorage['axiom-design-order']);return window.AXIOM.compounds.flatMap(c=>c.lots.map(l=>({n:c.name+' '+l[1],q:o[l[0]]})));});
await page.locator('.order-open').click();await page.locator('#f-name').fill('Budi');await page.locator('#f-phone').fill('0812 1111 2222');await page.locator('#f-address').fill('Jalan Satu 1');await page.locator('#f-area').fill('Menteng');await page.locator('#f-city').fill('Jakarta Pusat');await page.locator('#f-postal').fill('10310');await page.locator('#f-ruo').check();opened.length=0;
await Promise.all([ctx.waitForEvent('page'),page.locator('#order .wide').click()]);await page.waitForTimeout(300);
const inv=await ctx.newPage();await inv.goto('file://'+path.resolve(__dirname,'../../invoice/axiom-invoice-a4.html'));await inv.locator('#wa-text').fill(new URL(opened[0]).searchParams.get('text'));await inv.locator('#wa-read').click();
const got=await inv.evaluate(()=>({i:S.items.map(x=>({n:x.n+' '+x.s,q:x.q})),zero:S.items.filter(x=>!(x.p>0)).length,warn:[...document.querySelectorAll('#of-report .warn')].map(x=>x.textContent)}));
assert.deepEqual(got.i,want);assert.equal(got.zero,0);await inv.close();
await page.locator('[data-clear]').click();assert.equal(await page.locator('.lines li').count(),0);await page.keyboard.press('Escape');
// Addresses from the earlier site.
for(const [a,b] of [['/products/retatrutide','#/catalogue/retatrutide'],['/compounds/metabolic/mots-c','#/catalogue/mots-c'],['/compounds/neuro','#/catalogue/neuro'],['/products','#/catalogue'],['/products?pathway=immune','#/catalogue/immune'],['/compounds','#/catalogue'],['/coas','#/'],['/products/red-light-therapy-mask','#/']]){await go(page,a);assert.equal(await page.evaluate(()=>location.hash),b,a);}
await go(page,'/order?add=tirz30');await page.waitForTimeout(200);assert.ok(await page.locator('#order').evaluate(d=>d.open));assert.equal(await page.locator('.lines li a').textContent(),'Tirzepatide 30 mg');await page.keyboard.press('Escape');
// The calm rules on every view and width.
const broken={};
for(const [w,h,m] of [[2560,1300,0],[1440,900,0],[1024,800,0],[820,1100,0],[390,844,1],[360,700,1]]){
  const c=await browser.newContext({viewport:{width:w,height:h},isMobile:!!m,hasTouch:!!m}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(URL_);await p.waitForTimeout(400);
  for(const r of ['/','/catalogue','/catalogue/retatrutide','/catalogue/semax','/standard','/faq','/contact','order']){
    if(r==='order'){await go(p,'/catalogue');await p.locator('.size .pick').first().click();await p.locator('.order-open').click();await p.waitForTimeout(200);}else await go(p,r);
    const f=await p.evaluate(()=>{const out=[],vis=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>1&&b.height>1&&s.visibility!=='hidden'&&!e.closest('[hidden]')};const dlg=document.querySelector('dialog[open]');
      const all=[...(dlg||document.body).querySelectorAll('*')].filter(vis);
      all.filter(e=>e.matches('a,button,input:not([type=checkbox]),textarea')&&!e.matches('.skip')&&getComputedStyle(e).display!=='inline'&&!e.closest('h3')).forEach(e=>{const k=e.getBoundingClientRect();if(k.height<43.5||k.width<24)out.push('target '+Math.round(k.width)+'x'+Math.round(k.height)+' '+(e.className||e.tagName)+' '+e.textContent.trim().slice(0,16));});
      const rgb=c=>c.match(/[\d.]+/g).map(Number),lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
      all.filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!e.closest('.scene,.stone,.sr')).forEach(e=>{const s=getComputedStyle(e),c=rgb(s.color),z=parseFloat(s.fontSize);if(z<12)out.push('size '+z);if(![400,500,600].includes(+s.fontWeight))out.push('weight '+s.fontWeight+' '+e.tagName);if(!/^Inter/.test(s.fontFamily))out.push('face '+s.fontFamily);if(s.textTransform!=='none')out.push('capitals');let q=e,bg=null;while(q&&!bg){const v=getComputedStyle(q).backgroundColor;if(v.startsWith('rgb(')||/, (0\.9\d*|1)\)$/.test(v))bg=rgb(v);else if(v.startsWith('color('))bg=[239,238,232];q=q.parentElement;}if(bg){const a=lum(c),b=lum(bg),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<(z>=24?3:4.5))out.push('contrast '+k.toFixed(1)+' '+e.textContent.trim().slice(0,18));}});
      if(document.documentElement.scrollWidth>innerWidth)out.push('sideways '+document.documentElement.scrollWidth);
      return [...new Set(out)].slice(0,6);});
    if(f.length)broken[w+' '+r]=f;
  }
  // The first thing to act on is on the first screen.
  await p.keyboard.press('Escape');for(const [r,s] of [['/','.hero .btn'],['/catalogue','.size .pick'],['/contact','main .btn']]){await go(p,r);const y=await p.locator(s).first().evaluate(e=>e.getBoundingClientRect().bottom);if(y>h&&w>=390)broken[w+' first '+r]=Math.round(y);}
  if(w>700){await go(p,'/catalogue/retatrutide');const y=await p.locator('.lots .size').first().evaluate(e=>e.getBoundingClientRect().bottom);if(y>h)broken[w+' first size']=Math.round(y);}
  await c.close();
}
assert.deepEqual(broken,{});
// Twice the text size, and reduced motion.
const big=await browser.newPage({viewport:{width:390,height:844}});await big.goto(URL_);await big.addStyleTag({content:'html{font-size:200%!important}'});for(const r of ['/','/catalogue','/catalogue/retatrutide','/contact']){await go(big,r);assert.ok(await big.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'200% '+r);}
assert.deepEqual(errors,[]);console.log(JSON.stringify({result:'PASS',compounds:70,lots:88},null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
