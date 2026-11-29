// CERES Personnel Review — Supabase-connected administrator review system.
// Requires supabase-config.js and the Supabase JS v2 CDN script to load before this file.

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const statusText = (status) => ({
    pending: "IN REVIEW",
    approved: "APPROVED",
    revision_requested: "REVISION REQUESTED",
    rejected: "REJECTED"
  }[status] || status || "UNKNOWN");

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  const configUrl = window.CERES_SUPABASE_URL;
  const configKey = window.CERES_SUPABASE_KEY;
  const supabaseLibrary = window.supabase;

  let client = null;
  let currentUser = null;
  let records = [];
  let selectedId = null;
  let busy = false;

  function showMessage(message, isError = false) {
    const target = $("decision-message");
    if (target) {
      target.textContent = message;
      target.style.color = isError ? "#ff7777" : "";
    } else {
      window.alert(message);
    }
  }

  function buildLoginScreen(message = "") {
    document.querySelectorAll(".ceres-login-screen").forEach((node) => node.remove());

    const screen = document.createElement("div");
    screen.className = "ceres-login-screen";
    screen.innerHTML = `
      <style>
        .ceres-login-screen{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:24px;background:#0b1420;color:#e8edf2;font-family:Arial,sans-serif}
        .ceres-login-card{width:min(440px,100%);padding:32px;background:#142438;border:1px solid #36516b;border-radius:10px;box-shadow:0 18px 60px #0008}
        .ceres-login-card .eyebrow{font-size:11px;letter-spacing:2px;color:#8ca9c4;margin-bottom:12px}
        .ceres-login-card h1{font-size:24px;margin:0 0 8px}
        .ceres-login-card p{color:#b8c5d2;line-height:1.5;font-size:14px}
        .ceres-login-card label{display:block;margin:18px 0 7px;font-size:12px;color:#cbd6e0}
        .ceres-login-card input{box-sizing:border-box;width:100%;padding:12px;border:1px solid #49627a;border-radius:5px;background:#0d1927;color:#fff;font-size:15px}
        .ceres-login-card button{width:100%;margin-top:22px;padding:12px;border:0;border-radius:5px;background:#376184;color:#fff;font-weight:bold;cursor:pointer}
        .ceres-login-card button:disabled{opacity:.6;cursor:wait}
        .ceres-login-error{min-height:20px;margin-top:14px;color:#ff8585;font-size:13px}
      </style>
      <form class="ceres-login-card" id="ceres-login-form">
        <div class="eyebrow">CERES INTERNAL NETWORK · PERSONNEL DIVISION</div>
        <h1>Administrator sign-in</h1>
        <p>Authorized CERES personnel only. Sign in using your registered CERES administrator account.</p>
        <label for="ceres-login-email">Account email</label>
        <input id="ceres-login-email" type="email" autocomplete="username" required>
        <label for="ceres-login-password">Password</label>
        <input id="ceres-login-password" type="password" autocomplete="current-password" required>
        <button id="ceres-login-submit" type="submit">Authenticate</button>
        <div class="ceres-login-error" id="ceres-login-error" role="alert">${escapeHtml(message)}</div>
      </form>`;
    document.body.appendChild(screen);

    $("ceres-login-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = $("ceres-login-submit");
      const errorBox = $("ceres-login-error");
      button.disabled = true;
      button.textContent = "Authenticating…";
      errorBox.textContent = "";

      const { data, error } = await client.auth.signInWithPassword({
        email: $("ceres-login-email").value.trim(),
        password: $("ceres-login-password").value
      });

      if (error) {
        errorBox.textContent = error.message;
        button.disabled = false;
        button.textContent = "Authenticate";
        return;
      }

      currentUser = data.user;
      screen.remove();
      setApplicationPageVisible(true);
      addLogoutControl();
      await loadApplications();
    });
  }

  function addLogoutControl() {
    if (document.getElementById("ceres-logout")) return;
    const button = document.createElement("button");
    button.id = "ceres-logout";
    button.type = "button";
    button.textContent = "Sign out";
    button.style.cssText = "position:fixed;right:18px;top:14px;z-index:1000;padding:9px 14px;background:#263d53;color:#fff;border:1px solid #58718a;border-radius:4px;cursor:pointer";
    button.addEventListener("click", async () => {
      await client.auth.signOut();
      currentUser = null;
      records = [];
      button.remove();
      const main = document.querySelector("main");
      if (main) main.style.visibility = "hidden";
      buildLoginScreen();
    });
    document.body.appendChild(button);
  }

  function setApplicationPageVisible(visible) {
    const main = document.querySelector("main");
    if (main) main.style.visibility = visible ? "visible" : "hidden";
  }

  function toRecord(row) {
    return {
      id: row.id,
      displayId: `CERES-APP-${String(row.id).slice(0, 8).toUpperCase()}`,
      name: row.character_name || "Unnamed applicant",
      age: row.applicant_age ?? "Not provided",
      dept: row.preferred_department || "Unspecified",
      position: row.proposed_position || "Not specified",
      background: row.background || "No background provided.",
      skills: row.skills || "No skills provided.",
      reason: row.reason_for_applying || "No reason provided.",
      email: row.contact_email || "",
      status: row.status || "pending",
      submittedAt: row.submitted_at,
      assignedDept: row.preferred_department || "",
      clearance: "1",
      notes: ""
    };
  }

  async function loadApplications() {
    showMessage("Loading applications…");
    const { data, error } = await client
      .from("personnel_applications")
      .select("*")
      .order("submitted_at", { ascending: false });

    if (error) {
      records = [];
      render();
      showMessage(
        error.code === "42501"
          ? "Your account could not access the personnel records. Confirm that this account is listed in ceres_admins."
          : `Could not load applications: ${error.message}`,
        true
      );
      return;
    }

    records = (data || []).map(toRecord);
    selectedId = records[0]?.id || null;
    render();
    addLogoutControl();

    if (!records.length) {
      showMessage("No applications are currently in the queue.");
    } else {
      showMessage(`${records.length} application record(s) loaded from the CERES database.`);
    }
  }

  function renderList() {
    const listElement = $("application-list");
    if (!listElement) return;

    const query = ($("search")?.value || "").toLowerCase();
    const filter = $("filter")?.value || "all";
    const filtered = records.filter((record) => {
      const matchesStatus = filter === "all" || record.status === filter;
      const searchable = `${record.name} ${record.displayId} ${record.dept} ${record.email}`.toLowerCase();
      return matchesStatus && searchable.includes(query);
    });

    listElement.innerHTML = filtered.length
      ? filtered.map((record) => `
        <button class="app-item ${record.id === selectedId ? "selected" : ""}" data-id="${escapeHtml(record.id)}" type="button">
          <div class="app-top">
            <span class="app-name">${escapeHtml(record.name)}</span>
            <span class="pill ${escapeHtml(record.status)}">${escapeHtml(statusText(record.status))}</span>
          </div>
          <div class="app-meta">${escapeHtml(record.displayId)} &nbsp;·&nbsp; ${escapeHtml(record.dept)}</div>
        </button>`).join("")
      : '<div class="empty"><b>No matching records</b><p>Try changing the search or status filter.</p></div>';

    listElement.querySelectorAll(".app-item").forEach((button) => {
      button.addEventListener("click", () => {
        selectedId = button.dataset.id;
        render();
      });
    });

    if ($("queue-total")) $("queue-total").textContent = `${records.length.toString().padStart(2, "0")} RECORDS`;
    if ($("count-pending")) $("count-pending").textContent = records.filter((r) => r.status === "pending").length.toString().padStart(2, "0");
    if ($("count-approved")) $("count-approved").textContent = records.filter((r) => r.status === "approved").length.toString().padStart(2, "0");
    if ($("count-revision")) $("count-revision").textContent = records.filter((r) => r.status === "revision_requested").length.toString().padStart(2, "0");
    if ($("count-rejected")) $("count-rejected").textContent = records.filter((r) => r.status === "rejected").length.toString().padStart(2, "0");
  }


 
