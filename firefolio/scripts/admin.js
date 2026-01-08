import { db, auth, firestore, firebaseAuth, isConfigured } from "./firebaseClient.js";

const {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  serverTimestamp
} = firestore;

const { signInWithEmailAndPassword, onAuthStateChanged, signOut } = firebaseAuth;

const configAlert = document.querySelector("[data-config-alert]");
const loginForm = document.getElementById("login-form");
const logoutBtn = document.getElementById("logout-btn");
const dashboardSection = document.getElementById("dashboard");
const authPanel = document.getElementById("auth-panel");
const sessionPanel = document.getElementById("session-panel");
const metricBoard = document.getElementById("metric-board");

const projectsList = document.getElementById("projects-list");
const journalList = document.getElementById("journal-list");
const testimonialList = document.getElementById("testimonial-list-admin");
const inquiryList = document.getElementById("inquiry-list");

const projectForm = document.getElementById("project-form");
const journalForm = document.getElementById("journal-form");
const testimonialForm = document.getElementById("testimonial-form");

const metricProjects = document.getElementById("metric-projects");
const metricJournal = document.getElementById("metric-journal");
const metricTestimonials = document.getElementById("metric-testimonials");
const metricInquiries = document.getElementById("metric-inquiries");

const authStatusBadge = document.getElementById("auth-status");
const sidebarLinks = document.querySelectorAll(".sidebar__link");

const STATUS = {
  authenticated: "Signed in",
  anonymous: "Signed out"
};

const setBadge = (isAuthed) => {
  if (!authStatusBadge) return;
  authStatusBadge.textContent = isAuthed ? STATUS.authenticated : STATUS.anonymous;
  authStatusBadge.classList.toggle("status-badge--signed-in", isAuthed);
  authStatusBadge.classList.toggle("status-badge--signed-out", !isAuthed);
};

const guardUnavailable = () => {
  setBadge(false);
  if (configAlert) configAlert.hidden = false;

  [projectForm, journalForm, testimonialForm].forEach((form) => {
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const feedback = form.querySelector(".form-feedback");
      if (feedback) {
        feedback.className = "form-feedback alert alert--error";
        feedback.textContent = "Firebase config पूरा होने के बाद ही फ़ॉर्म काम करेगा।";
      }
    });
  });

  [projectsList, journalList, testimonialList, inquiryList].forEach((node) => {
    if (!node) return;
    node.innerHTML = "";
    const message = document.createElement("div");
    message.className = "alert";
    message.textContent = "Firebase keys pending हैं। config.js में Web app config जोड़ें।";
    node.append(message);
  });

  if (metricProjects) metricProjects.textContent = "--";
  if (metricJournal) metricJournal.textContent = "--";
  if (metricTestimonials) metricTestimonials.textContent = "--";
  if (metricInquiries) metricInquiries.textContent = "--";

  loginForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const feedback = loginForm.querySelector(".form-feedback");
    if (feedback) {
      feedback.className = "form-feedback alert alert--error";
      feedback.textContent = "Firebase config पूरा करें फिर दोबारा लॉगिन करें।";
    }
  });
};

const setMetric = (el, value) => {
  if (el) el.textContent = value;
};

const renderListMessage = (container, message, type = "alert") => {
  if (!container) return;
  container.innerHTML = "";
  const node = document.createElement("div");
  node.className = type.includes("alert") ? type : `alert ${type}`;
  node.textContent = message;
  container.append(node);
};

const createButton = (text, variant = "button--ghost") => {
  const btn = document.createElement("button");
  btn.className = `button ${variant}`;
  btn.type = "button";
  btn.textContent = text;
  return btn;
};

