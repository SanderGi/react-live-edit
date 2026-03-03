console.warn(
  "React Live Edit is enabled. Changes in devtools and using the edit UI will automatically sync to the source code. This is dangerous. DO NOT ENABLE IN PRODUCTION and make sure you have backups."
);

const ATTR_LOCATION = "data-react-live-location";
const ATTR_EDITABLE = "data-react-live-editable";
const ATTR_CUSTOM_COMPONENT = "data-react-live-custom-component";
const ATTR_INSTANCE_CHILD = "data-react-live-instance-child";
const ATTR_ACTIVE = "data-react-live-active";
const ATTR_FOCUS = "data-react-live-focus";
const ACTIVE_EDITABLE_SELECTOR = `[${ATTR_EDITABLE}][${ATTR_ACTIVE}]`;
const HAS_DOM = typeof window !== "undefined" && typeof document !== "undefined";

const STATE = {
  contentIsHTML: false,
  uiClicked: false,
  dragSrcEl: null,
  dragTgtEl: null,
  dragGhost: null,
};

function markUIClicked() {
  STATE.uiClicked = true;
}

function takeUIClick() {
  if (!STATE.uiClicked) return false;
  STATE.uiClicked = false;
  return true;
}

function removeLiveEditableAttributes(node) {
  for (const attr of node.attributes) {
    if (attr.name.startsWith("data-react-live-")) {
      node.removeAttribute(attr.name);
    }
  }
  for (const child of node.children) {
    removeLiveEditableAttributes(child);
  }
}

function fetchUpdate(targetLocation, updates) {
  if (!targetLocation) return;
  const params = new URLSearchParams();
  params.set("targetLocation", targetLocation);
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined || value === null) continue;
    if (key === "attrs" || key === "move") {
      params.set(key, JSON.stringify(value));
    } else {
      params.set(key, String(value));
    }
  }
  fetch(`/_react_live_edit/update?${params.toString()}`);
}

function getLocation(node) {
  return node.getAttribute(ATTR_LOCATION);
}

function getActiveEditableTarget(node) {
  return node.closest(ACTIVE_EDITABLE_SELECTOR);
}

function resolveDragTarget(eventTarget) {
  let target = getActiveEditableTarget(eventTarget);
  if (!target || !STATE.dragSrcEl) return null;

  const enclosingCustom = target.closest(`[${ATTR_CUSTOM_COMPONENT}]`);
  if (enclosingCustom) {
    target = enclosingCustom;
  }

  if (target === STATE.dragSrcEl) return null;
  if (STATE.dragSrcEl.contains(target)) return null;
  return target;
}

function isActivelyEditingNode(node) {
  const active = document.activeElement;
  if (!active) return false;
  return node === active || node.contains(active);
}

function ensureToolbarStyles() {
  if (!HAS_DOM) return;
  if (document.getElementById("react-live-edit-toolbar-styles")) return;

  const style = document.createElement("style");
  style.id = "react-live-edit-toolbar-styles";
  style.textContent = `
    [data-react-live-toolbar] {
      z-index: 2147483647 !important;
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 4px !important;
      padding: 4px !important;
      border-radius: 8px !important;
      background: rgba(17, 22, 72, 0.95) !important;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35) !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
      max-width: calc(100vw - 12px) !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      white-space: nowrap !important;
      position: relative !important;
      top: auto !important;
      right: auto !important;
      left: auto !important;
    }

    [data-react-live-toolbar] button,
    [data-react-live-toolbar] span[data-action] {
      all: unset;
      box-sizing: border-box;
      min-width: 30px;
      min-height: 30px;
      padding: 0 7px;
      border: 1px solid coral;
      border-radius: 6px;
      color: coral;
      background: transparent;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1 !important;
      font: 600 14px/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      cursor: pointer;
      vertical-align: middle !important;
      transform: none !important;
    }

    [data-react-live-toolbar] button svg {
      width: 14px;
      height: 14px;
      pointer-events: none;
    }

    [data-react-live-toolbar] input {
      all: unset;
      box-sizing: border-box;
      border: 1px solid rgba(255, 127, 80, 0.8);
      border-radius: 6px;
      background: rgba(7, 13, 44, 0.95);
      color: #f8f9ff;
      padding: 6px 8px;
      min-width: 180px;
      font: 500 13px/1.25 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    [data-react-live-toolbar] select {
      box-sizing: border-box;
      border: 1px solid coral;
      border-radius: 6px;
      color: coral;
      background: rgba(7, 13, 44, 0.95);
      padding: 4px 8px;
      min-height: 30px;
      min-width: 56px;
      font: 600 13px/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      cursor: pointer;
      appearance: auto;
      -webkit-appearance: menulist;
      vertical-align: middle !important;
    }

    [data-react-live-toolbar] option {
      color: #111;
      background: #fff;
    }

    [data-react-live-toolbar] > * {
      flex: 0 0 auto;
    }

    [data-react-live-focus] {
      position: relative !important;
      z-index: 2147483646 !important;
    }
  `;
  document.head.appendChild(style);
}

