const ADMIN_USER = "Admin";
const DEFAULT_ADMIN_PASSWORD = "ChangeMe123!";
const TZ = "Asia/Karachi";
const LOCATIONS = ["A","B","C","D"];
const SHEET_HEADERS = {
  Dealers:["Username","PasswordHash","Salt","Active","CreatedAt"],
  History:["Timestamp","Date","Time","Dealer","Location","FirstNumber","SecondNumber","AmountEach","Total","HourKey","Category","Prize","Balance","FirstPrize","SecondPrize","FirstRate","SecondRate","FirstWon","SecondWon"],
  Drafts:["Dealer","UpdatedAt","Location","FirstNumber","SecondNumber","Amount"],
  PrizeRates:["Location","Category","FirstRate","SecondRate","UpdatedAt"],
  Results:["Date","Hour","Location","FirstResult","SecondResult","SavedAt","SavedBy"],
  HourlyReports:["Date","Hour","Dealer","Location","Category","Sell","Prize","Balance","UpdatedAt"]
};

function doGet(){
  return ContentService.createTextOutput(JSON.stringify({ok:true,service:"RAZA GAMING API",message:"POST requests are used for app actions."}))
    .setMimeType(ContentService.MimeType.JSON);
}
// Vercel API bridge calls this endpoint server-to-server.
function doPost(e){
  try {
    const body=JSON.parse((e&&e.postData&&e.postData.contents)||"{}");
    const allowed={
      login:login, logout:logout, addDealer:addDealer, listDealers:listDealers,
      setDealerActive:setDealerActive, adminResetDealerPassword:adminResetDealerPassword,
      changePassword:changePassword, saveDraft:saveDraft, getDraft:getDraft, clearDraft:clearDraft,
      saveEntry:saveEntry, getHistory:getHistory, savePrizeRates:savePrizeRates,
      getPrizeRates:getPrizeRates, saveResult:saveResult,
      getHourlySummary:getHourlySummary, getDealerReport:getDealerReport
    };
    const fn=allowed[String(body.fn||"")];
    if(!fn) throw new Error("Invalid API action.");
    const args=Array.isArray(body.args)?body.args:[];
    const result=fn.apply(null,args);
    return ContentService.createTextOutput(JSON.stringify({ok:true,data:result}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err&&err.message||err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function setupSystem(){
  const p=PropertiesService.getScriptProperties(); let id=p.getProperty("SPREADSHEET_ID");
  let ss=id?SpreadsheetApp.openById(id):SpreadsheetApp.create("RAZA GAMING - Dealer Records");
  if(!id)p.setProperty("SPREADSHEET_ID",ss.getId());
  Object.keys(SHEET_HEADERS).forEach(n=>ensure_(ss,n,SHEET_HEADERS[n]));
  const sh=ss.getSheetByName("Dealers");
  if(sh.getLastRow()<2){const salt=Utilities.getUuid();sh.appendRow([ADMIN_USER,hash_(DEFAULT_ADMIN_PASSWORD,salt),salt,true,new Date()]);}
  return "Setup complete. Spreadsheet: "+ss.getUrl()+" | Login: Admin / ChangeMe123!";
}
// Run this ONCE in a brand-new Apps Script project to create a completely fresh database.
// It deliberately creates a new spreadsheet and does not read, clear, or overwrite any old spreadsheet.
function setupSystemFresh(){
  const ss=SpreadsheetApp.create("RAZA GAMING - FRESH DATABASE - "+Utilities.formatDate(new Date(),TZ,"yyyyMMdd-HHmmss"));
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID",ss.getId());
  Object.keys(SHEET_HEADERS).forEach(n=>ensure_(ss,n,SHEET_HEADERS[n]));
  const sh=ss.getSheetByName("Dealers");
  const salt=Utilities.getUuid();
  sh.appendRow([ADMIN_USER,hash_(DEFAULT_ADMIN_PASSWORD,salt),salt,true,new Date()]);
  return "FRESH DATABASE CREATED. Spreadsheet: "+ss.getUrl()+" | Admin username: "+ADMIN_USER+" | Temporary password: "+DEFAULT_ADMIN_PASSWORD+" | Change password immediately.";
}
function ensure_(ss,n,h){let sh=ss.getSheetByName(n)||ss.insertSheet(n);if(!sh.getLastRow())sh.appendRow(h);else{const old=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);h.forEach(x=>{if(!old.includes(x)){sh.getRange(1,sh.getLastColumn()+1).setValue(x);old.push(x);}});}sh.setFrozenRows(1);}
function db_(){const id=PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");if(!id)throw Error("Run setupSystem() first.");const ss=SpreadsheetApp.openById(id);Object.keys(SHEET_HEADERS).forEach(n=>ensure_(ss,n,SHEET_HEADERS[n]));return ss;}
function hash_(v,s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s+"|"+v,Utilities.Charset.UTF_8).map(b=>("0"+((b+256)%256).toString(16)).slice(-2)).join("");}
function user_(t){const u=t&&CacheService.getScriptCache().get("s_"+t);if(!u)throw Error("Session expired. Login again.");return u;}
function admin_(t){const u=user_(t);if(u.toLowerCase()!=="admin")throw Error("Admin only.");return u;}
function now_(){return new Date();}
function dateKey_(d){return Utilities.formatDate(d,TZ,"dd-MM-yyyy");}
function hourKey_(d){return Utilities.formatDate(d,TZ,"yyyy-MM-dd HH");}
function isoToDateKey_(v){v=String(v||"");if(/^\d{4}-\d{2}-\d{2}$/.test(v)){const a=v.split("-");return a[2]+"-"+a[1]+"-"+a[0];}return v;}
function rowDate_(r){const ts=r[0];if(ts instanceof Date&&!isNaN(ts.getTime()))return dateKey_(ts);const d=r[1];if(d instanceof Date&&!isNaN(d.getTime()))return dateKey_(d);return String(d||"");}
function rowHour_(r){const ts=r[0];if(ts instanceof Date&&!isNaN(ts.getTime()))return Utilities.formatDate(ts,TZ,"HH");const hk=String(r[9]||"");if(hk.length>=13)return hk.slice(-2);const tm=String(r[2]||"");const m=tm.match(/(\d{1,2}):\d{2}(:\d{2})?\s*(AM|PM)?/i);if(m){let h=Number(m[1]);if(m[3]){if(m[3].toUpperCase()==="PM"&&h<12)h+=12;if(m[3].toUpperCase()==="AM"&&h===12)h=0;}return String(h).padStart(2,"0");}return "";}
function rowMatches_(r,date,hour){return (!date||rowDate_(r)===date)&&(!hour||rowHour_(r)===String(hour));}
function displayTime_(r){const ts=r[0];if(ts instanceof Date&&!isNaN(ts.getTime()))return Utilities.formatDate(ts,TZ,"hh:mm:ss a");const t=r[2];if(t instanceof Date&&!isNaN(t.getTime()))return Utilities.formatDate(t,TZ,"hh:mm:ss a");return String(t||"");}
function entryOpen_(d){const m=Number(Utilities.formatDate(d,TZ,"m"));return m>=1&&m<=54;}
function login(username,password){
 username=String(username||"").trim();const rows=db_().getSheetByName("Dealers").getDataRange().getValues();
 const row=rows.slice(1).find(r=>String(r[0]).toLowerCase()===username.toLowerCase()&&(r[3]===true||String(r[3])==="true"));
 if(!row||hash_(String(password||""),String(row[2]))!==String(row[1]))throw Error("Username ya password ghalat hai.");
 const token=Utilities.getUuid()+Utilities.getUuid();CacheService.getScriptCache().put("s_"+token,String(row[0]),21600);
 return {token,username:String(row[0]),isAdmin:String(row[0]).toLowerCase()==="admin"};
}
function logout(t){CacheService.getScriptCache().remove("s_"+t);return true;}
function addDealer(t,u,p){admin_(t);u=String(u||"").trim();p=String(p||"");if(!/^[A-Za-z0-9_-]{3,24}$/.test(u))throw Error("Username 3-24 characters, letters/numbers/_/- only.");if(p.length<8)throw Error("Password minimum 8 characters.");const sh=db_().getSheetByName("Dealers"),a=sh.getDataRange().getValues();if(a.slice(1).some(r=>String(r[0]).toLowerCase()===u.toLowerCase()))throw Error("Username already exists.");const s=Utilities.getUuid();sh.appendRow([u,hash_(p,s),s,true,new Date()]);return true;}
function listDealers(t){admin_(t);return db_().getSheetByName("Dealers").getDataRange().getValues().slice(1).map(r=>({username:String(r[0]),active:r[3]===true||String(r[3])==="true",isAdmin:String(r[0]).toLowerCase()==="admin"}));}
function setDealerActive(t,u,a){admin_(t);if(String(u).toLowerCase()==="admin")throw Error("Cannot disable Admin.");const sh=db_().getSheetByName("Dealers"),v=sh.getDataRange().getValues(),i=v.findIndex((r,n)=>n>0&&String(r[0])===u);if(i<1)throw Error("Dealer not found.");sh.getRange(i+1,4).setValue(!!a);return true;}
function adminResetDealerPassword(t,u,p){admin_(t);u=String(u||"").trim();p=String(p||"");if(!u||u.toLowerCase()==="admin")throw Error("Invalid dealer.");if(p.length<8)throw Error("Password minimum 8 characters.");const sh=db_().getSheetByName("Dealers"),v=sh.getDataRange().getValues(),i=v.findIndex((r,n)=>n>0&&String(r[0]).toLowerCase()===u.toLowerCase());if(i<1)throw Error("Dealer not found.");const s=Utilities.getUuid();sh.getRange(i+1,2,1,2).setValues([[hash_(p,s),s]]);return "Password updated successfully for "+u;}
function changePassword(t,o,n){const u=user_(t);n=String(n||"");if(n.length<8)throw Error("New password minimum 8 characters.");const sh=db_().getSheetByName("Dealers"),v=sh.getDataRange().getValues(),i=v.findIndex((r,k)=>k>0&&String(r[0])===u);if(i<1||hash_(String(o||""),String(v[i][2]))!==String(v[i][1]))throw Error("Current password incorrect.");const s=Utilities.getUuid();sh.getRange(i+1,2,1,2).setValues([[hash_(n,s),s]]);return true;}
function saveDraft(t,d){const u=user_(t),sh=db_().getSheetByName("Drafts"),a=sh.getDataRange().getValues(),i=a.findIndex((r,n)=>n>0&&String(r[0])===u),r=[u,new Date(),String(d.location||"A"),String(d.first||""),String(d.second||""),String(d.amount||"")];if(i>0)sh.getRange(i+1,1,1,r.length).setValues([r]);else sh.appendRow(r);return true;}
function getDraft(t){const u=user_(t),sh=db_().getSheetByName("Drafts"),a=sh.getDataRange().getValues(),i=a.findIndex((x,n)=>n>0&&String(x[0])===u);if(i<1)return null;const r=a[i],stamp=r[1] instanceof Date?r[1]:new Date(r[1]);if(!Number.isFinite(stamp.getTime())||hourKey_(stamp)!==hourKey_(now_())){sh.deleteRow(i+1);return null;}return {location:String(r[2]),first:String(r[3]),second:String(r[4]),amount:String(r[5])};}
function clearDraft(t){const u=user_(t),sh=db_().getSheetByName("Drafts"),a=sh.getDataRange().getValues(),i=a.findIndex((r,n)=>n>0&&String(r[0])===u);if(i>0)sh.deleteRow(i+1);return true;}
function category_(f,s){if(s)return "2";const n=String(f).replace(/^\+/,"");return String(n.length);}
function saveEntry(t,e){
 const u=user_(t),now=now_();if(!entryOpen_(now))throw Error("Entry CLOSED. Entry timing 01-54 only; next opening starts at 01 minute.");
 const f=String(e.first||"").trim(),s=String(e.second||"").trim(),amt=String(e.amount||"").trim(),a=Number(amt),loc=String(e.location||"A");
 if(!f&&!s)throw Error("Enter at least one number.");if(!amt||!Number.isFinite(a)||a<=0)throw Error("Enter amount.");
 if((f&&!/^\+?\d{1,4}$/.test(f))||(s&&!/^\+?\d{1,2}$/.test(s)))throw Error("First Number: 1-4 digits; Second Number: 1-2 digits. + prefix allowed.");
 if(!LOCATIONS.includes(loc))throw Error("Select location A-D only.");
 const cat=category_(f,s);if(!["1","2","3","4"].includes(cat))throw Error("Invalid number category.");
 const total=(f?a:0)+(s?a:0),ss=db_(),prize=0,balance=total,hr=hourKey_(now),date=dateKey_(now),time=Utilities.formatDate(now,TZ,"hh:mm:ss a");
 const sh=ss.getSheetByName("History");sh.appendRow([now,date,time,u,loc,f,s,a,total,hr,cat,prize,balance,0,0,0,0,false,false]);
 const dr=ss.getSheetByName("Drafts"),dv=dr.getDataRange().getValues(),i=dv.findIndex((r,n)=>n>0&&String(r[0])===u);if(i>0)dr.deleteRow(i+1);
 return {total,time:date+" "+time,hour:hr};
}
function getHistory(t,q){
 const u=user_(t),ad=u.toLowerCase()==="admin";q=q||{};
 const date=isoToDateKey_(q.date||q.from||"");const hour=String(q.hour||"");
 return db_().getSheetByName("History").getDataRange().getValues().slice(1)
  .filter(r=>(ad||String(r[3])===u)&&(!q.dealer||String(r[3])===q.dealer)&&rowMatches_(r,date,hour))
  .reverse().slice(0,3000).map(r=>({date:rowDate_(r),time:displayTime_(r),dealer:String(r[3]),loc:String(r[4]),first:String(r[5]||""),second:String(r[6]||""),amount:Number(r[7]||0),total:Number(r[8]||0),hour:rowHour_(r),category:String(r[10]||""),prize:Number(r[11]||0),balance:Number(r[12]||0),firstPrize:Number(r[13]||0),secondPrize:Number(r[14]||0),firstRate:Number(r[15]||0),secondRate:Number(r[16]||0),firstWon:r[17]===true||String(r[17])==="true",secondWon:r[18]===true||String(r[18])==="true"}));
}

function savePrizeRates(t,loc,cat,first,second){admin_(t);if(!LOCATIONS.includes(loc)||!["1","2","3","4"].includes(String(cat)))throw Error("Invalid location/category.");const sh=db_().getSheetByName("PrizeRates"),v=sh.getDataRange().getValues(),i=v.findIndex((r,n)=>n>0&&r[0]===loc&&String(r[1])===String(cat)),row=[loc,String(cat),Number(first)||0,Number(second)||0,new Date()];if(i>0)sh.getRange(i+1,1,1,5).setValues([row]);else sh.appendRow(row);return true;}
function getPrizeRates(t){admin_(t);return db_().getSheetByName("PrizeRates").getDataRange().getValues().slice(1).map(r=>({location:String(r[0]),category:String(r[1]),first:Number(r[2]||0),second:Number(r[3]||0)}));}
function saveResult(t,date,hour,items){
 admin_(t);date=isoToDateKey_(date);hour=String(hour).padStart(2,"0");
 const sh=db_().getSheetByName("Results"),v=sh.getDataRange().getValues();
 items.forEach(x=>{
  if(!LOCATIONS.includes(x.location))throw Error("Locations A-D only.");
  const first=String(x.first||"").trim().replace(/^\+/,""),second=String(x.second||"").trim().replace(/^\+/,"");
  if((first&&!/^\d{1,4}$/.test(first))||(second&&!/^\d{1,2}$/.test(second)))throw Error("Result numbers: First 1-4 digits; Second 1-2 digits.");
  const i=v.findIndex((r,n)=>n>0&&String(r[0])===date&&String(r[1]).padStart(2,"0")===hour&&String(r[2])===x.location);
  const row=[date,hour,x.location,first,second,new Date(),user_(t)];
  if(i>0)sh.getRange(i+1,1,1,7).setValues([row]);else sh.appendRow(row);
 });
 return calculateResults_(date,hour);
}
function calculateResults_(date,hour){
 const ss=db_(),hist=ss.getSheetByName("History"),results=ss.getSheetByName("Results").getDataRange().getValues().slice(1),rates=ss.getSheetByName("PrizeRates").getDataRange().getValues().slice(1),rv=results.filter(r=>String(r[0])===date&&String(r[1]).padStart(2,"0")===String(hour).padStart(2,"0")),rows=hist.getDataRange().getValues();
 const rmap={};rv.forEach(r=>rmap[String(r[2])]={first:String(r[3]||"").replace(/^\+/,""),second:String(r[4]||"").replace(/^\+/,"")});
 const rateMap={};rates.forEach(r=>rateMap[String(r[0])+"|"+String(r[1])] = {first:Number(r[2]||0),second:Number(r[3]||0)});
 const out=[];
 rows.slice(1).forEach((r,i)=>{
  if(!rowMatches_(r,date,String(hour)))return;
  const res=rmap[String(r[4])];if(!res)return;
  const cat=String(r[10]||category_(String(r[5]),String(r[6]))),rate=rateMap[String(r[4])+"|"+cat]||{first:0,second:0},amt=Number(r[7]||0);
  const firstNum=String(r[5]||"").replace(/^\+/,""),secondNum=String(r[6]||"").replace(/^\+/,"");
  const firstWon=!!firstNum&&firstNum===res.first,secondWon=cat==="2"&&!!secondNum&&secondNum===res.second;
  const firstPrize=firstWon?(amt/100)*rate.first:0,secondPrize=secondWon?(amt/100)*rate.second:0,prize=firstPrize+secondPrize;
  const sheetRow=i+2;
  // Columns L:S: total prize, balance, individual prizes/rates, and win flags.
  hist.getRange(sheetRow,12,1,8).setValues([[prize,Number(r[8]||0)-prize,firstPrize,secondPrize,rate.first,rate.second,firstWon,secondWon]]);
  out.push({dealer:r[3],loc:r[4],category:cat,firstWon,secondWon,firstPrize,secondPrize,prize});
 });
 rebuildHourly_(date,String(hour));return {updated:out.length,entries:out};
}
function rebuildHourly_(date,hour){
 const ss=db_(),h=ss.getSheetByName("History").getDataRange().getValues().slice(1),sh=ss.getSheetByName("HourlyReports");
 if(sh.getLastRow()>1){const v=sh.getDataRange().getValues();for(let i=v.length-1;i>=1;i--)if(String(v[i][0])===date&&String(v[i][1])===String(hour))sh.deleteRow(i+1);}
 const map={};h.filter(r=>rowMatches_(r,date,hour)).forEach(r=>{const cat=String(r[10]||category_(String(r[5]),String(r[6]))),k=[r[3],r[4],cat].join("|");if(!map[k])map[k]={sell:0,prize:0};map[k].sell+=Number(r[8]||0);map[k].prize+=Number(r[11]||0);});
 Object.keys(map).forEach(k=>{const [d,l,c]=k.split("|");const x=map[k];sh.appendRow([date,String(hour),d,l,c,x.sell,x.prize,x.sell-x.prize,new Date()]);});
}
function getHourlySummary(t,date,hour,dealer){
 const u=user_(t),ad=u.toLowerCase()==="admin";date=isoToDateKey_(date);
 if(ad&&dealer&&dealer!=="ALL"&&!db_().getSheetByName("Dealers").getDataRange().getValues().some((r,i)=>i>0&&String(r[0])===dealer))throw Error("Dealer not found.");
 const rows=db_().getSheetByName("History").getDataRange().getValues().slice(1).filter(r=>rowMatches_(r,date,String(hour))&&(ad?(!dealer||dealer==="ALL"||String(r[3])===dealer):String(r[3])===u));
 const m={};rows.forEach(r=>{const d=String(r[3]),c=String(r[10]||category_(String(r[5]),String(r[6])));if(!m[d])m[d]={sell:0,prize:0,byCategory:{"1":0,"2":0,"3":0,"4":0}};m[d].sell+=Number(r[8]||0);m[d].prize+=Number(r[11]||0);m[d].byCategory[c]=(m[d].byCategory[c]||0)+Number(r[11]||0);});
 return Object.keys(m).map(d=>({dealer:d,sell:m[d].sell,prize:m[d].prize,balance:m[d].sell-m[d].prize,byCategory:m[d].byCategory}));
}
function getDealerReport(t,dealer,date,hour){
 const u=user_(t),ad=u.toLowerCase()==="admin";if(!ad)dealer=u;
 if(!dealer)throw Error("Dealer select karein.");date=isoToDateKey_(date);hour=String(hour||"").padStart(2,"0");
 const ss=db_(),rows=ss.getSheetByName("History").getDataRange().getValues().slice(1).filter(r=>String(r[3])===dealer&&rowMatches_(r,date,hour));
 const resultRows=ss.getSheetByName("Results").getDataRange().getValues().slice(1),resultMap={};
 resultRows.filter(r=>String(r[0])===date&&String(r[1]).padStart(2,"0")===hour).forEach(r=>resultMap[String(r[2])]={first:String(r[3]||""),second:String(r[4]||"")});
 const out={dealer,date,hour,sell:0,prize:0,balance:0,byCategory:{"1":0,"2":0,"3":0,"4":0},entries:rows.map(r=>{
  const res=resultMap[String(r[4])]||{first:"",second:""};
  return {date:rowDate_(r),time:displayTime_(r),loc:String(r[4]),first:String(r[5]||""),second:String(r[6]||""),amount:Number(r[7]||0),sell:Number(r[8]||0),category:String(r[10]||""),prize:Number(r[11]||0),balance:Number(r[12]||0),firstResult:res.first,secondResult:res.second,firstRate:Number(r[15]||0),secondRate:Number(r[16]||0),firstWon:r[17]===true||String(r[17])==="true",secondWon:r[18]===true||String(r[18])==="true",firstPrize:Number(r[13]||0),secondPrize:Number(r[14]||0)};
 })};
 rows.forEach(r=>{const c=String(r[10]||category_(String(r[5]),String(r[6])));out.sell+=Number(r[8]||0);out.prize+=Number(r[11]||0);out.byCategory[c]=(out.byCategory[c]||0)+Number(r[11]||0);});out.balance=out.sell-out.prize;return out;
}
