const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const prefix = '/portfolio-3d';
const root = path.resolve('out');
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.txt':'text/plain'};
const server = http.createServer((req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(!pathname.startsWith(prefix+'/')){res.writeHead(404);return res.end()}
  let file = path.resolve(root,'.'+decodeURIComponent(pathname.slice(prefix.length)));
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
(async()=>{
  let browser;
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port+prefix+'/';
    browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const errors=[],missing=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1:'))missing.push(r.status()+' '+r.url())});
    assert.equal((await page.goto(base)).status(),200);
    await page.locator('h1').waitFor();
    assert.ok((await page.locator('h1').innerText()).includes('I build the AI'));
    const panels=page.locator('[data-project-slug]');
    assert.equal(await panels.count(),6);
    const hrefs=await panels.locator('a[href^="/portfolio-3d/work/"]').evaluateAll(links=>links.map(l=>l.getAttribute('href')));
    assert.equal(hrefs.length,6);
    for(const href of hrefs){
      const response=await page.request.get(new URL(href,base).href);
      assert.equal(response.status(),200,'Project route '+href);
    }
    await panels.first().locator('a[href^="/portfolio-3d/work/"]').click();
    await page.waitForURL('**/portfolio-3d/work/**');
    assert.ok(await page.locator('h1').isVisible());
    await page.getByRole('link',{name:'back to work.log',exact:false}).click();
    await page.waitForURL('**/portfolio-3d/#work');
    await page.setViewportSize({width:390,height:844});
    await page.goto(base);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile overflow');
    assert.deepEqual(errors,[],'Browser errors');
    assert.deepEqual(missing,[],'Missing static assets');
    const animated=await browser.newPage({viewport:{width:1280,height:800}});
    const animatedErrors=[];
    animated.on('pageerror',e=>animatedErrors.push(String(e)));
    await animated.goto(base);
    await animated.locator('#hero canvas').waitFor({timeout:30000,state:'visible'});
    assert.deepEqual(animatedErrors,[],'3D browser errors');
    console.log('PASS: GitHub Pages subpath, six project routes, navigation, mobile layout and 3D canvas');
  }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
