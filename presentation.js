(() => {
  "use strict";

  const fields = window.BFW_EDIT_FIELDS || [];
  const applied = new Map();
  const settings = {
    layout: ["", "two", "three"],
    spacing: ["", "compact", "roomy"],
    motion: ["", "quiet", "off"]
  };
  const id = (value) => document.getElementById(value);

  function safeValue(field, raw) {
    const value = String(raw ?? "").trim();
    if (value.length > 2048) throw new Error("Use 2,048 characters or fewer.");
    if (field.prop !== "href" && field.prop !== "src") return value;
    const url = new URL(value, location.href);
    const allowed = field.prop === "src" ? ["https:", "http:"] : ["https:", "http:", "mailto:", "tel:"];
    if (!value || !allowed.includes(url.protocol) || url.username || url.password) {
      throw new Error(field.prop === "src" ? "Enter a public image URL." : "Enter a website, email or telephone link.");
    }
    return value;
  }

  function readField(node, field) {
    return field.prop === "text" ? node.textContent : node.getAttribute(field.prop);
  }

  function writeField(node, field, value) {
    if (field.prop === "text") node.textContent = value ?? "";
    else if (value === null) node.removeAttribute(field.prop);
    else node.setAttribute(field.prop, value);
  }

  function apply(model, language = "en") {
    const active = model || {};
    const nodes = new Map(Array.from(document.querySelectorAll("[data-bfw-edit]"), (node) => [node.dataset.bfwEdit, node]));
    for (const field of fields) {
      const node = nodes.get(field.element);
      if (!node) continue;
      const previous = applied.get(field.id);
      const current = readField(node, field);
      const baseline = previous?.node === node && current === previous.value ? previous.baseline : current;
      const key = field.localized ? field.id + "_" + language : field.id;
      let next;
      if (typeof active[key] === "string") {
        try { next = safeValue(field, active[key]); } catch { /* Ignore an invalid remote URL. */ }
      }
      if (next === undefined) {
        if (previous?.node === node && current === previous.value) writeField(node, field, baseline);
        applied.delete(field.id);
      } else {
        if (current !== next) writeField(node, field, next);
        applied.set(field.id, { node, baseline, value: next });
      }
    }
    for (const [key, options] of Object.entries(settings)) {
      const value = active["setting_" + key];
      if (value && options.includes(value)) document.documentElement.dataset["bfw" + key[0].toUpperCase() + key.slice(1)] = value;
      else delete document.documentElement.dataset["bfw" + key[0].toUpperCase() + key.slice(1)];
    }
  }

  let refresh = () => {};

  function init(api) {
    api.apply();
    if (document.documentElement.dataset.bfwMode !== "owner") return;

    const picker = id("pageEditorSection");
    const formValue = id("pageEditorValue");
    const fieldList = id("pageEditorFields");
    const language = id("pageEditorLanguage");
    const status = id("pageEditorStatus");
    const publish = id("pageEditorPublish");
    const settingsInputs = { layout: id("pageEditorLayout"), spacing: id("pageEditorSpacing"), motion: id("pageEditorMotion") };
    const draft = new Map();
    let selected = null;
    let busy = false;

    const option = (value, label) => new Option(label, value);
    picker.add(option("", "All pages"));
    for (const name of new Set(fields.map((field) => field.section))) {
      picker.add(option(name, name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (ch) => ch.toUpperCase())));
    }

    function fieldKey(field) {
      return field.localized ? field.id + "_" + language.value : field.id;
    }

    function valueFor(key) {
      return draft.has(key) ? draft.get(key) : api.get()[key];
    }

    function showStatus(message = "") {
      status.textContent = message || (draft.size ? `${draft.size} unpublished change${draft.size === 1 ? "" : "s"}.` : "No unpublished changes.");
      publish.disabled = !draft.size || busy || !api.authorized();
    }

    function select(field) {
      selected = field;
      formValue.disabled = !field;
      id("pageEditorStage").disabled = !field;
      id("pageEditorReset").disabled = !field;
      language.disabled = !field?.localized;
      id("pageEditorFieldTitle").textContent = field ? field.label : "Select a field";
      if (!field) {
        formValue.value = "";
        id("pageEditorFieldHelp").textContent = "";
        return;
      }
      const key = fieldKey(field);
      const fallback = field.value === "Embedded image" ? "" : field.value;
      formValue.value = valueFor(key) ?? fallback;
      id("pageEditorFieldHelp").textContent = field.prop === "src"
        ? "Use the HTTPS address of the replacement image. Use original restores the supplied image."
        : field.localized
          ? "This changes the selected language. The Website Content tab has the original translation and rich headline fields."
          : "Use original removes your override and restores the underlying website content.";
    }

    function showFields() {
      const query = id("pageEditorSearch").value.trim().toLowerCase();
      const part = picker.value;
      const available = fields.filter((field) =>
        (!part || part === field.section) &&
        (!query || `${field.label} ${field.value} ${field.prop}`.toLowerCase().includes(query)));
      if (!available.includes(selected)) select(available[0] || null);
      const buttons = available.map((field) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-pressed", String(field === selected));
        button.textContent = field.label;
        const tag = document.createElement("small");
        tag.textContent = field.prop === "src" ? "Image" : field.prop === "href" ? "Link" : field.prop;
        button.append(tag);
        button.addEventListener("click", () => { select(field); showFields(); });
        return button;
      });
      if (!buttons.length) {
        const message = document.createElement("p");
        message.textContent = "No matching fields.";
        buttons.push(message);
      }
      fieldList.replaceChildren(...buttons);
    }

    function stageValue() {
      if (!selected || busy) return;
      try {
        const key = fieldKey(selected);
        const value = safeValue(selected, formValue.value);
        if (api.get()[key] === value || (api.get()[key] === undefined && value === selected.value)) draft.delete(key);
        else draft.set(key, value);
        showStatus();
      } catch (error) {
        showStatus(error.message);
      }
    }

    picker.addEventListener("change", showFields);
    id("pageEditorSearch").addEventListener("input", showFields);
    language.addEventListener("change", () => select(selected));
    id("pageEditorStage").addEventListener("click", stageValue);
    id("pageEditorReset").addEventListener("click", () => {
      if (!selected || busy) return;
      const key = fieldKey(selected);
      if (api.get()[key] === undefined) draft.delete(key);
      else draft.set(key, null);
      select(selected);
      showStatus();
    });
    for (const [key, input] of Object.entries(settingsInputs)) {
      input.addEventListener("change", () => {
        const name = "setting_" + key;
        if ((api.get()[name] || "") === input.value) draft.delete(name);
        else draft.set(name, input.value || null);
        showStatus();
      });
    }
    id("pageEditorDiscard").addEventListener("click", () => {
      if (busy) return;
      draft.clear();
      refresh();
    });
    publish.addEventListener("click", async () => {
      if (!api.authorized() || busy || !draft.size) return;
      busy = true;
      showStatus("Publishing to Firebase…");
      const changes = Object.fromEntries(draft);
      try {
        await api.publish(changes);
        Object.keys(changes).forEach((key) => { if (draft.get(key) === changes[key]) draft.delete(key); });
        showStatus("Published to the customer website.");
      } catch {
        showStatus("Firebase could not publish these changes. Your draft is still here.");
      } finally {
        busy = false;
        publish.disabled = !draft.size || !api.authorized();
      }
    });
    refresh = () => {
      for (const [key, input] of Object.entries(settingsInputs)) input.value = valueFor("setting_" + key) || "";
      if (document.activeElement !== formValue) select(selected);
      showFields();
      showStatus();
    };
    refresh();
  }

  window.BFWPresentation = { init, apply, refresh: () => refresh() };
})();