function ensureEmployeeButton() {
  const approveButton = $("approve");
  if (!approveButton) return;

  if (!$("create-employee")) {
    const button = document.createElement("button");
    button.id = "create-employee";
    button.type = "button";
    button.textContent = "Create employee record";
    button.style.cssText = "margin:10px 0 0 8px;padding:10px 14px;background:#376184;color:#fff;border:1px solid #58718a;border-radius:4px;cursor:pointer";
    approveButton.insertAdjacentElement("afterend", button);
    button.addEventListener("click", createEmployee);
  }

  if (!$("send-invitation")) {
    const button = document.createElement("button");
    button.id = "send-invitation";
    button.type = "button";
    button.textContent = "Send employee invitation";
    button.style.cssText = "margin:10px 0 0 8px;padding:10px 14px;background:#783d46;color:#fff;border:1px solid #a45b65;border-radius:4px;cursor:pointer";
    $("create-employee").insertAdjacentElement("afterend", button);
    button.addEventListener("click", sendEmployeeInvitation);
    button.hidden = true;
  }
}

  async function createEmployee() {
    if (busy) return;
    const record = records.find((item) => item.id === selectedId);
    if (!record) {
      showMessage("Select an application first.", true);
      return;
    }
    if (record.status !== "approved") {
      showMessage("Only approved applicants can become employees.", true);
      return;
    }

    busy = true;
    showMessage("Checking employee records…");

    // Prevent duplicate employee records for the same application.
    const { data: existing, error: lookupError } = await client
      .from("employees")
      .select("id, employee_number")
      .eq("application_id", record.id)
      .maybeSingle();

    if (lookupError) {
      busy = false;
      showMessage(`Could not check existing employee records: ${lookupError.message}`, true);
      return;
    }
    if (existing) {
      busy = false;
      showMessage(`This application already has an employee record: ${existing.employee_number}.`);
      return;
    }

    const department = $("assigned-dept")?.value || record.assignedDept || record.dept;
    const clearanceText = $("clearance")?.value || record.clearance || "1";
    const clearanceMatch = String(clearanceText).match(/[1-5]/);
    const clearanceLevel = clearanceMatch ? Number(clearanceMatch[0]) : 1;

    // Generate a unique, readable employee number. The database UNIQUE
    // constraint remains the final protection against a duplicate.
    const employeeNumber = `CERES-EMP-${Date.now().toString().slice(-8)}`;

    const confirmed = window.confirm(
      `Create an employee record for ${record.name}?\n\nEmployee number: ${employeeNumber}\nDepartment: ${department}\nClearance: Level ${String(clearanceLevel).padStart(2, "0")}\n\nThis does not create a login account.`
    );
    if (!confirmed) {
      busy = false;
      showMessage("Employee creation cancelled.");
      return;
    }

    const { data: created, error: createError } = await client
      .from("employees")
      .insert({
        application_id: record.id,
        employee_number: employeeNumber,
        character_name: record.name,
        department,
        position: record.position || null,
        clearance_level: clearanceLevel,
        employment_status: "active"
      })
      .select("id, employee_number")
      .single();

    busy = false;

    if (createError) {
      showMessage(`Could not create employee record: ${createError.message}`, true);
      return;
    }

    showMessage(`Employee record created successfully: ${created.employee_number}. No login account has been created.`);
    const button = $("create-employee");
    if (button) {
      button.disabled = true;
      button.textContent = `Employee created · ${created.employee_number}`;
      button.style.opacity = "0.65";
      button.style.cursor = "default";
    }
  }

  async function sendEmployeeInvitation() {
    if (busy) return;

    const record = records.find((item) => item.id === selectedId);

    if (!record || record.status !== "approved") {
      showMessage("Only approved applicants can receive invitations.", true);
      return;
    }

    busy = true;
    showMessage("Checking employee account...");

    const { data: employee, error: lookupError } = await client
      .from("employees")
      .select("id, employee_number, auth_user_id")
      .eq("application_id", record.id)
      .maybeSingle();

    if (lookupError || !employee) {
      busy = false;
      showMessage(
        lookupError ? lookupError.message : "Create the employee record first.",
        true
      );
      return;
    }

    if (employee.auth_user_id) {
      busy = false;
      showMessage("This employee already has a linked login account.", true);
      return;
    }

    if (!window.confirm(
      `Send an invitation to ${record.name}?\n\nEmployee: ${employee.employee_number}\nEmail: ${record.email}`
    )) {
      busy = false;
      showMessage("Invitation cancelled.");
      return;
    }

    showMessage("Sending invitation...");

    const { data, error } = await client.functions.invoke(
      "invite-ceres-employee",
      { body: { employee_id: employee.id } }
    );

    busy = false;

    if (error || data?.error) {
      showMessage(`Invitation failed: ${data?.error || error.message}`, true);
      return;
    }

    showMessage(
      `Invitation sent successfully to ${record.email}.`
    );
  }

  function renderDetail() {
    ensureEmployeeButton();
    const record = records.find((item) => item.id === selectedId);
    if ($("empty-state")) $("empty-state").hidden = !!record;
    if ($("detail-content")) $("detail-content").hidden = !record;

    if (!record) {
      if ($("detail-title")) $("detail-title").textContent = "Select an application";
      if ($("detail-status")) $("detail-status").textContent = "NO SELECTION";
      return;
    }

    $("detail-title").textContent = record.name;
    $("detail-status").textContent = statusText(record.status);
    $("detail-status").className = `status ${record.status}`;
    $("detail-ref").textContent = record.displayId;
    $("candidate-name").textContent = record.name;
    $("avatar").textContent = record.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    $("candidate-meta").textContent = `AGE ${record.age}  ·  ${record.dept}`;
    $("candidate-dept").textContent = record.dept;
    $("candidate-position").textContent = record.position;
    $("candidate-background").textContent = record.background;
    $("candidate-skills").textContent = record.skills;
    $("candidate-reason").textContent = record.reason;
    if ($("assigned-dept")) $("assigned-dept").value = record.assignedDept || record.dept;

    if ($("clearance")) {
      const clearanceOptions = [...$("clearance").options];
      const matchingOption = clearanceOptions.find((option) => {
        const match = String(option.value || option.textContent).match(/[1-5]/);
        return match && Number(match[0]) === Number(record.clearance || 1);
      });
      $("clearance").value = matchingOption ? matchingOption.value : clearanceOptions[0]?.value || "";
    }
    if ($("notes")) $("notes").value = record.notes || "";
    if ($("decision-message")) $("decision-message").textContent = record.email ? `Applicant contact: ${record.email}` : "";
    const employeeButton = $("create-employee");
    if (employeeButton) {
      employeeButton.hidden = record.status !== "approved";
      employeeButton.disabled = false;
      employeeButton.textContent = "Create employee record";
    }
  }
    const employeeButton = $("create-employee");
    if (employeeButton) {
      employeeButton.hidden = record.status !== "approved";
      employeeButton.disabled = false;
      employeeButton.textContent = "Create employee record";
    }

    const invitationButton = $("send-invitation");
    if (invitationButton) {
      invitationButton.hidden = record.status !== "approved";
      invitationButton.disabled = false;
      invitationButton.textContent = "Send employee invitation";
    }
  }

  function render() {
  function render() {
    renderList();
    renderDetail();
  }

  async function decide(status) {
    if (busy) return;
    const record = records.find((item) => item.id === selectedId);
    if (!record) {
      showMessage("Select an application first.", true);
      return;
    }

    const department = $("assigned-dept")?.value || record.dept;
    const clearanceText = $("clearance")?.value || "1";
    const clearanceMatch = String(clearanceText).match(/[1-5]/);
    const clearanceLevel = clearanceMatch ? Number(clearanceMatch[0]) : 1;
    const notes = $("notes")?.value || "";

    if (status === "approved" && !window.confirm(`Approve ${record.name} for ${department} at Clearance Level ${clearanceLevel}?`)) return;
    if (status === "rejected" && !window.confirm(`Reject the application from ${record.name}?`)) return;

    busy = true;
    showMessage("Saving decision…");

    const { error: updateError } = await client
      .from("personnel_applications")
      .update({ status, reviewed_at: new Date().toISOString() })
      .eq("id", record.id);

    if (updateError) {
      busy = false;
      showMessage(`Could not update application: ${updateError.message}`, true);
      return;
    }

    const { error: historyError } = await client
      .from("review_actions")
      .insert({
        application_id: record.id,
        reviewer_id: currentUser.id,
        action: status,
        assigned_clearance: clearanceLevel,
        administrator_notes: notes
      });

    record.status = status;
    record.assignedDept = department;
    record.clearance = String(clearanceLevel);
    record.notes = notes;
    render();
    busy = false;

    if (historyError) {
      showMessage(`The application status was updated, but the review history could not be saved: ${historyError.message}`, true);
    } else {
      showMessage(`Decision saved to Supabase: ${statusText(status)}. No employee account has been created.`);
    }
  }

  async function start() {
    const main = document.querySelector("main");
    if (main) main.style.visibility = "hidden";

    if (!configUrl || !configKey || configKey === "PASTE_YOUR_SUPABASE_KEY_HERE") {
      buildLoginScreen("Supabase configuration is missing. Check supabase-config.js.");
      return;
    }
    if (!supabaseLibrary?.createClient) {
      buildLoginScreen("The Supabase library did not load. Check the script order in review.html.");
      return;
    }

    client = supabaseLibrary.createClient(configUrl, configKey);
    const { data, error } = await client.auth.getSession();
    if (error) {
      buildLoginScreen(`Could not check your session: ${error.message}`);
      return;
    }

    if (data.session?.user) {
      currentUser = data.session.user;
      setApplicationPageVisible(true);
      await loadApplications();
    } else {
      buildLoginScreen();
    }

    client.auth.onAuthStateChange((_event, session) => {
      if (!session?.user && currentUser) {
        currentUser = null;
        records = [];
        setApplicationPageVisible(false);
        document.getElementById("ceres-logout")?.remove();
        buildLoginScreen();
      }
    });
  }

  $("search")?.addEventListener("input", renderList);
  $("filter")?.addEventListener("change", renderList);
  $("approve")?.addEventListener("click", () => decide("approved"));
  $("revision")?.addEventListener("click", () => decide("revision_requested"));
  $("reject")?.addEventListener("click", () => decide("rejected"));

  start().catch((error) => {
    console.error("CERES Personnel Review initialization failed:", error);
    buildLoginScreen(`Initialization failed: ${error.message}`);
  });
})();
