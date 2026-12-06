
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

  // Wait until Supabase has restored the saved login session.
  function waitForInitialSession() {
    return new Promise((resolve, reject) => {
      let settled = false;
      let subscription;

      const finish = (session, error = null) => {
        if (settled) return;
        settled = true;

        window.clearTimeout(timeout);
        subscription?.unsubscribe();

        if (error) reject(error);
        else resolve(session);
      };

      const timeout = window.setTimeout(async () => {
        try {
          const { data, error } = await client.auth.getSession();
          finish(data?.session ?? null, error);
        } catch (error) {
          finish(null, error);
        }
      }, 10000);

      const { data } = client.auth.onAuthStateChange(
        (event, session) => {
          if (event === "INITIAL_SESSION") {
            finish(session);
          }
        }
      );

      subscription = data.subscription;
    });
  }

  async function loadEmployee() {
    showMessage("Restoring secure personnel session...");

    const session = await waitForInitialSession();

    if (!session) {
      window.location.href = "index.html";
      return;
    }

    showMessage("Verifying employee credentials...");

    const user = session.user;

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
      showMessage(
        "Unable to retrieve personnel records. Contact Administration.",
        true
      );
      return;
    }

    if (!employee) {
      showMessage(
        "No employee record is linked to this account. Contact Administration.",
        true
      );
      return;
    }

    if (employee.employment_status !== "active") {
      showMessage(
        "Account access is currently suspended. Contact Administration.",
        true
      );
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
    showMessage(
      "An unexpected network error occurred. Please refresh and try again.",
      true
    );
  });
})();
