
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const accessState = $("access-state");
  const protectedContent = $("protected-content");

  const IMAGE_BUCKET = "project-contributions";
  const VIDEO_BUCKET = "project-videos";
  const PROJECT_CODE = "CERES-BIO-001";

  const MAX_IMAGES = 5;
  const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

  const MAX_VIDEOS = 3;
  const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

  const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
  ];

  const ALLOWED_VIDEO_TYPES = [
    "video/mp4",
    "video/webm"
  ];

  let client;
  let currentEmployee = null;

  let selectedImages = [];
  let selectedVideos = [];

  let previewUrls = [];

  function showAccessMessage(message) {
    accessState.textContent = message;
    accessState.hidden = false;
    protectedContent.hidden = true;
  }

  const configUrl = window.CERES_SUPABASE_URL;
  const configKey = window.CERES_SUPABASE_KEY;

  if (!configUrl || !configKey || !window.supabase?.createClient) {
    showAccessMessage("Unable to connect to the CERES network.");
    return;
  }

  client = window.supabase.createClient(configUrl, configKey);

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

  function setMessage(message, type = "") {
    const element = $("contribution-message");
    if (!element) return;

    element.textContent = message;
    element.className = "contribution-message";

    if (type) element.classList.add(type);
  }

  function addParagraphs(containerId, paragraphs) {
    const container = $(containerId);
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

    if (
      !record ||
      !Array.isArray(record.abstract) ||
      !Array.isArray(record.objectives) ||
      !Array.isArray(record.observations) ||
      !Array.isArray(record.direction) ||
      !Array.isArray(record.history)
    ) {
      throw new Error("The project record is incomplete or incorrectly formatted.");
    }

    addParagraphs("abstract-content", record.abstract);
    addParagraphs("direction-content", record.direction);

    const objectives = $("objectives-content");
    objectives.replaceChildren();

    record.objectives.forEach(text => {
      const item = document.createElement("li");
      item.textContent = text;
      objectives.appendChild(item);
    });

    const observations = $("observations-content");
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

    const history = $("history-content");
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

  function clearPreviews() {
    previewUrls.forEach(url => URL.revokeObjectURL(url));
    previewUrls = [];

    $("image-preview")?.replaceChildren();
    $("video-preview")?.replaceChildren();
  }

  function createPreviewCard(file, index, type) {
    const url = URL.createObjectURL(file);
    previewUrls.push(url);

    const card = document.createElement("div");
    card.className = "preview-item";

    if (type === "image") {
      const image = document.createElement("img");
      image.src = url;
      image.alt = "Selected evidence preview";

      card.appendChild(image);
    } else {
      const video = document.createElement("video");
      video.src = url;
      video.controls = true;
      video.preload = "metadata";
      video.className = "video-preview-player";

      card.appendChild(video);
    }

    const caption = document.createElement("div");
    caption.className = "preview-caption";
    caption.textContent = file.name;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-image";
    remove.textContent = "REMOVE";

    remove.addEventListener("click", () => {
      if (type === "image") {
        selectedImages.splice(index, 1);
      } else {
        selectedVideos.splice(index, 1);
      }

      renderPreviews();
    });

    card.append(caption, remove);

    return card;
  }

  function renderPreviews() {
    clearPreviews();

    selectedImages.forEach((file, index) => {
      const card = createPreviewCard(file, index, "image");
      $("image-preview")?.appendChild(card);
    });

    selectedVideos.forEach((file, index) => {
      const card = createPreviewCard(file, index, "video");
      $("video-preview")?.appendChild(card);
    });
  }

  function handleImageSelection(event) {
    const files = Array.from(event.target.files || []);

    if (files.length > MAX_IMAGES) {
      setMessage(`Maximum ${MAX_IMAGES} images per submission.`, "error");
      event.target.value = "";
      return;
    }

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setMessage(
          "One or more files are not supported. Use JPG, PNG, WEBP, or GIF.",
          "error"
        );
        event.target.value = "";
        return;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setMessage(
          `${file.name} exceeds the 8 MB image limit.`,
          "error"
        );
        event.target.value = "";
        return;
      }
    }

    selectedImages = files;
    renderPreviews();
    event.target.value = "";

    setMessage(
      `${selectedImages.length} image(s) selected.`
    );
  }

  function getVideoType(file) {
    if (ALLOWED_VIDEO_TYPES.includes(file.type)) {
      return file.type;
    }

    const extension = file.name.split(".").pop().toLowerCase();

    if (extension === "mp4") return "video/mp4";
    if (extension === "webm") return "video/webm";

    return null;
  }

  function handleVideoSelection(event) {
    const files = Array.from(event.target.files || []);

    if (files.length > MAX_VIDEOS) {
      setMessage(`Maximum ${MAX_VIDEOS} videos per submission.`, "error");
      event.target.value = "";
      return;
    }

    for (const file of files) {
      if (!getVideoType(file)) {
        setMessage(
          "Unsupported video format. Use MP4 or WebM.",
          "error"
        );
        event.target.value = "";
        return;
      }

      if (file.size > MAX_VIDEO_SIZE) {
        setMessage(
          `${file.name} exceeds the 100 MB video limit.`,
          "error"
        );
        event.target.value = "";
        return;
      }
    }

    selectedVideos = files;
    renderPreviews();
    event.target.value = "";

    setMessage(
      `${selectedVideos.length} video(s) selected.`
    );
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(new Date(value)).toUpperCase();
  }

  function safeFileName(name) {
    return name
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(-100);
  }

  async function uploadImages() {
    const paths = [];

    for (const file of selectedImages) {
      const extension = ({
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif"
      })[file.type];

      const path =
        `${currentEmployee.id}/${crypto.randomUUID()}.${extension}`;

      const { error } = await client.storage
        .from(IMAGE_BUCKET)
        .upload(path, file, {
          contentType: file.type,
          upsert: false
        });

      if (error) throw error;

      paths.push(path);
    }

    return paths;
  }

  async function uploadVideos() {
    const paths = [];

    for (const file of selectedVideos) {
      const contentType = getVideoType(file);
      const extension = contentType === "video/webm" ? "webm" : "mp4";

      const path =
        `${currentEmployee.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;

      const { error } = await client.storage
        .from(VIDEO_BUCKET)
        .upload(path, file, {
          contentType,
          upsert: false
        });

      if (error) throw error;

      paths.push(path);
    }

    return paths;
  }

  async function submitContribution() {
    const button = $("submit-contribution");

    const type = $("contribution-type").value;
    const title = $("contribution-title").value.trim();
    const content = $("contribution-content").value.trim();

    if (!title) {
      setMessage("Please provide a record title.", "error");
      $("contribution-title").focus();
      return;
    }

    if (selectedImages.length === 0 && selectedVideos.length === 0) {
      setMessage("Please select at least one image or video.", "error");
      return;
    }

    if (selectedImages.length > MAX_IMAGES) {
      setMessage(`Maximum ${MAX_IMAGES} images per submission.`, "error");
      return;
    }

    if (selectedVideos.length > MAX_VIDEOS) {
      setMessage(`Maximum ${MAX_VIDEOS} videos per submission.`, "error");
      return;
    }

    button.disabled = true;
    button.textContent = "UPLOADING EVIDENCE...";
    setMessage("Uploading your evidence to the secure CERES archive...");

    try {
      const imagePaths = await uploadImages();
      const videoPaths = await uploadVideos();

      const { error } = await client
        .from("project_contributions")
        .insert({
          document_code: PROJECT_CODE,
          employee_id: currentEmployee.id,
          contribution_type: type,
          title,
          content,
          image_paths: imagePaths,
          video_paths: videoPaths,
          status: "pending"
        });

      if (error) {
        console.error("Contribution submission failed:", error);
        throw error;
      }

      $("contribution-title").value = "";
      $("contribution-content").value = "";
      $("contribution-type").value = "Observation";

      selectedImages = [];
      selectedVideos = [];
      clearPreviews();

      setMessage(
        "SUBMISSION RECEIVED — Your evidence is awaiting administrative review. It will appear in the gallery only if approved.",
        "success"
      );

    } catch (error) {
      console.error("Evidence upload error:", error);

      setMessage(
        error.message
          ? `Submission failed: ${error.message}`
          : "Submission failed. Please contact CERES Administration.",
        "error"
      );
    } finally {
      button.disabled = false;
      button.textContent = "SUBMIT EVIDENCE FOR REVIEW";
    }
  }

  async function getSignedUrls(bucket, paths) {
    const urls = {};

    if (!paths || paths.length === 0) return urls;

    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUrls(paths, 3600);

    if (error) {
      console.error(`Evidence access error (${bucket}):`, error);
      return urls;
    }

    (data || []).forEach(item => {
      if (item.path && item.signedUrl) {
        urls[item.path] = item.signedUrl;
      }
    });

    return urls;
  }

  async function loadApprovedContributions() {
    const container = $("approved-contributions");

    container.replaceChildren();

    const { data, error } = await client
      .from("project_contributions")
      .select(`
        id,
        contribution_type,
        title,
        content,
        image_paths,
        video_paths,
        submitted_at
      `)
      .eq("document_code", PROJECT_CODE)
      .eq("status", "approved")
      .order("submitted_at", { ascending: false });

    if (error) {
      console.error("Approved contributions lookup failed:", error);

      const message = document.createElement("div");
      message.className = "contribution-empty";
      message.textContent = "UNABLE TO RETRIEVE APPROVED CONTRIBUTIONS.";

      container.appendChild(message);
      return;
    }

    if (!data || data.length === 0) {
      const empty = document.createElement("div");
      empty.className = "contribution-empty";
      empty.textContent = "NO APPROVED PERSONNEL CONTRIBUTIONS ON FILE.";

      container.appendChild(empty);
      return;
    }

    const allImagePaths = data.flatMap(entry => entry.image_paths || []);
    const allVideoPaths = data.flatMap(entry => entry.video_paths || []);

    const imageUrls = await getSignedUrls(
      IMAGE_BUCKET,
      allImagePaths
    );

    const videoUrls = await getSignedUrls(
      VIDEO_BUCKET,
      allVideoPaths
    );

    data.forEach(entry => {
      const card = document.createElement("article");
      card.className = "contribution-entry";

      const meta = document.createElement("div");
      meta.className = "entry-meta";
      meta.textContent =
        `${entry.contribution_type.toUpperCase()} / ${formatDate(entry.submitted_at)}`;

      const heading = document.createElement("h3");
      heading.textContent = entry.title;

      card.append(meta, heading);

      if (entry.content) {
        const description = document.createElement("p");
        description.textContent = entry.content;
        card.appendChild(description);
      }

      const gallery = document.createElement("div");
      gallery.className = "approved-gallery";

      (entry.image_paths || []).forEach(path => {
        const url = imageUrls[path];
        if (!url) return;

        const imageCard = document.createElement("div");
        imageCard.className = "gallery-item";

        const image = document.createElement("img");
        image.src = url;
        image.alt = "Approved CERES research evidence";
        image.loading = "lazy";

        const caption = document.createElement("div");
        caption.className = "gallery-caption";
        caption.textContent = "APPROVED EVIDENCE";

        imageCard.append(image, caption);
        gallery.appendChild(imageCard);
      });

      (entry.video_paths || []).forEach(path => {
        const url = videoUrls[path];
        if (!url) return;

        const videoCard = document.createElement("div");
        videoCard.className = "gallery-item video-gallery-item";

        const video = document.createElement("video");
        video.src = url;
        video.controls = true;
        video.preload = "metadata";
        video.className = "approved-video";
        video.setAttribute("aria-label", "Approved CERES video evidence");

        const caption = document.createElement("div");
        caption.className = "gallery-caption";
        caption.textContent = "APPROVED VIDEO EVIDENCE";

        videoCard.append(video, caption);
        gallery.appendChild(videoCard);
      });

      card.appendChild(gallery);
      container.appendChild(card);
    });
  }

  async function loadProject() {
    accessState.textContent = "RESTORING SECURE CERES SESSION...";

    const session = await waitForInitialSession();

    if (!session) {
      window.location.replace("index.html");
      return;
    }

    accessState.textContent = "VERIFYING PERSONNEL AUTHORIZATION...";

    const { data: employee, error: employeeError } = await client
      .from("employees")
      .select(`
        id,
        employee_number,
        character_name,
        clearance_level,
        employment_status
      `)
      .eq("auth_user_id", session.user.id)
      .maybeSingle();

    if (employeeError || !employee || employee.employment_status !== "active") {
      console.error("Employee verification failed:", employeeError);

      showAccessMessage(
        "ACCESS DENIED — An active CERES personnel record could not be verified."
      );
      return;
    }

    currentEmployee = employee;

    accessState.textContent = "VERIFYING DOCUMENT CLEARANCE...";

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
      .eq("document_code", PROJECT_CODE)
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

      $("project-title").textContent = data.title;
      $("project-status").textContent = data.document_status.toUpperCase();
      $("project-clearance").textContent =
        `LEVEL ${String(data.minimum_clearance).padStart(2, "0")}`;
      $("project-department").textContent = data.department.toUpperCase();

      accessState.hidden = true;
      protectedContent.hidden = false;

      $("contribution-images")?.addEventListener(
        "change",
        handleImageSelection
      );

      $("contribution-videos")?.addEventListener(
        "change",
        handleVideoSelection
      );

      $("submit-contribution").addEventListener(
        "click",
        submitContribution
      );

      setMessage(
        `Submission interface ready. Personnel record: ${employee.employee_number}.`
      );

      await loadApprovedContributions();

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