const createProjectRow = ({ id, data }) => {
  const item = document.createElement("div");
  item.className = "table-card";
  item.innerHTML = `
    <header class="table-card__header">
      <div>
        <h3>${data.title || "Untitled"}</h3>
        <p>${data.tagline || ""}</p>
      </div>
      <span class="tag">${data.stack || ""}</span>
    </header>
    <p>${data.description || ""}</p>
    <footer class="table-card__footer">
      <div class="table-card__links">
        ${data.liveUrl ? `<a href="${data.liveUrl}" target="_blank" rel="noopener">Live</a>` : ""}
        ${data.repoUrl ? `<a href="${data.repoUrl}" target="_blank" rel="noopener">Repo</a>` : ""}
      </div>
    </footer>
  `;
  const actions = document.createElement("div");
  actions.className = "action-row";
  const deleteBtn = createButton("Delete", "button--ghost");
  deleteBtn.dataset.id = id;
  deleteBtn.dataset.collection = "projects";
  deleteBtn.classList.add("js-delete");
  actions.append(deleteBtn);
  item.append(actions);
  return item;
};

const createJournalRow = ({ id, data }) => {
  const item = document.createElement("div");
  item.className = "table-card";
  item.innerHTML = `
    <header class="table-card__header">
      <h3>${data.title || "Untitled"}</h3>
      ${data.publishedOn ? `<span class="tag">${data.publishedOn}</span>` : ""}
    </header>
    <p>${data.summary || ""}</p>
    <p class="table-card__meta">${data.readingTime || ""} मिनट पढ़ने का समय</p>
  `;
  const actions = document.createElement("div");
  actions.className = "action-row";
  const deleteBtn = createButton("Delete", "button--ghost");
  deleteBtn.dataset.id = id;
  deleteBtn.dataset.collection = "journalEntries";
  deleteBtn.classList.add("js-delete");
  actions.append(deleteBtn);
  item.append(actions);
  return item;
};

const createTestimonialRow = ({ id, data }) => {
  const item = document.createElement("div");
  item.className = "table-card";
  item.innerHTML = `
    <header class="table-card__header">
      <h3>${data.client || "Anonymous"}</h3>
      <span class="tag">${data.role || ""}</span>
    </header>
    <blockquote>“${data.quote || ""}”</blockquote>
  `;
  const actions = document.createElement("div");
  actions.className = "action-row";
  const deleteBtn = createButton("Delete", "button--ghost");
  deleteBtn.dataset.id = id;
  deleteBtn.dataset.collection = "testimonials";
  deleteBtn.classList.add("js-delete");
  actions.append(deleteBtn);
  item.append(actions);
  return item;
};

const createInquiryRow = ({ data }) => {
  const item = document.createElement("div");
  item.className = "table-card";
  const submitted = data.submittedAt?.toDate?.()
    ? data.submittedAt.toDate().toLocaleString()
    : "Pending timestamp";
  item.innerHTML = `
    <header class="table-card__header">
      <h3>${data.name}</h3>
      <span class="tag">${data.interest || ""}</span>
    </header>
    <p>${data.message || ""}</p>
    <footer class="table-card__footer">
      <span>${data.email || ""}</span>
      <span class="table-card__meta">${submitted}</span>
    </footer>
  `;
  return item;
};

const loadCollection = async ({
  collectionName,
  container,
  order = ["createdAt", "desc"],
  builder,
  metricEl,
  limitCount
}) => {
  if (!db || !container) return;
  container.innerHTML = "<div class=\"loader\"></div>";
  try {
    const constraints = [orderBy(order[0], order[1])];
    if (limitCount) constraints.push(limit(limitCount));
    const snapshot = await getDocs(query(collection(db, collectionName), ...constraints));
    container.innerHTML = "";
    if (snapshot.empty) {
      renderListMessage(container, `${collectionName} में अभी डेटा नहीं है।`, "alert");
      setMetric(metricEl, "0");
      return [];
    }
    const items = snapshot.docs.map((docSnap) => ({ id: docSnap.id, data: docSnap.data() }));
    items.forEach((entry) => container.append(builder(entry)));
    setMetric(metricEl, items.length);
    return items;
  } catch (error) {
    console.error(`Error loading ${collectionName}`, error);
    renderListMessage(container, `${collectionName} लोड नहीं हो पाया।`, "alert alert--error");
    setMetric(metricEl, "--");
    return [];
  }
};

