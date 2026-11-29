const form=document.getElementById("application");
const result=document.getElementById("result");
const preview=document.getElementById("preview");
let applicationText="";
form.addEventListener("submit",event=>{
 event.preventDefault();
 if(!form.reportValidity())return;
 const d=new FormData(form);
 const id="PI-"+new Date().getFullYear()+"-"+Math.random().toString(36).slice(2,7).toUpperCase();
 applicationText=[
 "CERES — PERSONNEL APPLICATION",
 "FORM: PI-01",
 "REFERENCE: "+id,
 "STATUS: PREPARED / NOT SUBMITTED",
 "",
 "01. APPLICANT IDENTITY",
 "Character name: "+d.get("name"),
 "Proposed age: "+d.get("age"),
 "Department: "+d.get("department"),
 "Proposed position: "+d.get("position"),
 "",
 "02. PROFESSIONAL BACKGROUND",
 "Previous occupation / education: "+d.get("background"),
 "Skills and experience: "+d.get("skills"),
 "",
 "03. STATEMENT OF INTENT",
 "Reason for applying: "+d.get("reason"),
 "Additional information: "+(d.get("additional")||"None provided"),
 "",
 "DECLARATION: Fictional employee character; applicant acknowledges manual review."
 ].join("\n");
 preview.textContent=applicationText;
 result.hidden=false;
 result.scrollIntoView({behavior:"smooth",block:"start"});
});
document.getElementById("copy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(applicationText);document.getElementById("copy").textContent="COPIED";}catch(e){document.getElementById("copy").textContent="SELECT TEXT ABOVE TO COPY";}
});
document.getElementById("edit").addEventListener("click",()=>{result.hidden=true;form.scrollIntoView({behavior:"smooth",block:"start"})});