function attachNodeActions(node) {
  node._react_live_debug = (openEditor = false) => {
    const targetLocation = getLocation(node);
    if (!targetLocation) return;
    const vscodeUrl = `vscode://file${targetLocation.startsWith("/") ? "" : "/"}${targetLocation}`;
    console.log(vscodeUrl);
    if (openEditor) {
      const a = document.createElement("a");
      a.href = vscodeUrl;
      a.click();
    }
    fetchUpdate(targetLocation, {
      debug: openEditor ? "true-console-only" : "true",
    });
  };

  node._react_live_change = (newTag) => {
    fetchUpdate(getLocation(node), { newTag });
  };

  node._react_live_add_node_after = () => {
    fetchUpdate(getLocation(node), { add: true });
  };

  node._react_live_duplicate = () => {
    const targetLocation = getLocation(node);
    fetchUpdate(targetLocation, {
      move: {
        fromLocation: targetLocation,
        keepOriginal: true,
        pos: "bottom",
      },
    });
  };

  node._react_live_remove = () => {
    fetchUpdate(getLocation(node), { remove: true });
    if (document.activeElement === node) {
      markUIClicked();
    }
  };

  node._react_live_update = () => {
    if (STATE.dragSrcEl || node.dataset.reactLiveDragging) return;
    if (takeUIClick()) return;
    if (node === document.activeElement) return;

    textEditUI.remove();
    hideInlineInput(textEditUI);

    const isCustom = node.hasAttribute(ATTR_CUSTOM_COMPONENT);
    fetchUpdate(getLocation(node), {
      attrs: { src: node.getAttribute("src") },
      newText: isCustom ? undefined : node.innerHTML,
      newStyle: node.getAttribute("style") ?? "",
      newClass: node.getAttribute("class") ?? "",
    });
  };
}

function hideInlineInput(ui) {
  const input = ui.querySelector("input");
  if (input) {
    input.style.display = "none";
    input.oninput = null;
    input.onblur = null;
  }
}

function openInlineInput(ui, initialValue, onInput, onDone) {
  const input = ui.querySelector("input");
  input.style.display = "block";
  input.value = initialValue ?? "";
  input.focus();
  input.select();
  input.oninput = () => {
    markUIClicked();
    onInput(input.value);
  };
  input.onblur = () => {
    onDone();
    hideInlineInput(ui);
  };
}

