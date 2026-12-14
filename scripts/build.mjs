import { mkdirSync, copyFileSync } from 'node:fs';
const pages = 'index about contact services work studio pricing checkout portal tracking budget finder tools review faq insights policies maps seo optimise google meta manage web five chat social advice launch online promote'.split(' ');
mkdirSync('dist',{recursive:true});
for (const file of [...pages.map(p=>p+'.html'),'logo.svg','site.css','offers.js','site.js']) {
  copyFileSync(file,'dist/'+file);
}
