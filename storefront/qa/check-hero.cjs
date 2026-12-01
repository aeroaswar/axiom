// The homepage hero is one limestone scene: the Retatrutide photograph behind the headline, linking to its product, with
// the copy readable on it at every width. Still: no cursor, scroll or entrance motion, no overflow, clean route remount.
const {launch}=require('./browser.cjs');
const assert=require('node:assert/strict');
const URL=process.env.AXIOM_TEST_URL || 'http://127.0.0.1:8765/#/';
(async()=>{
const browser=await launch();
const errors=[];
const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));
await page.goto(URL);
await page.locator('.hero-photo').waitFor();await page.waitForTimeout(800);
assert.equal(await page.locator('.ed-hero').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(229, 220, 209)','light limestone hero');
assert.ok(await page.locator('.hero-photo').evaluate(i=>i.complete&&i.naturalWidth>2000),'the scene loads');
assert.ok((await page.locator('.hero-photo').getAttribute('alt')).includes('Retatrutide 5 mg'));
assert.equal(await page.locator('.hero-link').getAttribute('href'),'#/products/retatrutide');
assert.equal((await page.locator('.ed-facts strong').first().textContent()).trim(),'70');
await page.screenshot({path:'qa/latest/hero-desktop.png'});
// Still: the scene and copy hold their place under the cursor and while scrolling.
const place=()=>page.locator('.hero-photo,.ed-copy').evaluateAll(nodes=>{const h=document.querySelector('.ed-hero').getBoundingClientRect();return nodes.map(n=>{const r=n.getBoundingClientRect();return [Math.round(r.x-h.x),Math.round(r.y-h.y),Math.round(r.width)];});});
const before=await place();
const art=await page.locator('.hero-link').boundingBox();
await page.mouse.move(art.x+art.width*.8,art.y+art.height*.4);await page.waitForTimeout(700);
assert.deepEqual(await place(),before,'the scene ignores the cursor');
await page.evaluate(()=>scrollTo(0,320));await page.waitForTimeout(700);
assert.deepEqual(await place(),before,'the scene ignores scrolling');
assert.deepEqual(await page.locator('.hero-photo,.ed-copy,.hero-link').evaluateAll(n=>n.map(x=>getComputedStyle(x).animationName)),['none','none','none'],'no entrance motion');
await page.evaluate(()=>scrollTo(0,0));
// Copy clears the pen at every width, and controls are at least 44px tall.
for(const [w,h] of [[2560,1300],[1920,1080],[1440,900],[1280,800],[1024,900],[820,1100],[720,1000],[390,844]]){
  const p=await browser.newPage({viewport:{width:w,height:h}});await p.goto(URL);await p.locator('.hero-photo').waitFor();await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{const i=document.querySelector('.hero-photo'),b=i.getBoundingClientRect(),cs=getComputedStyle(i),k=Math.max(b.width/i.naturalWidth,b.height/i.naturalHeight);
    const px=parseFloat(cs.objectPosition)/100,x0=b.left+(b.width-i.naturalWidth*k)*px,y0=b.top+(b.height-i.naturalHeight*k)*parseFloat(cs.objectPosition.split(' ')[1])/100;
    // The pen's silhouette in the photograph: a band from its cap (1460,700) to its foot (2485,1380), 90px either side.
    const pen=Array.from({length:30},(_,n)=>({x:x0+(1500+n*32)*k,y:y0+(700+n*21)*k,r:95*k}));
    const texts=[...document.querySelectorAll('.ed-label,.ed-copy h1,.ed-description,.ed-actions a')].flatMap(e=>{const g=document.createRange();g.selectNodeContents(e);return [...g.getClientRects()];});
    const hit=texts.some(t=>pen.some(c=>c.x+c.r>t.left&&c.x-c.r<t.right&&c.y+c.r>t.top&&c.y-c.r<t.bottom));
    return {hit,small:[...document.querySelectorAll('.ed-hero a')].filter(a=>a.getBoundingClientRect().height<44).length,over:document.documentElement.scrollWidth>innerWidth,penRight:Math.round(pen[29].x+pen[29].r)<=innerWidth};});
  assert.deepEqual(r,{hit:false,small:0,over:false,penRight:true},`${w}px`);await p.close();
}
// Route remount and width.
await page.evaluate(()=>{location.hash='/products'});await page.locator('.hero-photo').waitFor({state:'detached'});
await page.evaluate(()=>{location.hash='/'});await page.locator('.hero-photo').waitFor();
assert.equal(await page.locator('.hero-photo').count(),1);
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});mobile.on('pageerror',e=>errors.push(e.message));
await mobile.goto(URL);await mobile.locator('.hero-photo').waitFor();await mobile.waitForTimeout(600);
await mobile.screenshot({path:'qa/latest/hero-mobile.png'});
assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
assert.deepEqual(errors,[]);
console.log(JSON.stringify({result:'PASS',lightHero:true,scene:true,still:true,routeRemount:true,mobile:true,noOverflow:true,errors},null,2));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