const refreshAll = async () => {
  const [projects] = await Promise.all([
    loadCollection({
      collectionName: "projects",
      container: projectsList,
      order: ["order", "asc"],
      builder: createProjectRow,
      metricEl: metricProjects
    }),
    loadCollection({
      collectionName: "journalEntries",
      container: journalList,
      order: ["publishedOn", "desc"],
      builder: createJournalRow,
      metricEl: metricJournal,
      limitCount: 10
    }),
    loadCollection({
      collectionName: "testimonials",
      container: testimonialList,
      order: ["createdAt", "desc"],
      builder: createTestimonialRow,
      metricEl: metricTestimonials,
      limitCount: 10
    }),
    loadCollection({
      collectionName: "inquiries",
      container: inquiryList,
      order: ["submittedAt", "desc"],
      builder: createInquiryRow,
      metricEl: metricInquiries,
      limitCount: 20
    })
  ]);
  return projects;
};

const handleDelete = async (collectionName, recordId) => {
  if (!db) return;
  const ok = confirm("क्या आप सच में इस प्रविष्टि को हटाना चाहते हैं?");
  if (!ok) return;
  try {
    await deleteDoc(doc(db, collectionName, recordId));
    await refreshAll();
  } catch (error) {
    console.error("Error deleting document", error);
    alert("हटाने में समस्या आई। console देखें।");
  }
};

const attachDeleteHandlers = () => {
  document.body.addEventListener("click", (event) => {
    const target = event.target.closest(".js-delete");
    if (!target) return;
    const collectionName = target.dataset.collection;
    const recordId = target.dataset.id;
    if (collectionName && recordId) {
      handleDelete(collectionName, recordId);
    }
  });
};

const handleProjectSubmit = () => {
  if (!projectForm) return;
  projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!db) return;
    const feedback = projectForm.querySelector(".form-feedback");
    try {
      const formData = new FormData(projectForm);
      const payload = {
        title: formData.get("title"),
        tagline: formData.get("tagline"),
        description: formData.get("description"),
        stack: formData.get("stack"),
        impact: formData.get("impact"),
        liveUrl: formData.get("liveUrl"),
        repoUrl: formData.get("repoUrl"),
        order: Number(formData.get("order")) || 1,
        createdAt: serverTimestamp()
      };
      if (feedback) {
        feedback.className = "form-feedback alert";
        feedback.textContent = "सेव किया जा रहा है...";
      }
      await addDoc(collection(db, "projects"), payload);
      projectForm.reset();
      if (feedback) {
        feedback.className = "form-feedback alert alert--success";
        feedback.textContent = "नया प्रोजेक्ट सेव हो गया।";
      }
      await refreshAll();
    } catch (error) {
      console.error("Error adding project", error);
      if (feedback) {
        feedback.className = "form-feedback alert alert--error";
        feedback.textContent = error.message || "प्रोजेक्ट सेव नहीं हो पाया।";
      }
    }
  });
};

const handleJournalSubmit = () => {
  if (!journalForm) return;
  journalForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!db) return;
    const feedback = journalForm.querySelector(".form-feedback");
    try {
      const formData = new FormData(journalForm);
      const payload = {
        title: formData.get("title"),
        summary: formData.get("summary"),
        readingTime: Number(formData.get("readingTime")) || 5,
        publishedOn: formData.get("publishedOn"),
        createdAt: serverTimestamp()
      };
      if (feedback) {
        feedback.className = "form-feedback alert";
        feedback.textContent = "सेव किया जा रहा है...";
      }
      await addDoc(collection(db, "journalEntries"), payload);
      journalForm.reset();
      if (feedback) {
        feedback.className = "form-feedback alert alert--success";
        feedback.textContent = "Journal entry सेव हो गई।";
      }
      await refreshAll();
    } catch (error) {
      console.error("Error adding journal", error);
      if (feedback) {
        feedback.className = "form-feedback alert alert--error";
        feedback.textContent = error.message || "सेव नहीं हो पाया।";
      }
    }
  });
};

