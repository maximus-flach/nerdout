import {spawnSync} from 'node:child_process';
for(const args of [['node_modules/next/dist/bin/next','build','--webpack'],['scripts/flatten-segments.mjs']]){
 const result=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,NERDOUT_WEBPACK_BUILD:'1'}});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}
