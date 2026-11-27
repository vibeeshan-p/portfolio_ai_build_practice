/* =========================================================
   Premathas Vibeeshan - Portfolio
   script.js: navigation, theme toggle, contact form, Google Sheets
   ========================================================= */

// Deployed Google Apps Script Web App URL (from Code.gs deployment)
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx0PW0Kop8R03moA5zukfkLOsTSScNhAivjm1_59P5JZjqwvB3JaaT-c9ogIzIKaNQ9dQ/exec";

// Validation rules (kept in line with Code.gs)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s\-()]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;

// Set to true while a submission is in progress (prevents double submits)
let isSubmitting = false;


/* ---------- Helpers ---------- */

/** Returns the element with the given id (shortcut to reduce repetition). */
function byId(id) {
  return document.getElementById(id);
}

/** Trims text and turns missing values into an empty string. */
function cleanText(value) {
  return String(value || "").trim();
}


/* ---------- 1. Mobile navigation ---------- */

function setupMobileMenu() {
  const toggle = byId("menuToggle");
  const menu = byId("primaryMenu");

  function setMenuOpen(isOpen) {
    menu.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", () => {
    setMenuOpen(!menu.classList.contains("is-open"));
  });

  // Close the menu when a link inside it is chosen
  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  // Close the menu with the Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      setMenuOpen(false);
      toggle.focus();
    }
  });
}


/* ---------- 2. Highlight the current section in the nav ---------- */

function setupActiveNavLink() {
  const links = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("main section[id]");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          const isCurrent = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("is-active", isCurrent);
        });
      });
    },
    { rootMargin: "-40% 0px -55% 0px" } // a section counts as active near the middle of the screen
  );

  sections.forEach((section) => observer.observe(section));
}


/* ---------- 3. Light / dark theme toggle ---------- */

function setupThemeToggle() {
  const toggle = byId("themeToggle");
  const root = document.documentElement;

  // Read the saved theme, if the browser allows storage
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("theme");
  } catch (error) {
    savedTheme = null; // storage may be blocked (for example in some private modes)
  }
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  }

  function updateLabel() {
    const isDark = root.getAttribute("data-theme") === "dark";
    toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  }

  toggle.addEventListener("click", () => {
    const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", nextTheme);
    try {
      localStorage.setItem("theme", nextTheme);
    } catch (error) {
      // Saving is optional; the theme still changes for this visit
    }
    updateLabel();
  });

  updateLabel();
}


/* ---------- 4. Back to top button ---------- */

function setupBackToTop() {
  const button = byId("backToTop");

  window.addEventListener("scroll", () => {
    button.classList.toggle("is-visible", window.scrollY > 600);
  });

  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}


/* ---------- 5. Contact form validation ---------- */

/** Shows an error message under a field and marks the field as invalid. */
function showFieldError(fieldId, message) {
  const input = byId(fieldId);
  const errorText = byId(fieldId + "Error");
  input.closest(".field").classList.add("has-error");
  input.setAttribute("aria-invalid", "true");
  errorText.textContent = message;
}

/** Removes the error message from a field. */
function clearFieldError(fieldId) {
  const input = byId(fieldId);
  input.closest(".field").classList.remove("has-error");
  input.removeAttribute("aria-invalid");
  byId(fieldId + "Error").textContent = "";
}

/** Returns an error message for the name, or "" if it is valid. */
function validateName(name) {
  if (!name) return "Please enter your full name.";
  if (name.length > MAX_NAME_LENGTH) return "Name must be " + MAX_NAME_LENGTH + " characters or fewer.";
  return "";
}

/** Returns an error message for the email, or "" if it is valid. */
function validateEmail(email) {
  if (!email) return "Please enter your email address.";
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return "Please enter a valid email address, for example name@example.com.";
  }
  return "";
}

/** Returns an error message for the phone number, or "" if it is valid. */
function validatePhone(phone) {
  if (!phone) return "Please enter your phone number.";
  if (!PHONE_PATTERN.test(phone)) {
    return "Phone numbers can contain digits, spaces, +, -, and brackets only.";
  }
  const digitCount = phone.replace(/\D/g, "").length;
  if (digitCount < MIN_PHONE_DIGITS || digitCount > MAX_PHONE_DIGITS) {
    return "Phone number must contain between " + MIN_PHONE_DIGITS + " and " + MAX_PHONE_DIGITS + " digits.";
  }
  return "";
}

/**
 * Validates all three fields and shows any errors.
 * Returns true only when every field is valid.
 */
function validateForm(values) {
  const errors = {
    name: validateName(values.name),
    email: validateEmail(values.email),
    phone: validatePhone(values.phone)
  };

  ["name", "email", "phone"].forEach((fieldId) => {
    if (errors[fieldId]) {
      showFieldError(fieldId, errors[fieldId]);
    } else {
      clearFieldError(fieldId);
    }
  });

  return !errors.name && !errors.email && !errors.phone;
}

/** Clears a field's error as soon as the visitor edits it. */
function setupLiveValidation() {
  ["name", "email", "phone"].forEach((fieldId) => {
    byId(fieldId).addEventListener("input", () => clearFieldError(fieldId));
  });
}


/* ---------- 6. Form status messages ---------- */

/** Shows a message in the status box. type is "success", "error" or "info". */
function setStatus(type, message) {
  const status = byId("formStatus");
  status.className = "form-status is-" + type;
  status.textContent = message;
}

/** Shows the submission attempt feedback after a successful fetch. */
function showSuccess() {
  // A no-cors request cannot read the server reply, so this message describes an attempt, not a verified save
  setStatus(
    "success",
    "Thanks! Your message was sent. The browser cannot confirm the spreadsheet save, so please check that your details reached the sheet."
  );
  byId("contactForm").reset();
}

/** Shows the failure message if the request itself could not be sent. */
function showError() {
  setStatus("error", "Sorry, your message could not be sent. Please check your connection and try again.");
}

/** Sets the submit button to its sending or ready state. */
function setSubmitting(isBusy) {
  const button = byId("submitBtn");
  isSubmitting = isBusy;
  button.disabled = isBusy;
  button.textContent = isBusy ? "Sending..." : "Send Message";
}


/* ---------- 7. Google Sheets submission ---------- */

function submitToGoogleSheets(values) {
  const { name, email, phone } = values;

  // Build the request URL exactly as the Apps Script expects it
  const url = SCRIPT_URL + "?" + new URLSearchParams({
    name,
    email,
    phone
  });

  // no-cors: the browser sends the request but hides the reply.
  // A resolved promise means the request was sent, not that the row was saved.
  return fetch(url, {
    method: "GET",
    mode: "no-cors"
  })
    .then(() => showSuccess())
    .catch(() => showError());
}

function setupContactForm() {
  const form = byId("contactForm");

  setupLiveValidation();

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    // Stop a second submit while one is already in progress
    if (isSubmitting) return;

    const values = {
      name: cleanText(byId("name").value),
      email: cleanText(byId("email").value),
      phone: cleanText(byId("phone").value)
    };

    if (!validateForm(values)) {
      setStatus("error", "Please correct the highlighted fields and try again.");
      return;
    }

    setStatus("info", "Sending your message...");
    setSubmitting(true);

    submitToGoogleSheets(values).finally(() => {
      setSubmitting(false);
    });
  });
}


/* ---------- Start everything once the page is ready ---------- */

document.addEventListener("DOMContentLoaded", () => {
  setupMobileMenu();
  setupActiveNavLink();
  setupThemeToggle();
  setupBackToTop();
  setupContactForm();
});
