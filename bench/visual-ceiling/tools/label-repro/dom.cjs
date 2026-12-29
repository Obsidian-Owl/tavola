const { chromium } = require("playwright"); const fs=require("fs"); const {pathToFileURL}=require("url");
const [viewer, doc] = process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto(pathToFileURL(viewer).href);
await p.getByLabel("Open a file").setInputFiles({name:"doc.tavola.md",mimeType:"text/markdown",buffer:fs.readFileSync(doc)});
await p.waitForTimeout(1500);console.log(await p.evaluate(()=>{const a=document.querySelector("article.tav-doc");return a?a.outerHTML:document.body.innerText.slice(0,800)}));await b.close();})();
