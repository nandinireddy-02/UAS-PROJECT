const STORAGE_KEYS = {
  colleges: "registeredColleges",
  admin: "adminUser",
  session: "currentSession",
};

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function readJson(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallbackValue;
  } catch (error) {
    return fallbackValue;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getColleges() {
  return readJson(STORAGE_KEYS.colleges, []);
}

function setColleges(colleges) {
  writeJson(STORAGE_KEYS.colleges, colleges);
}

function ensureAdminUser() {
  const storedAdmin = readJson(STORAGE_KEYS.admin, null);
  if (!storedAdmin) {
    const defaultAdmin = {
      email: "admin@university.edu",
      password: "admin123",
      role: "Admin",
      name: "System Admin",
    };
    writeJson(STORAGE_KEYS.admin, defaultAdmin);
  }
}

function setMessage(element, text, type) {
  if (!element) {
    return;
  }

  element.textContent = text;
  element.className = "message";
  if (type) {
    element.classList.add(type);
  }
}

function setSession(sessionData) {
  writeJson(STORAGE_KEYS.session, sessionData);
}

function getSession() {
  return readJson(STORAGE_KEYS.session, null);
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
}

function handleRegister() {
  const form = document.getElementById("registerForm");
  if (!form) {
    return;
  }

  const messageEl = document.getElementById("registerMessage");

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const collegeName = document.getElementById("collegeName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value.trim();
    const address = document.getElementById("address").value.trim();

    if (!collegeName || !email || !password || !address) {
      setMessage(messageEl, "Please fill all fields.", "error");
      return;
    }

    if (!isValidEmail(email)) {
      setMessage(messageEl, "Please enter a valid email address.", "error");
      return;
    }

    if (password.length < 6) {
      setMessage(messageEl, "Password must be at least 6 characters.", "error");
      return;
    }

    const colleges = getColleges();
    const existingCollege = colleges.find((college) => college.email === email);
    if (existingCollege) {
      setMessage(messageEl, "This email is already registered. Please login.", "error");
      return;
    }

    colleges.push({
      collegeName,
      email,
      password,
      address,
      role: "College",
      registeredAt: new Date().toISOString(),
    });

    setColleges(colleges);
    setMessage(messageEl, "Registration successful. Redirecting to login...", "success");
    form.reset();

    setTimeout(() => {
      window.location.href = "login.html";
    }, 900);
  });
}

function handleLogin() {
  const form = document.getElementById("loginForm");
  if (!form) {
    return;
  }

  const messageEl = document.getElementById("loginMessage");

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value.trim();
    const role = document.getElementById("loginRole").value;

    if (!email || !password || !role) {
      setMessage(messageEl, "Please fill all fields and choose a role.", "error");
      return;
    }

    if (!isValidEmail(email)) {
      setMessage(messageEl, "Please enter a valid email address.", "error");
      return;
    }

    if (role === "College") {
      const college = getColleges().find((item) => item.email === email && item.password === password);
      if (!college) {
        setMessage(messageEl, "Invalid college credentials.", "error");
        return;
      }

      setSession({
        email: college.email,
        role: college.role,
        loginAt: Date.now(),
      });

      setMessage(messageEl, "Login successful. Redirecting...", "success");
      setTimeout(() => {
        window.location.href = "college-dashboard.html";
      }, 700);
      return;
    }

    if (role === "Admin") {
      const admin = readJson(STORAGE_KEYS.admin, null);
      if (!admin || admin.email !== email || admin.password !== password) {
        setMessage(messageEl, "Invalid admin credentials.", "error");
        return;
      }

      setSession({
        email: admin.email,
        role: admin.role,
        loginAt: Date.now(),
      });

      setMessage(messageEl, "Login successful. Redirecting...", "success");
      setTimeout(() => {
        window.location.href = "admin-dashboard.html";
      }, 700);
    }
  });
}

function protectPage(requiredRole) {
  const session = getSession();
  if (!session || session.role !== requiredRole) {
    window.location.href = "login.html";
    return null;
  }

  return session;
}

function renderCollegeDashboard() {
  if (!document.body.classList.contains("college-dashboard")) {
    return;
  }

  const session = protectPage("College");
  if (!session) {
    return;
  }

  const college = getColleges().find((item) => item.email === session.email);
  if (!college) {
    clearSession();
    window.location.href = "login.html";
    return;
  }

  document.getElementById("collegeDisplayName").textContent = college.collegeName;
  document.getElementById("collegeEmail").textContent = college.email;
  document.getElementById("collegeAddress").textContent = college.address;
}

function renderAdminDashboard() {
  if (!document.body.classList.contains("admin-dashboard")) {
    return;
  }

  const session = protectPage("Admin");
  if (!session) {
    return;
  }

  const colleges = getColleges();
  const countEl = document.getElementById("registeredCount");
  const listEl = document.getElementById("collegeList");

  countEl.textContent = String(colleges.length);
  listEl.innerHTML = "";

  if (!colleges.length) {
    const li = document.createElement("li");
    li.textContent = "No colleges registered yet.";
    listEl.appendChild(li);
    return;
  }

  colleges.forEach((college) => {
    const li = document.createElement("li");
    li.textContent = `${college.collegeName} (${college.email})`;
    listEl.appendChild(li);
  });
}

function handleLogout() {
  const logoutBtn = document.getElementById("logoutButton");
  if (!logoutBtn) {
    return;
  }

  logoutBtn.addEventListener("click", () => {
    clearSession();
    window.location.href = "login.html";
  });
}

document.addEventListener("DOMContentLoaded", () => {
  ensureAdminUser();
  handleRegister();
  handleLogin();
  renderCollegeDashboard();
  renderAdminDashboard();
  handleLogout();
});