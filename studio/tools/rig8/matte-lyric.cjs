// Use only with the original, registered ComfyUI Lyric sheet.
'use strict';
const [source,dest]=process.argv.slice(2);
require('./matte-portrait.cjs')({
 source,dest,name:'Lyric',
 expected:'15ccb87f8f26b9c6002bca1073d9f787be3c3aa7b5d2fa17d45a93504816add9',
 holes:new Set([99830,283650,341812,436443,454949,471254,488662,519767,525365,612318,625355,642739,646455,667184,855309,897827,942139,942412,981560,1000047,1069643,1289659]),
 outsideLine:(x,y)=>(x<196||x>351&&x<463)&&Math.abs(y-1168-.19*x)<5
}).catch(e=>{console.error(e);process.exitCode=1});