function createTextEditUI() {
  ensureToolbarStyles();
  const ui = document.createElement("div");
  ui.setAttribute("contenteditable", "false");
  ui.style =
    "position: relative; font-size: 1rem; color: coral; background: transparent; white-space: normal; font-family: system-ui, -apple-system, BlinkMacSystemFont, Roboto, Ubuntu, sans-serif;";
  ui.innerHTML = /* html */ `
<div data-action="none" style="position: absolute; top: 0; right: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; align-content: center; background-color: midnightblue; padding: 3px; border-radius: 3px; gap: 3px 0px;" title="You can also use CMD+B, CMD+I, CMD+U on your selection and change things via inspect element!">
    <input type="text" style="position: absolute; top: 100%; right: 0; width: 80%; display: none;">
    <span data-action="undo" title="Click me to undo the last edit (or use CMD+Z)" style="cursor: pointer; padding-left: 2px; transform: translateY(15%);">←</span>
    <span data-action="redo" title="Click me to redo the last edit (or use CMD+SHIFT+Z)" style="cursor: pointer; padding-left: 2px; transform: translateY(15%);">→</span>
    &nbsp;
    <button data-action="print-location" title="Prints a clickable link in your server terminal and opens your editor to this location in the source code! You can also CMD click anywhere :)" style="cursor: pointer; border-color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; color: coral; margin-right: -1px;">◎</button>
    <button data-action="debug" title="Open this source location in devtools debugger." style="cursor: pointer; border-color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; color: coral; margin-left: -1px;">⚙</button>
    &nbsp;
    <button data-action="html" title="Edit content as HTML" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">HTML</button>
    <button data-action="style" title="Edit style" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">Style</button>
    <button data-action="class" title="Edit class" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">Class</button>
    &nbsp;
    <button data-action="bold" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;"><b>B</b></button>
    <button data-action="italicize" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;"><i>I</i></button>
    <button data-action="underline" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;"><u>U</u></button>
    <button data-action="link" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;"><svg width="16" height="16" viewBox="0 0 24 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14.8284 12L16.2426 13.4142L19.071 10.5858C20.6331 9.02365 20.6331 6.49099 19.071 4.9289C17.509 3.3668 14.9763 3.3668 13.4142 4.9289L10.5858 7.75732L12 9.17154L14.8284 6.34311C15.6095 5.56206 16.8758 5.56206 17.6568 6.34311C18.4379 7.12416 18.4379 8.39049 17.6568 9.17154L14.8284 12Z" fill="currentColor"/><path d="M12 14.8285L13.4142 16.2427L10.5858 19.0711C9.02372 20.6332 6.49106 20.6332 4.92896 19.0711C3.36686 17.509 3.36686 14.9764 4.92896 13.4143L7.75739 10.5858L9.1716 12L6.34317 14.8285C5.56212 15.6095 5.56212 16.8758 6.34317 17.6569C7.12422 18.4379 8.39055 18.4379 9.1716 17.6569L12 14.8285Z" fill="currentColor"/><path d="M14.8285 10.5857C15.219 10.1952 15.219 9.56199 14.8285 9.17147C14.4379 8.78094 13.8048 8.78094 13.4142 9.17147L9.1716 13.4141C8.78107 13.8046 8.78107 14.4378 9.1716 14.8283C9.56212 15.2188 10.1953 15.2188 10.5858 14.8283L14.8285 10.5857Z" fill="currentColor"/></svg></button>
    &nbsp;
    <select style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px; border-width: 2px; border-style: outset;">
      <option disabled selected value>Type</option>
      <option value="p">P</option>
      <option value="h1">H1</option>
      <option value="h2">H2</option>
      <option value="h3">H3</option>
      <option value="div">DIV</option>
      <option value="pre">CODE</option>
      <option value="img">IMG</option>
    </select>
    &nbsp;
    <button data-action="remove" title="Remove this element from the source code" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">✖</button>
    <button data-action="duplicate" title="Duplicate this element" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">⧉</button>
    <button data-action="add" title="Insert a new element after this one" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">+</button>
  </div>
`;
  ui.firstElementChild?.setAttribute("data-react-live-toolbar", "text");

  ui.addEventListener("mousedown", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;

    if (["SELECT", "INPUT"].includes(event.target.tagName)) {
      markUIClicked();
    } else {
      event.preventDefault();
    }

    const editableNode = ui._react_live_owner;
    if (!editableNode) return;

    const action = target.dataset.action;
    switch (action) {
      case "undo":
        document.execCommand("undo", false, null);
        break;
      case "redo":
        document.execCommand("redo", false, null);
        break;
      case "bold":
        document.execCommand("bold", false, null);
        break;
      case "italicize":
        document.execCommand("italic", false, null);
        break;
      case "underline":
        document.execCommand("underline", false, null);
        break;
      case "link": {
        const url = prompt("Please enter the url for the link:");
        if (url && url.trim()) document.execCommand("createLink", false, url);
        break;
      }
      case "html": {
        if (editableNode.hasAttribute(ATTR_CUSTOM_COMPONENT)) break;
        ui.remove();
        STATE.contentIsHTML = true;
        removeLiveEditableAttributes(editableNode);
        editableNode.textContent = editableNode.innerHTML;
        break;
      }
      case "style": {
        openInlineInput(
          ui,
          editableNode.getAttribute("style"),
          (value) => editableNode.setAttribute("style", value),
          () => editableNode._react_live_update()
        );
        break;
      }
      case "class": {
        openInlineInput(
          ui,
          editableNode.getAttribute("class"),
          (value) => editableNode.setAttribute("class", value),
          () => editableNode._react_live_update()
        );
        break;
      }
      case "remove":
        editableNode._react_live_remove();
        break;
      case "debug":
      case "print-location":
        editableNode._react_live_debug(action === "print-location");
        break;
      case "add":
        editableNode._react_live_add_node_after();
        break;
      case "duplicate":
        editableNode._react_live_duplicate();
        break;
      default:
        break;
    }
  });

  const select = ui.querySelector("select");
  select.addEventListener("change", () => {
    const editableNode = ui._react_live_owner;
    if (editableNode?.hasAttribute(ATTR_CUSTOM_COMPONENT)) return;
    editableNode?._react_live_change(select.value.toLowerCase());
  });
  select.addEventListener("blur", () => {
    ui.remove();
  });

  return ui;
}

