// Interactive Analog Clock Time Picker (12-hour with AM/PM)
(function () {
  let modalEl = null;
  let faceEl = null;
  let handEl = null;
  let hourBtn = null;
  let minBtn = null;
  let amBtn = null;
  let pmBtn = null;
  let titleEl = null;
  let hintEl = null;

  let mode = "hour"; // "hour" | "minute"
  let selectedHour = 5; // 1..12
  let selectedMinute = 30; // 0..59
  let selectedPeriod = "AM"; // "AM" | "PM"
  let activeInput = null;
  let isDragging = false;

  function ensureModal() {
    if (modalEl) return;

    const backdrop = document.createElement("div");
    backdrop.className = "clock-modal-backdrop";
    backdrop.id = "clockPickerBackdrop";
    backdrop.innerHTML = `
      <div class="clock-modal" role="dialog" aria-modal="true" aria-labelledby="clockModalTitle">
        <div class="clock-modal-header">
          <div class="clock-modal-title" id="clockModalTitle">Select Time</div>
          <div class="clock-digital-row">
            <div class="clock-digital-time">
              <button type="button" class="clock-seg-btn active" id="clockHourBtn">05</button>
              <span style="opacity:0.7;">:</span>
              <button type="button" class="clock-seg-btn" id="clockMinBtn">30</button>
            </div>
            <div class="clock-ampm-group">
              <button type="button" class="clock-ampm-btn active" id="clockAmBtn">AM</button>
              <button type="button" class="clock-ampm-btn" id="clockPmBtn">PM</button>
            </div>
          </div>
        </div>
        <div class="clock-modal-body">
          <div class="clock-face" id="clockFace">
            <div class="clock-center-dot"></div>
            <div class="clock-hand" id="clockHand">
              <div class="clock-hand-tip"></div>
              <div class="clock-hand-dot"></div>
            </div>
          </div>
          <div class="clock-mode-hint" id="clockModeHint">Drag or tap to select hour</div>
        </div>
        <div class="clock-modal-footer">
          <button type="button" class="btn-app btn-outline-app btn-sm-app" id="clockCancelBtn">Cancel</button>
          <button type="button" class="btn-app btn-primary-app btn-sm-app" id="clockOkBtn">
            <i class="fa fa-check"></i> Set Time
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    modalEl = backdrop;
    faceEl = document.getElementById("clockFace");
    handEl = document.getElementById("clockHand");
    hourBtn = document.getElementById("clockHourBtn");
    minBtn = document.getElementById("clockMinBtn");
    amBtn = document.getElementById("clockAmBtn");
    pmBtn = document.getElementById("clockPmBtn");
    titleEl = document.getElementById("clockModalTitle");
    hintEl = document.getElementById("clockModeHint");

    hourBtn.addEventListener("click", () => setMode("hour"));
    minBtn.addEventListener("click", () => setMode("minute"));
    amBtn.addEventListener("click", () => setPeriod("AM"));
    pmBtn.addEventListener("click", () => setPeriod("PM"));

    document.getElementById("clockCancelBtn").addEventListener("click", close);
    document.getElementById("clockOkBtn").addEventListener("click", commit);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    faceEl.addEventListener("pointerdown", (e) => {
      isDragging = true;
      faceEl.setPointerCapture(e.pointerId);
      handlePointer(e);
    });

    faceEl.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      handlePointer(e);
    });

    faceEl.addEventListener("pointerup", (e) => {
      if (!isDragging) return;
      isDragging = false;
      handlePointer(e);
      if (mode === "hour") {
        setMode("minute");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl.classList.contains("open")) {
        close();
      }
    });
  }

  function parseInitialTime(val) {
    const clean = String(val || "").trim();
    const m12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (m12) {
      let h = parseInt(m12[1], 10);
      if (h < 1 || h > 12) h = 12;
      return {
        hour: h,
        minute: Math.min(59, Math.max(0, parseInt(m12[2], 10))),
        period: m12[3].toUpperCase()
      };
    }
    const m24 = clean.match(/^(\d{1,2}):(\d{2})/);
    if (m24) {
      let h24 = parseInt(m24[1], 10);
      const period = h24 >= 12 ? "PM" : "AM";
      let h12 = h24 % 12 || 12;
      return {
        hour: h12,
        minute: Math.min(59, Math.max(0, parseInt(m24[2], 10))),
        period
      };
    }
    return { hour: 5, minute: 30, period: "AM" };
  }

  function setPeriod(period) {
    selectedPeriod = period;
    amBtn.classList.toggle("active", period === "AM");
    pmBtn.classList.toggle("active", period === "PM");
  }

  function setMode(nextMode) {
    mode = nextMode;
    hourBtn.classList.toggle("active", mode === "hour");
    minBtn.classList.toggle("active", mode === "minute");
    hintEl.textContent =
      mode === "hour"
        ? "Drag or tap to select hour"
        : "Drag or tap to select minute";
    renderDial();
  }

  function renderDial() {
    // Remove old numbers
    faceEl.querySelectorAll(".clock-number").forEach((n) => n.remove());

    const radius = 98;
    const center = 124;

    if (mode === "hour") {
      for (let i = 1; i <= 12; i++) {
        const angleDeg = (i % 12) * 30;
        const angleRad = ((angleDeg - 90) * Math.PI) / 180;
        const x = center + radius * Math.cos(angleRad);
        const y = center + radius * Math.sin(angleRad);

        const num = document.createElement("div");
        num.className = "clock-number" + (i === selectedHour ? " selected" : "");
        num.style.left = `${x}px`;
        num.style.top = `${y}px`;
        num.textContent = String(i);
        faceEl.appendChild(num);
      }
      handEl.style.transform = `translateX(-50%) rotate(${(selectedHour % 12) * 30}deg)`;
    } else {
      for (let m = 0; m < 60; m += 5) {
        const angleDeg = m * 6;
        const angleRad = ((angleDeg - 90) * Math.PI) / 180;
        const x = center + radius * Math.cos(angleRad);
        const y = center + radius * Math.sin(angleRad);

        const num = document.createElement("div");
        num.className = "clock-number" + (m === selectedMinute ? " selected" : "");
        num.style.left = `${x}px`;
        num.style.top = `${y}px`;
        num.textContent = String(m).padStart(2, "0");
        faceEl.appendChild(num);
      }
      handEl.style.transform = `translateX(-50%) rotate(${selectedMinute * 6}deg)`;
    }

    hourBtn.textContent = String(selectedHour).padStart(2, "0");
    minBtn.textContent = String(selectedMinute).padStart(2, "0");
  }

  function handlePointer(e) {
    const rect = faceEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;

    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angle < 0) angle += 360;

    if (mode === "hour") {
      let h = Math.round(angle / 30) % 12;
      if (h === 0) h = 12;
      selectedHour = h;
    } else {
      let m = Math.round(angle / 6) % 60;
      selectedMinute = m;
    }
    renderDial();
  }

  function open(inputEl, label) {
    ensureModal();
    activeInput = inputEl;
    const parsed = parseInitialTime(inputEl.value);
    selectedHour = parsed.hour;
    selectedMinute = parsed.minute;
    setPeriod(parsed.period);
    titleEl.textContent = label ? `Set ${label} Time` : "Select Time";
    setMode("hour");
    modalEl.classList.add("open");
  }

  function close() {
    if (modalEl) modalEl.classList.remove("open");
    activeInput = null;
  }

  function commit() {
    if (activeInput) {
      const formatted = `${String(selectedHour).padStart(2, "0")}:${String(selectedMinute).padStart(2, "0")} ${selectedPeriod}`;
      activeInput.value = formatted;
      activeInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    close();
  }

  window.clockPicker = { open, close };
})();
