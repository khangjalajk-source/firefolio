import { db, firestore, isConfigured } from "./firebaseClient.js";

const {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  addDoc,
  serverTimestamp
} = firestore;

const configAlert = document.querySelector("[data-config-alert]");
const projectGrid = document.getElementById("project-grid");
const journalGrid = document.getElementById("journal-grid");
const testimonialList = document.getElementById("testimonial-list");
const dashboardFeed = document.getElementById("dashboard-feed");
const contactForm = document.getElementById("contact-form");
const contactFeedback = contactForm?.querySelector(".form-feedback");
const yearEl = document.getElementById("year");

if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

const showConfigAlert = () => {
  if (configAlert) {
    configAlert.hidden = false;
  }
  if (projectGrid) {
    projectGrid.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "alert alert--error";
    msg.textContent = "Firebase config missing है। config.js बनाएँ ताकि projects दिखें।";
    projectGrid.append(msg);
  }
  if (journalGrid) {
    journalGrid.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "alert alert--error";
    msg.textContent = "Firebase सेटअप पूरा होने पर journal एंट्रीज़ दिखाई देंगी।";
    journalGrid.append(msg);
  }
  if (testimonialList) {
    testimonialList.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "alert alert--error";
    msg.textContent = "Firebase configure करें ताकि testimonials लोड हों।";
    testimonialList.append(msg);
  }
  if (dashboardFeed) {
    dashboardFeed.innerHTML = "";
    const msg = document.createElement("article");
    msg.className = "tile";
    msg.innerHTML = `<span class="tile__label">Config</span><strong>Firebase keys pending</strong><small>config.js में Web app config डालें</small>`;
    dashboardFeed.append(msg);
  }
  contactForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (contactFeedback) {
      contactFeedback.className = "form-feedback alert alert--error";
      contactFeedback.textContent = "Firebase config पूरा करें, तभी फ़ॉर्म काम करेगा।";
    }
  });
};

const createProjectCard = (doc) => {
  const data = doc.data();
  const card = document.createElement("article");
  card.className = "project-card";
  card.innerHTML = `
    <div class="project-card__header">
      <h3>${data.title || "Untitled"}</h3>
      ${data.tag ? `<span class="project-card__tag">${data.tag}</span>` : ""}
    </div>
    <p>${data.description || ""}</p>
    <div class="project-card__metrics">
      ${data.stack ? `<span>${data.stack}</span>` : ""}
      ${data.impact ? `<span>${data.impact}</span>` : ""}
    </div>
    <div class="project-card__footer">
      ${data.liveUrl ? `<a class="button button--primary" href="${data.liveUrl}" target="_blank" rel="noopener">Live देखें</a>` : ""}
      ${data.repoUrl ? `<a class="button button--ghost" href="${data.repoUrl}" target="_blank" rel="noopener">Repo</a>` : ""}
    </div>
  `;
  return card;
};

const createJournalCard = (doc) => {
  const data = doc.data();
  const card = document.createElement("article");
  card.className = "journal-card";
  const dateLabel = data.publishedOn
    ? new Date(data.publishedOn).toLocaleDateString()
    : "Scheduled";
  card.innerHTML = `
    <span class="journal-card__date">${dateLabel}</span>
    <h3>${data.title || "Untitled"}</h3>
    <p>${data.summary || ""}</p>
    ${data.readingTime ? `<p>${data.readingTime} मिनट • पढ़ने का समय</p>` : ""}
  `;
  return card;
};

const createTestimonialCard = (doc) => {
  const data = doc.data();
  const card = document.createElement("article");
  card.className = "testimonial-card";
  card.innerHTML = `
    <p>“${data.quote || ""}”</p>
    <div>
      <strong>${data.client || "Anonymous"}</strong>
      <p>${data.role || ""}</p>
    </div>
  `;
  return card;
};

const updateDashboardTiles = ({ latestProject, availabilityText, activeEngagement }) => {
  if (!dashboardFeed) return;
  dashboardFeed.innerHTML = "";

  const tiles = [
    {
      label: "Latest deployment",
      title: latestProject?.title || "Awaiting project",
      hint: latestProject?.impact || "Firestore से पहला प्रोजेक्ट जोड़ें"
    },
    {
      label: "Availability",
      title: availabilityText || "Slots खुलने पर अपडेट",
      hint: "कैलेंडर अपडेट Firebase से sync किया जा सकता है"
    },
    {
      label: "Currently pairing with",
      title: activeEngagement || "Project pipeline open",
      hint: "Realtime status Firestore से derive करें"
    }
  ];

  tiles.forEach((tile) => {
    const node = document.createElement("article");
    node.className = "tile";
    node.innerHTML = `
      <span class="tile__label">${tile.label}</span>
      <strong>${tile.title}</strong>
      <small>${tile.hint}</small>
    `;
    dashboardFeed.append(node);
  });
};