function positionToolbar(ui, node) {
  if (!ui || !node) return;
  const margin = 6;
  const rect = node.getBoundingClientRect();
  const width = ui.offsetWidth || 0;
  const height = ui.offsetHeight || 0;

  let left = rect.left;
  if (left + width > window.innerWidth - margin) {
    left = window.innerWidth - width - margin;
  }
  if (left < margin) left = margin;

  let top = rect.bottom + margin;
  if (top + height > window.innerHeight - margin) {
    top = rect.top - height - margin;
  }
  if (top < margin) top = margin;

  ui.style.position = "fixed";
  ui.style.left = `${Math.round(left)}px`;
  ui.style.top = `${Math.round(top)}px`;
  ui.style.right = "auto";
}

function mountTextToolbar(node) {
  if (!HAS_DOM || !textEditUI || !node) return;
  textEditUI._react_live_owner = node;
  if (textEditUI.parentElement !== document.body) {
    document.body.appendChild(textEditUI);
  }

  const updatePosition = () => positionToolbar(textEditUI, node);
  updatePosition();

  if (textEditUI._react_live_unmount) {
    textEditUI._react_live_unmount();
  }

  const reposition = () => updatePosition();
  window.addEventListener("scroll", reposition, true);
  window.addEventListener("resize", reposition);
  textEditUI._react_live_unmount = () => {
    window.removeEventListener("scroll", reposition, true);
    window.removeEventListener("resize", reposition);
  };
}

