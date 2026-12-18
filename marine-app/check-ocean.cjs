const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'msedge'})
try {
const p=await b.newPage({viewport:{width:390,height:844}})
p.setDefaultTimeout(6000)
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:5180')
const click=s=>p.locator(s).first().click()
const shot=async n=>{await p.waitForTimeout(250);await p.screenshot({path:'preview/'+n+'.png'});console.log(n,await p.evaluate(()=>document.querySelector('article')?.scrollWidth))}
await click('.enter');await shot('setup');await click('.place');await click('.primary');await shot('guide');await click('.guide button');await shot('home')
for(const i of [1,2,3,0]){await p.locator('nav button').nth(i).click();await shot('tab'+i)}
await click('.row');await shot('risk');await click('section button');await click('nav button')
await p.setViewportSize({width:320,height:640});await shot('small')
await click('.metrics button');await click('.location');await p.locator('.place').last().click();await p.fill('input','测试养殖场');await click('.primary');await shot('custom')
}finally{await b.close()}
})()
