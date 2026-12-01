// The website's WhatsApp order reads straight into the invoice builder: the real message from the order form, with every
// lot on it, becomes the right lines, prices and quantities; messy copies are read or reported, never guessed silently.
const {launch,go}=require('./browser.cjs');
const assert=require('node:assert/strict');
const path=require('path');
const SITE=process.env.AXIOM_TEST_URL || 'http://127.0.0.1:8765/#/';
const INVOICE='file://'+path.resolve(__dirname,'../../invoice/axiom-invoice-a4.html');
(async()=>{
const browser=await launch();
const errors=[];
const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
const opened=[];
await ctx.route('https://wa.me/**',r=>{opened.push(r.request().url());return r.fulfill({body:'ok'});});
const site=await ctx.newPage();site.on('pageerror',e=>errors.push(e.message));
await site.goto(SITE);await site.waitForTimeout(400);
await site.evaluate(()=>{const o={};window.__DATA.products.filter(p=>p.kind==='peptide').forEach((p,i)=>p.variants.forEach((v,j)=>o[v.sku]=1+(i+j)%4));localStorage['axiom-design-order']=JSON.stringify(o);});
await site.reload();await site.waitForTimeout(400);await go(site,'/order');
const want=await site.evaluate(()=>{const o=JSON.parse(localStorage['axiom-design-order']);return window.__DATA.products.filter(p=>p.kind==='peptide').flatMap(p=>p.variants.map(v=>({n:p.name+' '+v.dose,q:o[v.sku]})));});
await site.locator('#of-name').fill('Test Client');await site.locator('#of-phone').fill('+62 812 0000 0000');
await site.locator('#of-address').fill('Street 1\nCity 12345');await site.locator('#of-notes').fill('Courier after 3 x call');
await site.locator('#of-ruo').check();
await Promise.all([ctx.waitForEvent('page'),site.locator('.of-send').click()]);await site.waitForTimeout(300);
const text=new URL(opened[0]).searchParams.get('text');

const inv=await ctx.newPage();inv.on('pageerror',e=>errors.push(e.message));
await inv.goto(INVOICE);
const read=async t=>{await inv.locator('#wa-text').fill(t);await inv.locator('#wa-read').click();return inv.evaluate(()=>({items:S.items.map(x=>({n:x.n+' '+x.s,q:x.q,p:x.p,sel:x.sel})),client:S.client,report:document.querySelector('#of-report').innerText,err:document.querySelector('#of-report').className.includes('err'),warn:[...document.querySelectorAll('#of-report .warn')].map(x=>x.textContent),total:totals().sub}));};
const before=await inv.evaluate(()=>JSON.stringify(S));
let r=await read(text);
assert.deepEqual(r.items.map(({n,q})=>({n,q})),want,'every lot and quantity');
const prices=await inv.evaluate(()=>Object.fromEntries(CATALOG.flatMap(g=>g.i.map(x=>[x.n+' '+x.s,x.p]))));
r.items.forEach(i=>{assert.equal(i.p,prices[i.n],i.n);assert.ok(i.p>0);});
assert.equal(r.total,want.reduce((n,x)=>n+x.q*prices[x.n],0),'subtotal');
assert.deepEqual([r.client.name,r.client.phone,r.client.addr],['Test Client','+62 812 0000 0000','Street 1, City 12345']);
assert.deepEqual(r.warn,[]);assert.ok(r.report.includes('Courier after 3 x call'));
assert.equal(await inv.locator('#wa-text').inputValue(),'','the box clears');
await inv.locator('#of-undo').click();
assert.equal(await inv.evaluate(()=>JSON.stringify(S)),before,'undo restores the invoice');
// Copies lose the bold marks, the list numbers or gain chat stamps; all read the same.
const small='Hello AXIOM, I would like to order:\n\n1. *Retatrutide 10 mg × 2*\n2. *KLOW-C (KLOW + Cartalax) 100 mg × 1*\n3. *Adamax 1032 Da 10 mg × 3*\n\nName: *Budi*\nPhone: *0812*\nAddress: *Jl. Satu, Jakarta*\n\nI confirm this order is for research use only.';
const expect=[{n:'Retatrutide 10 mg',q:2},{n:'KLOW-C (KLOW + Cartalax) 100 mg',q:1},{n:'Adamax 1032 Da 10 mg',q:3}];
for(const t of [small,small.replace(/\*/g,''),small.replace(/\*|^\d\. /gm,''),small.replace(/×/g,'x').replace(/\n/g,'\r\n'),'[16:45, 1/12/2026] Budi: '+small+'\n[16:46, 1/12/2026] Budi: 5 thanks x 2']){
  r=await read(t);assert.deepEqual(r.items.map(({n,q})=>({n,q})),expect);assert.deepEqual(r.warn,[]);assert.equal(r.client.addr,'Jl. Satu, Jakarta');
}
// What can't be placed is flagged at Rp 0; what is missing is said.
r=await read('Hello AXIOM, I would like to order:\n1. Retatrutide 50 mg × 2\n2. Something Else 5 mg × 1\n3. Tirzepatide 30 mg\nName: Budi\nAddress: Line one\nLine two');
assert.deepEqual(r.items.map(i=>[i.n,i.q,i.p]),[['Retatrutide 50 mg',2,0],['Something Else 5 mg',1,0],['Tirzepatide 30 mg',1,prices['Tirzepatide 30 mg']]]);
assert.equal(r.client.addr,'Line one\nLine two');
for(const w of ['isn’t sold as 50 mg','isn’t in the catalogue','no quantity on','No phone in the message','research-use confirmation is missing']) assert.ok(r.warn.some(x=>x.includes(w)),w+' | '+r.warn.join(' | '));
// Device pages used to send one line, and such a message still reads; markup in a name is shown as text.
r=await read('Hello AXIOM, I would like to order Leg Compression System (660 + 850 nm - Pair).');
assert.deepEqual(r.items.map(i=>[i.n,i.q]),[['Red Light Leg Compression System unit',1]]);
assert.ok(!r.warn.some(w=>/research-use|quantity/.test(w)),r.warn.join());
r=await read(small.replace('*Budi*','<img src=x onerror=window.__x=1>'));
assert.equal(await inv.evaluate(()=>window.__x),undefined);
// Anything else is refused and changes nothing.
const s1=await inv.evaluate(()=>JSON.stringify(S));
r=await read('Hi, is Retatrutide in stock?');assert.ok(r.err);
assert.equal(await inv.evaluate(()=>JSON.stringify(S)),s1);
// Pasting reads at once.
await inv.evaluate(t=>{const b=document.querySelector('#wa-text');b.value=t;b.dispatchEvent(new Event('paste'));},small);await inv.waitForTimeout(100);
assert.equal(await inv.evaluate(()=>S.client.name),'Budi');
await inv.screenshot({path:path.join(__dirname,'latest','invoice-whatsapp.png')});
assert.deepEqual(errors,[]);
console.log(JSON.stringify({result:'PASS',lots:want.length},null,2));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