function createImageEditUI() {
  ensureToolbarStyles();
  const ui = document.createElement("div");
  ui.style =
    "position: relative; font-size: 1rem; color: coral; background: transparent; white-space: normal; font-family: system-ui, -apple-system, BlinkMacSystemFont, Roboto, Ubuntu, sans-serif;";
  ui.innerHTML = /* html */ `
  <div data-action="none" style="position: absolute; top: 0; left: 0; display: flex; justify-content: flex-end; align-content: center; background-color: midnightblue; padding: 3px; border-radius: 3px;">
    <input type="text" style="position: absolute; top: 100%; right: 0; width: 80%; display: none;">
    <button data-action="print-location" style="cursor: pointer; border-color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; color: coral; margin-right: -1px;">◎</button>
    &nbsp;
    <button data-action="source" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">Source</button>
    <button data-action="style" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">Style</button>
    <button data-action="class" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">Class</button>
    &nbsp;
    <button data-action="remove" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">✖</button>
    <button data-action="duplicate" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">⧉</button>
    <button data-action="add" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">+</button>
  </div>
`;
  ui.firstElementChild?.setAttribute("data-react-live-toolbar", "image");

  ui.addEventListener("mousedown", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;

    if (["SELECT", "INPUT"].includes(event.target.tagName)) {
      markUIClicked();
    } else {
      event.preventDefault();
    }

    const image = ui.parentElement?.querySelector("img");
    const owner = ui._react_live_owner;
    if (!image || !owner) return;

    const action = target.dataset.action;
    if (action === "print-location") {
      owner._react_live_debug(true);
      return;
    }
    if (action === "source") {
      markUIClicked();
      openInlineInput(
        ui,
        image.getAttribute("src"),
        (value) => {
          image.setAttribute("src", value);
          image.removeAttribute("width");
          image.removeAttribute("height");
          if (!image.getAttribute("style")) image.style = "max-width: 100%";
        },
        () => ui._react_live_update()
      );
      return;
    }
    if (action === "style") {
      markUIClicked();
      openInlineInput(
        ui,
        image.getAttribute("style"),
        (value) => image.setAttribute("style", value),
        () => ui._react_live_update()
      );
      return;
    }
    if (action === "class") {
      markUIClicked();
      openInlineInput(
        ui,
        image.getAttribute("class"),
        (value) => image.setAttribute("class", value),
        () => ui._react_live_update()
      );
      return;
    }
    if (action === "remove") {
      owner._react_live_remove();
      return;
    }
    if (action === "add") {
      owner._react_live_add_node_after();
      return;
    }
    if (action === "duplicate") {
      owner._react_live_duplicate();
    }
  });

  return ui;
}

const textEditUI = HAS_DOM ? createTextEditUI() : null;
const imageEditUI = HAS_DOM ? createImageEditUI() : null;

function enableImageEdit(node) {
  if (node.width === 0 && node.height === 0 && node.src === "") {
    node.width = 20;
    node.height = 20;
  }

  node.addEventListener(
    "click",
    () => {
      const wrapper = document.createElement("div");
      wrapper.style = "display: inline-block";
      node.parentNode.insertBefore(wrapper, node);
      wrapper.appendChild(node);
      wrapper.append(imageEditUI);
      imageEditUI._react_live_owner = node;

      const controller = new AbortController();
      imageEditUI._react_live_update = () => {
        if (STATE.dragSrcEl || node.dataset.reactLiveDragging) return;
        if (takeUIClick()) return;

        controller.abort();
        wrapper.outerHTML = node.outerHTML;
        hideInlineInput(imageEditUI);

        fetchUpdate(getLocation(node), {
          attrs: { src: node.src },
          newStyle: node.getAttribute("style") ?? "",
          newClass: node.getAttribute("class") ?? "",
        });
      };

      setTimeout(() => {
        document.addEventListener("click", imageEditUI._react_live_update, {
          signal: controller.signal,
        });
      });
    },
    { once: true }
  );
}

