
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const showMessage = (message, isError = false) => {
    const box = $("message");
    if (box) {
      box.textContent = message;
      box.style.color = isError ? "#ff8585" : "";
    }
  };

  const configUrl = window.CERES_SUPABASE_URL;
  const configKey = window.CERES_SUPABASE_KEY;

  if (!configUrl || !configKey || !window.supabase?.createClient) {
    showMessage("Unable to connect to the CERES network.", true);
    return;
  }

  const client = window.supabase.createClient(configUrl, configKey);

  async function loadEmployee() {
    showMessage("Verifying employee credentials...");

    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError || !sessionData.session) {
      window.location.href = "index.html";
      return;
    }

    const user = sessionData.session.user;

    const { data: employee, error } = await client
      .from("employees")
      .select(`
        employee_number,
        character_name,
        department,
        position,
        clearance_level,
        employment_status,
        auth_user_id
      `)
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Employee lookup failed:", error);
      showMessage("Unable to retrieve personnel records. Contact Administration.", true);
      return;
    }

    if (!employee) {
      showMessage("No employee record is linked to this account. Contact Administration.", true);
      return;
    }

    if (employee.employment_status !== "active") {
      showMessage("Account access is currently suspended. Contact Administration.", true);
      return;
    }

    $("employee-name").textContent = employee.character_name;
    $("employee-number").textContent =
      `EMPLOYEE ID: ${employee.employee_number}`;

    $("avatar").textContent = employee.character_name
      .split(/\s+/)
      .map(part => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    $("clearance-level").textContent =
      `LEVEL ${String(employee.clearance_level).padStart(2, "0")}`;

    $("department").textContent = employee.department;
    $("position").textContent = employee.position || "Not assigned";
    $("employment-status").textContent =
      employee.employment_status.toUpperCase();

    showMessage("Personnel credentials verified.");
  }

  $("logout")?.addEventListener("click", async () => {
    await client.auth.signOut();
    window.location.href = "index.html";
  });

  loadEmployee().catch(error => {
    console.error("CERES dashboard error:", error);
    showMessage("An unexpected network error occurred.", true);
  });
})();
