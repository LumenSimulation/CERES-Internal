
"use strict";

const records = {
  bio001: {
    type: "PROJECT FILE",
    id: "CERES-BIO-001",
    title: "Perpetual Vessel",
    status: "ACTIVE",
    classification: "INTERNAL / LEVEL 02",
    description: "Investigation into a vessel exhibiting continuous reproduction of introduced liquid material. Current work focuses on volume measurement, material consistency, and controlled observation."
  },
  chem014: {
    type: "EXPERIMENT RECORD",
    id: "CERES-CHEM-014",
    title: "Reaction Threshold Analysis",
    status: "UNDER REVIEW",
    classification: "INTERNAL / LEVEL 02",
    description: "Controlled observation series examining anomalous reaction thresholds in a sealed sample. Supporting measurements and procedural notes are withheld in this preview."
  },
  eng006: {
    type: "PROJECT FILE",
    id: "CERES-ENG-006",
    title: "Resonance Chamber",
    status: "ACTIVE",
    classification: "INTERNAL / LEVEL 02",
    description: "Development of an isolated testing environment for sustained structural resonance. Engineering notes and chamber schematics are maintained in the full record."
  },
  comp003: {
    type: "INCIDENT REPORT",
    id: "CERES-COMP-003",
    title: "Unprompted Process Execution",
    status: "CLOSED",
    classification: "INTERNAL / LEVEL 02",
    description: "Internal report concerning process activity outside scheduled computational testing. The report includes a timeline, system observations, and corrective actions."
  },
  admin1987: {
    type: "ARCHIVED DOCUMENT",
    id: "CERES-ADMIN-1987",
    title: "Founding Charter — Extract",
    status: "ARCHIVED",
    classification: "INTERNAL / LEVEL 02",
    description: "Selected portions of the original organizational charter. Several sections have been withheld from this extract pending archival review."
  },
  restricted: {
    type: "RESTRICTED RECORD",
    id: "CERES-BIO-000",
    title: "Record Title Withheld",
    status: "ACCESS RESTRICTED",
    classification: "LEVEL 04 OR HIGHER",
    description: "This record is not available under the demonstration account. An access request would be routed to a human authorization reviewer in a fully implemented system."
  }
};

const search = document.getElementById("search");
const category = document.getElementById("category");
const department = document.getElementById("department");
const cards = Array.from(document.querySelectorAll(".record"));
const resultCount = document.getElementById("result-count");
const empty = document.getElementById("empty");
const reset = document.getElementById("reset");

function filterRecords() {
  const query = search.value.trim().toLowerCase();
  const selectedType = category.value;
  const selectedDepartment = department.value;

  let count = 0;

  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    const type = (card.dataset.type || "").toLowerCase();
    const dept = (card.dataset.dept || "").toLowerCase();
    const searchData = (card.dataset.search || "").toLowerCase();

    const matchesText =
      query === "" ||
      text.includes(query) ||
      searchData.includes(query);

    const matchesType =
      selectedType === "all" ||
      type === selectedType.toLowerCase();

    const matchesDepartment =
      selectedDepartment === "all" ||
      dept === selectedDepartment.toLowerCase();

    const visible = matchesText && matchesType && matchesDepartment;

    card.style.display = visible ? "flex" : "none";

    if (visible) count++;
  });

  resultCount.textContent =
    `Showing ${count} indexed record${count === 1 ? "" : "s"}`;

  empty.hidden = count !== 0;
  empty.style.display = count === 0 ? "none" : "block";
}

search.addEventListener("input", filterRecords);
category.addEventListener("change", filterRecords);
department.addEventListener("change", filterRecords);

reset.addEventListener("click", () => {
  search.value = "";
  category.value = "all";
  department.value = "all";
  filterRecords();
});

// SIDEBAR CATEGORY NAVIGATION

function openCategory(type) {
  search.value = "";
  department.value = "all";
  category.value = type;

  filterRecords();

  const recordsSection = document.querySelector(".records-section");

  if (recordsSection) {
    recordsSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}

const incidentLink = document.querySelector('.nav[href="#incidents"]');
const archiveLink = document.querySelector('.nav[href="#archives"]');

if (incidentLink) {
  incidentLink.addEventListener("click", event => {
    event.preventDefault();
    openCategory("incident");
  });
}

if (archiveLink) {
  archiveLink.addEventListener("click", event => {
    event.preventDefault();
    openCategory("archive");
  });
}

// RECORD PREVIEWS

const modal = document.getElementById("modal");

function openRecord(key) {
  if (key === "bio001") {
    window.location.href = "project-bio-001.html";
    return;
  }

  const record = records[key];

  if (!record) return;

  document.getElementById("modal-type").textContent = record.type;
  document.getElementById("modal-id").textContent = record.id;
  document.getElementById("modal-title").textContent = record.title;
  document.getElementById("modal-class").textContent = record.classification;
  document.getElementById("modal-status").textContent = record.status;
  document.getElementById("modal-description").textContent = record.description;

  modal.hidden = false;
}

document.querySelectorAll(".open-record").forEach(button => {
  button.addEventListener("click", () => {
    openRecord(button.dataset.record);
  });
});

document.getElementById("close-modal").addEventListener("click", () => {
  modal.hidden = true;
});

modal.addEventListener("click", event => {
  if (event.target === modal) {
    modal.hidden = true;
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    modal.hidden = true;
  }
});

filterRecords();