function setupDrag(node) {
  node.setAttribute("draggable", "true");

  node.addEventListener("dragstart", function (event) {
    if (event.target !== this) return false;

    STATE.dragSrcEl = this;
    STATE.dragSrcEl.dataset.reactLiveDragging = true;

    document.querySelectorAll(ACTIVE_EDITABLE_SELECTOR).forEach((editable) => {
      editable.removeAttribute("contenteditable");
    });
    textEditUI.remove();

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", STATE.dragSrcEl.innerHTML);

    const scale = 0.4;
    const rect = STATE.dragSrcEl.getBoundingClientRect();
    STATE.dragGhost = STATE.dragSrcEl.cloneNode(true);
    STATE.dragGhost.style.position = "absolute";
    STATE.dragGhost.style.top = "0px";
    STATE.dragGhost.style.left = "-100%";
    STATE.dragGhost.style.height = scale * rect.height + "px";
    STATE.dragGhost.style.width = scale * rect.width + "px";
    STATE.dragGhost.style.fontSize =
      scale * parseFloat(window.getComputedStyle(STATE.dragSrcEl).fontSize) +
      "px";
    STATE.dragGhost.removeAttribute(ATTR_EDITABLE);
    document.body.appendChild(STATE.dragGhost);
    event.dataTransfer.setDragImage(
      STATE.dragGhost,
      scale * (event.clientX - rect.left),
      scale * (event.clientY - rect.top)
    );
  });

  node.addEventListener("dragover", (event) => {
    if (!STATE.dragSrcEl) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  });

  node.addEventListener("dragenter", (event) => {
    if (!STATE.dragSrcEl) return;

    STATE.dragTgtEl = resolveDragTarget(event.target);
    if (STATE.dragTgtEl) return;
    document.querySelectorAll(ACTIVE_EDITABLE_SELECTOR).forEach((editable) => {
      editable.removeAttribute("data-react-live-drag");
    });
  });

  node.addEventListener("drag", (event) => {
    if (
      !STATE.dragSrcEl ||
      !STATE.dragTgtEl ||
      STATE.dragSrcEl === STATE.dragTgtEl ||
      event.clientY === 0
    ) {
      return;
    }

    document.querySelectorAll(ACTIVE_EDITABLE_SELECTOR).forEach((editable) => {
      editable.removeAttribute("data-react-live-drag");
    });

    const rect = STATE.dragTgtEl.getBoundingClientRect();
    const fraction = (event.clientY - rect.top) / rect.height;
    STATE.dragTgtEl.dataset.reactLiveDrag = fraction > 0.5 ? "bottom" : "top";
  });

  node.addEventListener("dragend", () => {
    if (
      STATE.dragSrcEl &&
      STATE.dragTgtEl &&
      STATE.dragSrcEl !== STATE.dragTgtEl
    ) {
      const pos = STATE.dragTgtEl.dataset.reactLiveDrag;
      const toLocation = getLocation(STATE.dragTgtEl);
      const fromLocation = getLocation(STATE.dragSrcEl);
      STATE.dragTgtEl.insertAdjacentHTML(
        pos === "top" ? "beforebegin" : "afterend",
        STATE.dragSrcEl.outerHTML
      );
      STATE.dragSrcEl.remove();

      fetchUpdate(toLocation, {
        move: {
          fromLocation,
          keepOriginal: false,
          pos,
        },
      });
    }

    STATE.dragSrcEl?.removeAttribute("data-react-live-dragging");
    STATE.dragSrcEl = null;
    STATE.dragTgtEl = null;

    document.querySelectorAll(ACTIVE_EDITABLE_SELECTOR).forEach((editable) => {
      editable.removeAttribute("data-react-live-drag");
      if (!editable.hasAttribute(ATTR_CUSTOM_COMPONENT)) {
        editable.setAttribute("contenteditable", "true");
      }
    });

    STATE.dragGhost?.remove();
    STATE.dragGhost = null;
  });
}

