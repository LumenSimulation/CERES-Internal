// CERES Personnel Review — demonstration records only.
// Decisions are stored in this browser's local storage for prototype testing.
const starter = [
 {id:"CERES-APP-001",name:"Mara Ellison",age:"29",dept:"Biological Research",position:"Research Assistant",background:"BSc in molecular biology. Previously worked as a laboratory technician at a private materials research facility.",skills:"Sample handling, laboratory documentation, microscopy, controlled-environment procedures.",reason:"Seeking a research position where unusual biological phenomena can be studied under rigorous containment and documentation standards.",status:"pending"},
 {id:"CERES-APP-002",name:"Daniel Voss",age:"34",dept:"Engineering",position:"Systems Technician",background:"Technical diploma in electrical systems. Five years maintaining industrial monitoring equipment.",skills:"Sensor calibration, fault isolation, equipment maintenance, technical reporting.",reason:"Interested in applying practical engineering experience to complex experimental infrastructure.",status:"pending"},
 {id:"CERES-APP-003",name:"Iris Calder",age:"26",dept:"Computational Research",position:"Junior Analyst",background:"Computer science graduate with internship experience in simulation software development.",skills:"Python, data analysis, simulation testing, version control.",reason:"Wishes to contribute to computational modelling and the analysis of anomalous system behaviour.",status:"approved"}
];
let records;
try { records = JSON.parse(localStorage.getItem("ceresReviewRecords")) || starter; } catch(e) { records = starter; }
let selectedId = records[0]?.id || null;
const $ = id => document.getElementById(id);
const statusText = s => ({pending:"IN REVIEW",approved:"APPROVED",revision:"REVISION REQUESTED",rejected:"REJECTED"}[s] || s);
function save(){ localStorage.setItem("ceresReviewRecords", JSON.stringify(records)); }
function renderList(){
 const q=$("search").value.toLowerCase(), f=$("filter").value;
 const list=records.filter(r=>(f==="all"||r.status===f)&&(`${r.name} ${r.id} ${r.dept}`).toLowerCase().includes(q));
 $("application-list").innerHTML=list.length?list.map(r=>`<button class="app-item ${r.id===selectedId?"selected":""}" data-id="${r.id}"><div class="app-top"><span class="app-name">${r.name}</span><span class="pill ${r.status}">${statusText(r.status)}</span></div><div class="app-meta">${r.id} &nbsp;·&nbsp; ${r.dept}</div></button>`).join(""):'<div class="empty"><b>No matching records</b><p>Try changing the search or status filter.</p></div>';
 document.querySelectorAll(".app-item").forEach(b=>b.addEventListener("click",()=>{selectedId=b.dataset.id;render();}));
 $("queue-total").textContent=`${records.length.toString().padStart(2,"0")} RECORDS`;
 $("count-pending").textContent=records.filter(r=>r.status==="pending").length.toString().padStart(2,"0");
 $("count-approved").textContent=records.filter(r=>r.status==="approved").length.toString().padStart(2,"0");
 $("count-revision").textContent=records.filter(r=>r.status==="revision").length.toString().padStart(2,"0");
 $("count-rejected").textContent=records.filter(r=>r.status==="rejected").length.toString().padStart(2,"0");
}
function renderDetail(){
 const r=records.find(x=>x.id===selectedId);
 $("empty-state").hidden=!!r; $("detail-content").hidden=!r;
 if(!r){$("detail-title").textContent="Select an application";$("detail-status").textContent="NO SELECTION";return;}
 $("detail-title").textContent=r.name;$("detail-status").textContent=statusText(r.status);$("detail-status").className=`status ${r.status}`;
 $("detail-ref").textContent=r.id;$("candidate-name").textContent=r.name;$("avatar").textContent=r.name.split(" ").map(x=>x[0]).join("").slice(0,2);
 $("candidate-meta").textContent=`AGE ${r.age}  ·  ${r.dept}`;$("candidate-dept").textContent=r.dept;$("candidate-position").textContent=r.position||"Not specified";
 $("candidate-background").textContent=r.background;$("candidate-skills").textContent=r.skills;$("candidate-reason").textContent=r.reason;
 $("assigned-dept").value=r.assignedDept||r.dept;$("clearance").value=r.clearance||"Level 01";$("notes").value=r.notes||"";
 $("decision-message").textContent=r.decisionNote||"";
}
function render(){renderList();renderDetail();}
function decide(status){
 const r=records.find(x=>x.id===selectedId);if(!r)return;
 r.status=status;r.assignedDept=$("assigned-dept").value;r.clearance=$("clearance").value;r.notes=$("notes").value;
 r.decisionNote=`Decision recorded locally: ${statusText(status)}.`;
 if(status==="approved"&&!r.employeeId){r.employeeId="CERES-PENDING-ID";}
 save();render();$("decision-message").textContent="Demo decision saved in this browser only. No applicant notification or employee account was created.";
}
$("search").addEventListener("input",renderList);$("filter").addEventListener("change",renderList);
$("approve").addEventListener("click",()=>decide("approved"));
$("revision").addEventListener("click",()=>decide("revision"));
$("reject").addEventListener("click",()=>decide("rejected"));
render();