const handleTestimonialSubmit = () => {
  if (!testimonialForm) return;
  testimonialForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!db) return;
    const feedback = testimonialForm.querySelector(".form-feedback");
    try {
      const formData = new FormData(testimonialForm);
      const payload = {
        client: formData.get("client"),
        role: formData.get("role"),
        quote: formData.get("quote"),
        createdAt: serverTimestamp()
      };
      if (feedback) {
        feedback.className = "form-feedback alert";
        feedback.textContent = "सेव किया जा रहा है...";
      }
      await addDoc(collection(db, "testimonials"), payload);
      testimonialForm.reset();
      if (feedback) {
        feedback.className = "form-feedback alert alert--success";
        feedback.textContent = "Testimonial सेव हुआ।";
      }
      await refreshAll();
    } catch (error) {
      console.error("Error adding testimonial", error);
      if (feedback) {
        feedback.className = "form-feedback alert alert--error";
        feedback.textContent = error.message || "सेव नहीं हो पाया।";
      }
    }
  });
};

const handleLogin = () => {
  if (!loginForm) return;
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!auth || !isConfigured) return;
    const formData = new FormData(loginForm);
    const email = formData.get("email");
    const password = formData.get("password");
    const feedback = loginForm.querySelector(".form-feedback");
    try {
      if (feedback) {
        feedback.className = "form-feedback alert";
        feedback.textContent = "लॉगिन किया जा रहा है...";
      }
      await signInWithEmailAndPassword(auth, email, password);
      if (feedback) {
        feedback.className = "form-feedback alert alert--success";
        feedback.textContent = "लॉगिन सफल।";
      }
    } catch (error) {
      console.error("Login error", error);
      if (feedback) {
        feedback.className = "form-feedback alert alert--error";
        feedback.textContent = error.message || "लॉगिन विफल हुआ।";
      }
    }
  });
};

const handleLogout = () => {
  logoutBtn?.addEventListener("click", async () => {
    if (!auth) return;
    await signOut(auth);
  });
};

const toggleAuthState = (user) => {
  const isAuthed = Boolean(user);
  setBadge(isAuthed);
  if (configAlert) configAlert.hidden = true;
  if (dashboardSection) dashboardSection.hidden = !isAuthed;
  if (authPanel) authPanel.hidden = isAuthed;
  if (sessionPanel) sessionPanel.hidden = !isAuthed;
  if (logoutBtn) logoutBtn.hidden = !isAuthed;
};

const watchSidebar = () => {
  sidebarLinks.forEach((link) => {
    link.addEventListener("click", () => {
      sidebarLinks.forEach((l) => l.classList.remove("is-active"));
      link.classList.add("is-active");
    });
  });
};

const bootstrap = () => {
  if (!isConfigured || !db || !auth) {
    guardUnavailable();
    return;
  }

  handleLogin();
  handleLogout();
  attachDeleteHandlers();
  handleProjectSubmit();
  handleJournalSubmit();
  handleTestimonialSubmit();
  watchSidebar();

  onAuthStateChanged(auth, async (user) => {
    toggleAuthState(user);
    if (user) {
      await refreshAll();
    } else {
      setMetric(metricProjects, "--");
      setMetric(metricJournal, "--");
      setMetric(metricTestimonials, "--");
      setMetric(metricInquiries, "--");
      [projectsList, journalList, testimonialList, inquiryList].forEach((node) => {
        if (node) node.innerHTML = "";
      });
    }
  });
};

bootstrap();
