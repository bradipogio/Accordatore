// Display only. The original app owns the microphone, analysis and tuning controls.
(() => {
  const byId = id => document.getElementById(id);
  const dial = byId("scale");
  const needle = byId("needle");
  const settings = byId("settings");
  const meterType = byId("meterType");
  const calibration = byId("calibration");
  const manual = byId("manualNote");
  const degreesPerCent = 1.52;
  const centerY = 269;
  const tickRadius = 222;
  const namespace = "http://www.w3.org/2000/svg";

  function tickElement(tag, attributes) {
    const node = document.createElementNS(namespace, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    byId("ticks").append(node);
    return node;
  }

  for (let cent = -50; cent <= 50; cent++) {
    const angle = cent * degreesPerCent;
    const major = cent % 25 === 0;
    const length = major ? 31 : cent % 5 === 0 ? 21 : 11;
    const y = centerY - tickRadius;
    tickElement("line", {
      x1: 260, y1: y, x2: 260, y2: y + length,
      transform: `rotate(${angle} 260 ${centerY})`,
      class: [major ? "major" : cent % 5 === 0 ? "medium" : "minor",
        Math.abs(cent) <= 5 ? "zone" : ""].join(" "),
    });
    if (major) {
      const radians = angle * Math.PI / 180;
      const label = tickElement("text", {
        x: 260 + 246 * Math.sin(radians),
        y: centerY - 246 * Math.cos(radians) + 6,
        "text-anchor": "middle",
        class: cent === 0 ? "zero" : "",
      });
      label.textContent = cent < 0 ? "−" + Math.abs(cent) : cent > 0 ? "+" + cent : "0";
    }
  }

  function updateMeter() {
    const history = meterType.value === "history";
    elements.intonationCanvas.hidden = !history;
    dial.style.display = history ? "none" : "";
    elements.signalRow.classList.toggle("history", history);
    if (history) {
      resizeGraphCanvas();
      drawGraph();
    }
  }

  function updateThemeColor() {
    const pageColor = getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
    document.querySelector('meta[name="theme-color"]').content = pageColor;
  }

  function updateControls() {
    calibration.textContent = `La₄ = ${elements.referencePitch.value} Hz`;
    for (const button of elements.stringList.children) {
      const octave = button.dataset.note.slice(-1);
      const name = button.querySelector("strong");
      if (!name.querySelector("sub")) {
        const sub = document.createElement("sub");
        sub.textContent = octave;
        name.append(sub);
      }
    }
  }

  function updateDisplay() {
    const empty = elements.noteName.classList.contains("is-placeholder");
    const hasTarget = empty && state.manualTargetName !== null;
    const live = state.cueLive && Number.isFinite(state.cueCents);
    const error = elements.statusDot.classList.contains("is-error");
    const showStatus = error || state.starting;
    elements.statusText.hidden = !showStatus;
    elements.signalText.hidden = showStatus || !state.listening;
    elements.signalRow.classList.toggle("error", error);
    byId("fork").style.display = empty && !hasTarget ? "" : "none";
    manual.hidden = !hasTarget;
    if (hasTarget) manual.textContent = formatNoteName(state.manualTargetName);
    calibration.hidden = !empty;
    elements.frequencyValue.hidden = empty;
    elements.noteCue.hidden = !live || meterType.value === "history";
    needle.setAttribute("visibility", live ? "visible" : "hidden");
    if (live) needle.setAttribute("transform", `rotate(${state.cueCents * degreesPerCent} 260 ${centerY})`);
  }

  // Observe the existing readout instead of running a second audio or animation loop.
  const displayObserver = new MutationObserver(updateDisplay);
  for (const node of [elements.noteCue, elements.statusText, elements.targetHint, elements.micButtonLabel]) {
    displayObserver.observe(node, { childList: true });
  }
  byId("settingsButton").addEventListener("click", () => settings.showModal());
  calibration.addEventListener("click", () => {
    settings.showModal();
    elements.referencePitch.focus();
    elements.referencePitch.select();
  });
  settings.addEventListener("click", event => {
    if (event.target === settings) settings.close();
  });
  elements.skinSelect.addEventListener("change", updateThemeColor);
  elements.tuningSelect.addEventListener("change", updateControls);
  elements.referencePitch.addEventListener("change", updateControls);
  meterType.value = readPreference("accordatore-meter", "dial") === "history" ? "history" : "dial";
  meterType.addEventListener("change", () => {
    savePreference("accordatore-meter", meterType.value);
    updateMeter();
    updateDisplay();
  });
  updateControls();
  updateThemeColor();
  updateMeter();
  updateDisplay();
})();