const loadProjects = async () => {
  if (!projectGrid || !db) return;
  projectGrid.innerHTML = "<div class=\"loader\"></div>";
  try {
    const snapshot = await getDocs(
      query(collection(db, "projects"), orderBy("order", "asc"))
    );
    projectGrid.innerHTML = "";
    if (snapshot.empty) {
      const msg = document.createElement("div");
      msg.className = "alert";
      msg.textContent = "Projects कलेक्शन खाली है। Admin panel से पहला प्रोजेक्ट जोड़ें।";
      projectGrid.append(msg);
      updateDashboardTiles({ latestProject: null });
      return;
    }
    const docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    docs.forEach((docSnap) => {
      projectGrid.append(createProjectCard({ data: () => docSnap }));
    });
    updateDashboardTiles({ latestProject: docs[0] });
  } catch (error) {
    console.error("Error loading projects", error);
    projectGrid.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "alert alert--error";
    msg.textContent = "Projects लोड करने में त्रुटि हुई।";
    projectGrid.append(msg);
  }
};

const loadJournal = async () => {
  if (!journalGrid || !db) return;
  journalGrid.innerHTML = "<div class=\"loader\"></div>";
  try {
    const snapshot = await getDocs(
      query(collection(db, "journalEntries"), orderBy("publishedOn", "desc"), limit(6))
    );
    journalGrid.innerHTML = "";
    if (snapshot.empty) {
      const msg = document.createElement("div");
      msg.className = "alert";
      msg.textContent = "Journal entries अभी उपलब्ध नहीं हैं।";
      journalGrid.append(msg);
      return;
    }
    snapshot.forEach((doc) => journalGrid.append(createJournalCard(doc)));
  } catch (error) {
    console.error("Error loading journal", error);
    journalGrid.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "alert alert--error";
    msg.textContent = "Journal लोड करने में समस्या।";
    journalGrid.append(msg);
  }
};

const loadTestimonials = async () => {
  if (!testimonialList || !db) return;
  testimonialList.innerHTML = "<div class=\"loader\"></div>";
  try {
    const snapshot = await getDocs(
      query(collection(db, "testimonials"), orderBy("createdAt", "desc"), limit(5))
    );
    testimonialList.innerHTML = "";
    if (snapshot.empty) {
      const msg = document.createElement("div");
      msg.className = "alert";
      msg.textContent = "Testimonials जोड़ें ताकि social proof दिखे।";
      testimonialList.append(msg);
      updateDashboardTiles({ latestProject: null, activeEngagement: "Clients TBD" });
      return;
    }
    const docs = snapshot.docs.map((doc) => doc);
    docs.forEach((doc) => testimonialList.append(createTestimonialCard(doc)));
    updateDashboardTiles({ activeEngagement: docs[0]?.data()?.client });
  } catch (error) {
    console.error("Error loading testimonials", error);
    testimonialList.innerHTML = "";
    const msg = document.createElement("div");
    msg.className = "alert alert--error";
    msg.textContent = "Testimonials लोड करने में समस्या।";
    testimonialList.append(msg);
  }
};

const handleContactSubmit = () => {
  if (!contactForm) return;
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!db) return;
    const formData = new FormData(contactForm);
    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      interest: formData.get("interest"),
      message: formData.get("message"),
      submittedAt: serverTimestamp()
    };
    try {
      if (contactFeedback) {
        contactFeedback.textContent = "सबमिट किया जा रहा है...";
        contactFeedback.className = "form-feedback alert";
      }
      await addDoc(collection(db, "inquiries"), payload);
      contactForm.reset();
      if (contactFeedback) {
        contactFeedback.textContent = "संदेश सफलतापूर्वक भेज दिया गया।";
        contactFeedback.className = "form-feedback alert alert--success";
      }
    } catch (error) {
      console.error("Error submitting inquiry", error);
      if (contactFeedback) {
        contactFeedback.textContent = error.message || "सबमिशन विफल हुआ।";
        contactFeedback.className = "form-feedback alert alert--error";
      }
    }
  });
};

const init = async () => {
  if (!isConfigured || !db) {
    showConfigAlert();
    return;
  }
  handleContactSubmit();
  await Promise.all([loadProjects(), loadJournal(), loadTestimonials()]);
};

init();
