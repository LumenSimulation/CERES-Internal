const records = {
  bio001:{type:"PROJECT FILE",id:"CERES-BIO-001",title:"Perpetual Vessel",status:"ACTIVE",classification:"INTERNAL / LEVEL 02",description:"Investigation into a vessel exhibiting continuous reproduction of introduced liquid material. Current work focuses on volume measurement, material consistency, and controlled observation."},
  chem014:{type:"EXPERIMENT RECORD",id:"CERES-CHEM-014",title:"Reaction Threshold Analysis",status:"UNDER REVIEW",classification:"INTERNAL / LEVEL 02",description:"Controlled observation series examining anomalous reaction thresholds in a sealed sample. Supporting measurements and procedural notes are withheld in this preview."},
  eng006:{type:"PROJECT FILE",id:"CERES-ENG-006",title:"Resonance Chamber",status:"ACTIVE",classification:"INTERNAL / LEVEL 02",description:"Development of an isolated testing environment for sustained structural resonance. Engineering notes and chamber schematics are maintained in the full record."},
  comp003:{type:"INCIDENT REPORT",id:"CERES-COMP-003",title:"Unprompted Process Execution",status:"CLOSED",classification:"INTERNAL / LEVEL 02",description:"Internal report concerning process activity outside scheduled computational testing. The report includes a timeline, system observations, and corrective actions."},
  admin1987:{type:"ARCHIVED DOCUMENT",id:"CERES-ADMIN-1987",title:"Founding Charter — Extract",status:"ARCHIVED",classification:"INTERNAL / LEVEL 02",description:"Selected portions of the original organizational charter. Several sections have been withheld from this extract pending archival review."},
  restricted:{type:"RESTRICTED RECORD",id:"CERES-BIO-000",title:"Record Title Withheld",status:"ACCESS RESTRICTED",classification:"LEVEL 04 OR HIGHER",description:"This record is not available under the demonstration account. An access request would be routed to a human authorization reviewer in a fully implemented system."}
};
const search = document.getElementById("search");
const category = document.getElementById("category");
const department = document.getElementById("department");
const cards = [...document.querySelectorAll(".record")];
function filterRecords(){
  const q=search.value.trim().toLowerCase(), type=category.value, dept=department.value;
  let count=0;
  cards.forEach(card=>{
    const matchText=card.dataset.search.includes(q)||card.textContent.toLowerCase().includes(q);
    const show=(type==="all"||card.dataset.type===type)&&(dept==="all"||card.dataset.dept===dept)&&matchText;
    card.hidden=!show;if(show)count++;
  });
  document.getElementById("result-count").textContent=`Showing ${count} indexed record${count===1?"":"s"}`;
  document.getElementById("empty").hidden=count!==0;
}
[search,category,department].forEach(el=>el.addEventListener(el===search?"input":"change",filterRecords));
document.getElementById("reset").addEventListener("click",()=>{search.value="";category.value="all";department.value="all";filterRecords()});
const modal=document.getElementById("modal");
function openRecord(key){
  if(key==="bio001"){window.location.href="project-bio-001.html";return;}
  const r=records[key];if(!r)return;
  document.getElementById("modal-type").textContent=r.type;
  document.getElementById("modal-id").textContent=r.id;
  document.getElementById("modal-title").textContent=r.title;
  document.getElementById("modal-class").textContent=r.classification;
  document.getElementById("modal-status").textContent=r.status;
  document.getElementById("modal-description").textContent=r.description;
  modal.hidden=false;
}
document.querySelectorAll(".open-record").forEach(btn=>btn.addEventListener("click",()=>openRecord(btn.dataset.record)));
document.getElementById("close-modal").addEventListener("click",()=>modal.hidden=true);
modal.addEventListener("click",e=>{if(e.target===modal)modal.hidden=true});
document.addEventListener("keydown",e=>{if(e.key==="Escape")modal.hidden=true});
