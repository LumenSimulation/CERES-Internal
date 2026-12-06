
(() => {
  "use strict";

  const accessState = document.getElementById("access-state");
  const protectedContent = document.getElementById("protected-content");

  const showAccessMessage = (message) => {
    accessState.textContent = message;
    accessState.hidden = false;
    protectedContent.hidden = true;
  };

  const configUrl = window.CERES_SUPABASE_URL;
  const configKey = window.CERES_SUPABASE_KEY;

  if (!configUrl || !configKey || !window.supabase?.createClient) {
    showAccessMessage("Unable to connect to the CERES network.");
    return;
  }

  const client = window.supabase.createClient(configUrl, configKey);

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

  function addParagraphs(containerId, paragraphs) {
    const container = document.getElementById(containerId);
    container.replaceChildren();

    paragraphs.forEach(text => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      container.appendChild(paragraph);
    });
  }

  function loadProjectContent(content) {
    let record;

    try {
      record = typeof content === "string"
        ? JSON.parse(content)
        : content;
    } catch {
      throw new Error("The project record content could not be read.");
    }

    if (!record || !Array.isArray(record.abstract) ||
        !Array.isArray(record.objectives) ||
        !Array.isArray(record.observations) ||
        !Array.isArray(record.direction) ||
        !Array.isArray(record.history)) {
      throw new Error("The project record is incomplete or incorrectly formatted.");
    }

    addParagraphs("abstract-content", record.abstract);
    addParagraphs("direction-content", record.direction);

    const objectives = document.getElementById("objectives-content");
    objectives.replaceChildren();

    record.objectives.forEach(text => {
      const item = document.createElement("li");
      item.textContent = text;
      objectives.appendChild(item);
    });

    const observations = document.getElementById("observations-content");
    observations.replaceChildren();

    record.observations.forEach(entry => {
      const box = document.createElement("div");
      box.className = "observation";

      const label = document.createElement("span");
      label.textContent = entry.label;

      const paragraph = document.createElement("p");
      paragraph.textContent = entry.text;

      box.append(label, paragraph);
      observations.appendChild(box);
    });

    const history = document.getElementById("history-content");
    history.replaceChildren();

    record.history.forEach(entry => {
      const item = document.createElement("div");

      const date = document.createElement("time");
      date.textContent = entry.date;

      const title = document.createElement("b");
      title.textContent = entry.title;

      const detail = document.createElement("small");
      detail.textContent = entry.detail;

      item.append(date, title, detail);
      history.appendChild(item);
    });
  }

  async function loadProject() {
    accessState.textContent = "RESTORING SECURE CERES SESSION...";

    const session = await waitForInitialSession();

    if (!session) {
      window.location.replace("index.html");
      return;
    }

    accessState.textContent = "VERIFYING DOCUMENT CLEARANCE...";

    // Supabase RLS checks the employee's actual clearance.
    // Unauthorized records are not returned to this browser.
    const { data, error } = await client
      .from("library_documents")
      .select(`
        document_code,
        title,
        department,
        document_status,
        minimum_clearance,
        content
      `)
      .eq("document_code", "CERES-BIO-001")
      .eq("published", true)
      .maybeSingle();

    if (error) {
      console.error("Project record lookup failed:", error);
      showAccessMessage(
        "Unable to verify document authorization. Please refresh or contact Administration."
      );
      return;
    }

    if (!data) {
      showAccessMessage(
        "ACCESS DENIED — This record is unavailable or your personnel clearance is insufficient."
      );
      return;
    }

    try {
      loadProjectContent(data.content);

      document.getElementById("project-title").textContent = data.title;
      document.getElementById("project-status").textContent =
        data.document_status.toUpperCase();

      document.getElementById("project-clearance").textContent =
        `LEVEL ${String(data.minimum_clearance).padStart(2, "0")}`;

      document.getElementById("project-department").textContent =
        data.department.toUpperCase();

      accessState.hidden = true;
      protectedContent.hidden = false;

      document.querySelectorAll('.rail-card a[href^="#"]').forEach(link => {
        link.addEventListener("click", event => {
          const target = document.querySelector(link.getAttribute("href"));

          if (target) {
            event.preventDefault();
            target.scrollIntoView({
              behavior: "smooth",
              block: "start"
            });
          }
        });
      });

    } catch (error) {
      console.error("Project content error:", error);
      showAccessMessage(
        "The authorized record could not be displayed. Contact Administration."
      );
    }
  }

  loadProject().catch(error => {
    console.error("CERES project page error:", error);
    showAccessMessage(
      "A network error occurred while restoring your secure session. Please refresh."
    );
  });
})();
