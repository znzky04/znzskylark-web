// Run the isolated demo server with the platform's Python 3 launcher.
'use strict';
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const win=process.platform==='win32';
const args=[...(win?['-3']:[]),'-B',path.join(__dirname,'preview.py')];
const result=spawnSync(win?'py':'python3',args,{stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
