
"use strict";

// CERES RESEARCH LIBRARY

const records = {
  bio001: {
    type: "PROJECT FILE",
    id: "CERES-BIO-001",
    title: "Perpetual Vessel",
    status: "ACTIVE",
    classification: "INTERNAL / LEVEL 02",
    description: "Investigation into a vessel exhibiting continuous reproduction of introduced liquid material."
  },
  chem014: {
    type: "EXPERIMENT RECORD",
    id: "CERES-CHEM-014",
    title: "Reaction Threshold Analysis",
    status: "UNDER REVIEW",
    classification: "INTERNAL / LEVEL 02",
    description: "Controlled observation series examining anomalous reaction thresholds in a sealed sample."
  },
  eng006: {
    type: "PROJECT FILE",
    id: "CERES-ENG-006",
    title: "Resonance Chamber",
    status: "ACTIVE",
    classification: "INTERNAL / LEVEL 02",
    description: "Development of an isolated testing environment for sustained structural resonance."
  },
  comp003: {
    type: "INCIDENT REPORT",
    id: "CERES-COMP-003",
    title: "Unprompted Process Execution",
    status: "CLOSED",
    classification: "INTERNAL / LEVEL 03",
    description: "Internal report concerning process activity outside scheduled computational testing."
  },
  admin1987: {
    type: "ARCHIVED DOCUMENT",
    id: "CERES-ADMIN-1987",
    title: "Founding Charter — Extract",
    status: "ARCHIVED",
    classification: "INTERNAL / LEVEL 02",
    description: "Selected portions of the original organizational charter. Several sections remain withheld."
  },
  restricted: {
    type: "RESTRICTED RECORD",
    id: "CERES-BIO-000",
    title: "Record Title Withheld",
    status: "RESTRICTED",
    classification: "RESTRICTED / LEVEL 04+",
    description: "Record metadata is partially available. Contents require elevated authorization."
  }
};

// PAGE ELEMENTS

const search = document.getElementById("search");
const category = document.getElementById("category");
const department = document.getElementById("department");
const cards = Array.from(document.querySelectorAll(".record"));
const resultCount = document.getElementById("result-count");
const empty = document.getElementById("empty");
const reset = document.getElementById("reset");

// FILTER RECORDS

function filterRecords() {
  const query = search.value.trim().toLowerCase();
  const selectedType = category.value.toLowerCase();
  const selectedDepartment = department.value.toLowerCase();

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
      type === selectedType;

    const matchesDepartment =
      selectedDepartment === "all" ||
      dept === selectedDepartment;

    const visible = matchesText && matchesType && matchesDepartment;

    card.style.display = visible ? "flex" : "none";

    if (visible) count++;
  });

  resultCount.textContent =
    `Showing ${count} indexed record${count === 1 ? "" : "s"}`;

  empty.hidden = count !== 0;
  empty.style.display = count === 0 ? "none" : "block";
}

// SEARCH AND DROPDOWN EVENTS

search.addEventListener("input", filterRecords);
category.addEventListener("change", filterRecords);
department.addEventListener("change", filterRecords);

// RESET FILTERS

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

document.querySelectorAll(".sidebar .nav").forEach(link => {
  link.addEventListener("click", event => {
    const destination = link.getAttribute("href");

    if (destination === "#incidents") {
      event.preventDefault();
      openCategory("incident");
    }

    if (destination === "#archives") {
      event.preventDefault();
      openCategory("archive");
    }

    if (destination === "#projects") {
      event.preventDefault();
      openCategory("project");
    }
  });
});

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

// CLOSE MODAL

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

// INITIALIZE

filterRecords();
