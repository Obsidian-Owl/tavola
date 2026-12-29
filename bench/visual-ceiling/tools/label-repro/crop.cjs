const { chromium } = require("playwright"); const fs=require("fs"); const {pathToFileURL}=require("url");
const [viewer, doc, out] = process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:500}});await p.goto(pathToFileURL(viewer).href);
await p.getByLabel("Open a file").setInputFiles({name:"doc.tavola.md",mimeType:"text/markdown",buffer:fs.readFileSync(doc)});
await p.waitForTimeout(1500);const l=p.locator(".tav-container-label").first();console.log(await l.evaluate(e=>{const s=getComputedStyle(e);return [s.display,s.visibility,s.color,s.fontSize,s.height,e.getBoundingClientRect().height].join(' ')}));await p.screenshot({path:out});await b.close();})();
