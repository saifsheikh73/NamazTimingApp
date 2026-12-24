// Shared UI & formatting helpers for Namaz Timings App
window.appUI = {
  escapeHtml: (value) => {
    const str = String(value ?? "");
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  // Convert 24h ("13:30") or 12h ("01:30 PM") to 12h display ("01:30 PM")
  formatTime12h: (timeStr) => {
    if (!timeStr) return "--:--";
    const clean = String(timeStr).trim();
    if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(clean)) {
      return clean.toUpperCase();
    }
    const match = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (!match) return clean;
    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
  },

  // Convert 12h ("01:30 PM") or 24h ("13:30") to 24h ("13:30") for <input type="time">
  formatTime24h: (timeStr) => {
    if (!timeStr) return "";
    const clean = String(timeStr).trim();
    const match24 = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (match24) {
      return `${String(match24[1]).padStart(2, "0")}:${match24[2]}`;
    }
    const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match12) return "";
    let hours = parseInt(match12[1], 10);
    const minutes = match12[2];
    const period = match12[3].toUpperCase();
    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  },

  formatTimestamp: (ts) => {
    if (!ts) return "Not updated yet";
    let dateObj = null;
    if (typeof ts.toDate === "function") {
      dateObj = ts.toDate();
    } else if (ts.seconds) {
      dateObj = new Date(ts.seconds * 1000);
    } else {
      dateObj = new Date(ts);
    }
    if (!dateObj || isNaN(dateObj.getTime())) return "Not updated yet";
    return dateObj.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  },

  showAlert: (containerId, message, type = "error") => {
    const el = document.getElementById(containerId);
    if (!el) return;
    const icon =
      type === "success"
        ? "fa-check-circle"
        : type === "info"
        ? "fa-info-circle"
        : "fa-exclamation-circle";
    el.innerHTML = `<div class="alert-app alert-${type}"><i class="fa ${icon}"></i><span>${window.appUI.escapeHtml(message)}</span></div>`;
  },

  clearAlert: (containerId) => {
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = "";
  },

  showToast: (message, type = "success") => {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast-item ${type}`;
    const icon = type === "error" ? "fa-exclamation-circle" : "fa-check-circle";
    toast.innerHTML = `<i class="fa ${icon}"></i><span>${window.appUI.escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3500);
  },

  setButtonLoading: (btn, isLoading, loadingText = "Please wait...") => {
    if (!btn) return;
    if (isLoading) {
      btn.dataset.originalHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner-inline"></span> ${window.appUI.escapeHtml(loadingText)}`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
    }
  },

  // Sanitize external map URL so only http/https links are clickable
  safeUrl: (url) => {
    const clean = String(url || "").trim();
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`;
    return "";
  },

  // Evaluate whether an announcement is active based on optional YYYY-MM-DD expiry date
  getActiveAnnouncement: (masjid) => {
    const text = String(masjid?.announcement || "").trim();
    const until = String(masjid?.announcementUntil || "").trim();
    if (!text) {
      return { text: "", until, isExpired: false, isActive: false };
    }
    if (until) {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
      ).padStart(2, "0")}`;
      if (todayStr > until) {
        return { text, until, isExpired: true, isActive: false };
      }
    }
    return { text, until, isExpired: false, isActive: true };
  },

  initPasswordToggles: () => {
    document.querySelectorAll('input[type="password"]').forEach((input) => {
      if (input.dataset.passwordToggleBound) return;
      input.dataset.passwordToggleBound = "true";

      const wrap = document.createElement("div");
      wrap.className = "password-field-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "password-toggle-btn";
      btn.setAttribute("aria-label", "Show password");
      btn.innerHTML = '<i class="fa fa-eye" aria-hidden="true"></i>';

      btn.addEventListener("click", () => {
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        btn.innerHTML = isHidden
          ? '<i class="fa fa-eye-slash" aria-hidden="true"></i>'
          : '<i class="fa fa-eye" aria-hidden="true"></i>';
      });

      wrap.appendChild(btn);
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  if (window.appUI && typeof window.appUI.initPasswordToggles === "function") {
    window.appUI.initPasswordToggles();
  }
});
