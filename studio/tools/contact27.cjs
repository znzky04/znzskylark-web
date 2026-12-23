// Keep actual contact information out of the repository preview.
'use strict';
const allowed=new Set(['hello@example.invalid','studio@example.invalid','notes@example.invalid','00000000000','demo_only']);
const approved=value=>allowed.has(value);
function checkContacts(name,text){
  for(const match of text.matchAll(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}|(?<![\w.])(?:\+?86[- ]?)?(1[3-9]\d[- ]?\d{4}[- ]?\d{4})(?![\w])/gi)){
    const value=match[1]?match[1].replace(/[- ]/g,''):match[0];
    if(!approved(value))throw Error('Unapproved contact in '+name);
  }
}
module.exports={approved,checkContacts};
