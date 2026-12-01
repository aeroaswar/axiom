// Shared browser setup for the QA scripts. Playwright resolves from the project first (the repository's
// @playwright/test in CI), then a global install, then AXIOM_PLAYWRIGHT or this Mac's bundled copy.
const candidates=['@playwright/test','playwright',process.env.AXIOM_PLAYWRIGHT,
  '/Users/aeroaswar/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'].filter(Boolean);
let chromium;
for(const candidate of candidates){try{({chromium}=require(candidate));break;}catch(e){}}
if(!chromium) throw new Error('Playwright not found: run `pnpm install` at the repository root, or set AXIOM_PLAYWRIGHT to a playwright package.');
// Playwright's own Chromium when installed (CI), otherwise the installed Chrome. AXIOM_BROWSER_CHANNEL forces one.
async function launch(){
  const channel=process.env.AXIOM_BROWSER_CHANNEL;
  if(channel) return chromium.launch({headless:true,channel});
  try{return await chromium.launch({headless:true});}catch(e){return chromium.launch({headless:true,channel:'chrome'});}
}
// Screenshots from the checks land in qa/latest/ (git-ignored), never over committed files.
require('fs').mkdirSync(require('path').join(__dirname,'latest'),{recursive:true});
module.exports={launch};