function setup(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const isCustomComponentWrapper = node.hasAttribute(ATTR_CUSTOM_COMPONENT);
  const enclosingCustomWrapper = node.closest(`[${ATTR_CUSTOM_COMPONENT}]`);
  const isInsideCustomComponentContent =
    !!enclosingCustomWrapper && enclosingCustomWrapper !== node;

  if (node.getAttribute(ATTR_LOCATION)) {
    node._react_live_debug = (openEditor = false) => {
      const targetLocation = getLocation(node);
      const vscodeUrl = `vscode://file${targetLocation.startsWith("/") ? "" : "/"}${targetLocation}`;
      console.log(vscodeUrl);
      if (openEditor) {
        const a = document.createElement("a");
        a.href = vscodeUrl;
        a.click();
      }
      fetchUpdate(targetLocation, {
        debug: openEditor ? "true-console-only" : "true",
      });
    };
  }

  if (node.getAttribute(ATTR_EDITABLE) !== null) {
    node.setAttribute(ATTR_ACTIVE, "true");
    attachNodeActions(node);
    if (!isInsideCustomComponentContent) {
      setupDrag(node);
    } else {
      node.removeAttribute("draggable");
    }

    const isImage = node.tagName === "IMG";

    node.addEventListener("focus", () => {
      node.setAttribute(ATTR_FOCUS, "true");
      if (!isCustomComponentWrapper && !node.innerHTML.trim()) {
        node.innerHTML = "<br>";
      }
      const select = textEditUI.querySelector("select");
      select.value = node.tagName.toLowerCase();
      mountTextToolbar(node);
    });

    node.addEventListener("blur", () => {
      node.removeAttribute(ATTR_FOCUS);
      if (STATE.contentIsHTML) {
        STATE.contentIsHTML = false;
        node.innerHTML = node.textContent;
      }
      node._react_live_update();
      if (textEditUI?._react_live_owner === node) {
        setTimeout(() => {
          if (
            textEditUI?._react_live_owner === node &&
            !node.contains(document.activeElement) &&
            !textEditUI.contains(document.activeElement)
          ) {
            textEditUI._react_live_unmount?.();
            textEditUI._react_live_owner = null;
            textEditUI.remove();
          }
        }, 0);
      }
    });

    if (isImage) {
      enableImageEdit(node);
    } else if (!isCustomComponentWrapper) {
      node.setAttribute("contenteditable", "true");
    }
  }

  for (const child of node.children) {
    setup(child);
  }
}

if (HAS_DOM) {
  window._react_live_remove_debug = (targetLocation) => {
    fetchUpdate(targetLocation, { debug: false });
  };

  const dragStyle = document.createElement("style");
  dragStyle.innerHTML = /* css */ `
    [data-react-live-drag="bottom"] {
      border-bottom: 3px solid rgb(0, 0, 0, 0.5);
    }
    [data-react-live-drag="top"] {
      border-top: 3px solid rgb(0, 0, 0, 0.5);
    }
  `;
  document.head.appendChild(dragStyle);

  document.addEventListener("dragover", (event) => {
    if (STATE.dragTgtEl) {
      event.preventDefault();
    }
  });

  document.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey) {
      const instanceChildNode = event.target.closest(
        `[${ATTR_INSTANCE_CHILD}][${ATTR_LOCATION}]`
      );
      if (instanceChildNode) {
        instanceChildNode._react_live_debug(true);
        return;
      }

      const customWrapperNode = event.target.closest(
        `[${ATTR_CUSTOM_COMPONENT}][${ATTR_LOCATION}]`
      );
      if (customWrapperNode) {
        customWrapperNode._react_live_debug(true);
        return;
      }

      const locationNode = event.target.closest(`[${ATTR_LOCATION}]`);
      if (locationNode) {
        locationNode._react_live_debug(true);
      }
    }
  });

  const mutationObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const addedNode of mutation.addedNodes) {
        setup(addedNode);
      }

      if (mutation.type === "attributes") {
        const editableNode = getActiveEditableTarget(mutation.target);
        if (editableNode && isActivelyEditingNode(editableNode)) {
          editableNode._react_live_update();
        }
      }

      if (mutation.type === "characterData" && mutation.target.parentElement) {
        const editableNode = getActiveEditableTarget(
          mutation.target.parentElement
        );
        if (editableNode && isActivelyEditingNode(editableNode)) {
          editableNode._react_live_update();
        }
      }
    }
  });

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ["style", "class", "src"],
    characterData: true,
  });

  setup(document.body);
}
