console.warn(
  "React Live Edit is enabled. Changes in devtools and using the edit UI will automatically sync to the source code. This is dangerous. DO NOT ENABLE IN PRODUCTION and make sure you have backups."
);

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

let contentIsHTML = false;
let uiclicked = false;
const onFocusUI = document.createElement("div");
onFocusUI.setAttribute("contenteditable", "false");
onFocusUI.style =
  "position: relative; font-size: 1rem; color: coral; background: transparent; white-space: normal; font-family: system-ui, -apple-system, BlinkMacSystemFont, Roboto, Ubuntu, sans-serif;";
onFocusUI.innerHTML = /* html */ `
<div data-action="none" style="position: absolute; top: 0; right: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; align-content: center; background-color: midnightblue; padding: 3px; border-radius: 3px; gap: 3px 0px;" title="You can also use CMD+B, CMD+I, CMD+U on your selection and change things via inspect element!">
    <input type="text" style="position: absolute; top: 100%; right: 0; width: 80%; display: none;">
    <span data-action="undo" title="Click me to undo the last edit (or use CMD+Z)" style="cursor: pointer; padding-left: 2px; transform: translateY(15%);">←</span>
    <span data-action="redo" title="Click me to redo the last edit (or use CMD+SHIFT+Z)" style="cursor: pointer; padding-left: 2px; transform: translateY(15%);">→</span>
    &nbsp;
    <button data-action="print-location" title="Prints a clickable link in your server terminal and opens your editor to this location in the source code! You can also CMD click anywhere :)" style="cursor: pointer; border-color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; color: coral; margin-right: -1px;"><svg width="16" height="17" viewBox="0 0 24 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 11C13.1046 11 14 10.1046 14 9C14 7.89543 13.1046 7 12 7C10.8954 7 10 7.89543 10 9C10 10.1046 10.8954 11 12 11Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M18 9C18 11.973 15.8377 14.441 13 14.917V20C13 20.5523 12.5523 21 12 21C11.4477 21 11 20.5523 11 20V14.917C8.16229 14.441 6 11.973 6 9C6 5.68629 8.68629 3 12 3C15.3137 3 18 5.68629 18 9ZM12 13C14.2091 13 16 11.2091 16 9C16 6.79086 14.2091 5 12 5C9.79086 5 8 6.79086 8 9C8 11.2091 9.79086 13 12 13Z" fill="currentColor"/></svg></button>
    <button data-action="debug" title="First open chrome dev tools, then go to Sources > Workspace and click connect. Then clicking this will open this source location. You will need to dismiss the breakpoint if using react strict mode, but then you can edit the code and it will automatically sync to your files and browser when you save!" style="cursor: pointer; border-color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; color: coral; margin-left: -1px;"><svg width="16" height="17" viewBox="0 0 24 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 11C10 10.4477 10.4477 10 11 10H13C13.5523 10 14 10.4477 14 11C14 11.5523 13.5523 12 13 12H11C10.4477 12 10 11.5523 10 11Z" fill="currentColor"/><path d="M11 14C10.4477 14 10 14.4477 10 15C10 15.5523 10.4477 16 11 16H13C13.5523 16 14 15.5523 14 15C14 14.4477 13.5523 14 13 14H11Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.09447 4.74918C8.41606 4.03243 8 3.0648 8 2H10C10 3.10457 10.8954 4 12 4C13.1046 4 14 3.10457 14 2H16C16 3.0648 15.5839 4.03243 14.9055 4.74918C16.1782 5.45491 17.1673 6.6099 17.6586 8H19C19.5523 8 20 8.44772 20 9C20 9.55229 19.5523 10 19 10H18V12H19C19.5523 12 20 12.4477 20 13C20 13.5523 19.5523 14 19 14H18V16H19C19.5523 16 20 16.4477 20 17C20 17.5523 19.5523 18 19 18H17.6586C16.8349 20.3304 14.6124 22 12 22C9.38756 22 7.16508 20.3304 6.34141 18H5C4.44772 18 4 17.5523 4 17C4 16.4477 4.44772 16 5 16H6V14H5C4.44772 14 4 13.5523 4 13C4 12.4477 4.44772 12 5 12H6V10H5C4.44772 10 4 9.55229 4 9C4 8.44772 4.44772 8 5 8H6.34141C6.83274 6.6099 7.82181 5.45491 9.09447 4.74918ZM8 16V10C8 7.79086 9.79086 6 12 6C14.2091 6 16 7.79086 16 10V16C16 18.2091 14.2091 20 12 20C9.79086 20 8 18.2091 8 16Z" fill="currentColor"/></svg></button>
    &nbsp;
    <button data-action="html" title="Edit content as HTML!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">HTML</button>
    <button data-action="style" title="Edit the style of this element!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">Style</button>
    <button data-action="class" title="Edit the class of this element. Usefull for tailwind!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">Class</button>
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
    <button data-action="remove" title="Remove this element from the source code!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">✖</button>
    <button data-action="duplicate" title="Insert a duplicate of this element right after it!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">⧉</button>
    <button data-action="add" title="Add a new default element right after this element!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">+</button>
  </div>
`;
onFocusUI.addEventListener("mousedown", (e) => {
  if (["SELECT", "INPUT"].includes(e.target.tagName)) {
    uiclicked = true;
  } else {
    e.preventDefault();
  }
  const action = e.target.closest("[data-action]").dataset.action;
  if (action === "undo") {
    document.execCommand("undo", false, null);
  } else if (action === "redo") {
    document.execCommand("redo", false, null);
  } else if (action === "bold") {
    document.execCommand("bold", false, null);
  } else if (action === "italicize") {
    document.execCommand("italic", false, null);
  } else if (action === "underline") {
    document.execCommand("underline", false, null);
  } else if (action === "link") {
    const url = prompt("Please enter the url for the link:");
    if (url.trim()) document.execCommand("createLink", false, url);
  } else if (action === "html") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    if (liveEditable) {
      onFocusUI.remove();
      contentIsHTML = true;
      removeLiveEditableAttributes(liveEditable);
      liveEditable.textContent = liveEditable.innerHTML;
    }
  } else if (action === "style") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    if (liveEditable) {
      const input = onFocusUI.querySelector("input");
      input.style.display = "block";
      input.value = liveEditable.getAttribute("style");
      input.oninput = () => {
        uiclicked = true;
        liveEditable.setAttribute("style", input.value);
      };
      input.onblur = () => {
        liveEditable._react_live_update();
      };
    }
  } else if (action === "class") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    if (liveEditable) {
      const input = onFocusUI.querySelector("input");
      input.style.display = "block";
      input.value = liveEditable.getAttribute("class");
      input.oninput = () => {
        uiclicked = true;
        liveEditable.setAttribute("class", input.value);
      };
      input.onblur = () => {
        liveEditable._react_live_update();
      };
    }
  } else if (action === "remove") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    liveEditable._react_live_remove();
  } else if (action === "debug" || action === "print-location") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    liveEditable._react_live_debug(action === "print-location");
  } else if (action === "add") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    liveEditable._react_live_add_node_after();
  } else if (action === "duplicate") {
    const liveEditable = e.target.closest("[data-react-live-editable]");
    liveEditable._react_live_duplicate();
  }
});
const select = onFocusUI.querySelector("select");
select.addEventListener("change", () => {
  const liveEditable = onFocusUI.closest("[data-react-live-editable]");
  liveEditable._react_live_change(select.value.toLowerCase());
});
select.addEventListener("blur", () => {
  onFocusUI.remove();
});

const imageEditUI = document.createElement("div");
imageEditUI.style =
  "position: relative; font-size: 1rem; color: coral; background: transparent; white-space: normal; font-family: system-ui, -apple-system, BlinkMacSystemFont, Roboto, Ubuntu, sans-serif;";
imageEditUI.innerHTML = /* html */ `
  <div data-action="none" style="position: absolute; top: 0; left: 0; display: flex; justify-content: flex-end; align-content: center; background-color: midnightblue; padding: 3px; border-radius: 3px;" title="">
    <input type="text" style="position: absolute; top: 100%; right: 0; width: 80%; display: none;">
    <button data-action="print-location" title="Prints a clickable link in your server terminal and opens your editor to this location in the source code! You can also CMD click anywhere :)" style="cursor: pointer; border-color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; color: coral; margin-right: -1px;"><svg width="16" height="17" viewBox="0 0 24 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 11C13.1046 11 14 10.1046 14 9C14 7.89543 13.1046 7 12 7C10.8954 7 10 7.89543 10 9C10 10.1046 10.8954 11 12 11Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M18 9C18 11.973 15.8377 14.441 13 14.917V20C13 20.5523 12.5523 21 12 21C11.4477 21 11 20.5523 11 20V14.917C8.16229 14.441 6 11.973 6 9C6 5.68629 8.68629 3 12 3C15.3137 3 18 5.68629 18 9ZM12 13C14.2091 13 16 11.2091 16 9C16 6.79086 14.2091 5 12 5C9.79086 5 8 6.79086 8 9C8 11.2091 9.79086 13 12 13Z" fill="currentColor"/></svg></button>
    &nbsp;
    <button data-action="source" title="Edit the image source!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">Source</button>
    <button data-action="style" title="Edit the style of this image!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">Style</button>
    <button data-action="class" title="Edit the class of this image. Usefull for tailwind!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">Class</button>
    &nbsp;
    <button data-action="remove" title="Remove this image from the source code!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 2px 0 0 2px; border-style: outset; margin-right: -1px;">✖</button>
    <button data-action="duplicate" title="Insert a duplicate of this image right after it!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px; margin-right: -1px;">⧉</button>
    <button data-action="add" title="Add a new default element right after this image!" style="cursor: pointer; border-color: coral; color: coral; background: transparent; border-radius: 0 2px 2px 0; border-style: outset; border-left: none; margin-left: -1px;">+</button>
  </div>
`;
imageEditUI.addEventListener("mousedown", (e) => {
  if (["SELECT", "INPUT"].includes(e.target.tagName)) {
    uiclicked = true;
  } else {
    e.preventDefault();
  }
  const action = e.target.closest("[data-action]").dataset.action;
  if (action === "print-location") {
    imageEditUI._react_live_debug(true);
  } else if (action === "source") {
    uiclicked = true;
    const input = imageEditUI.querySelector("input");
    const image = imageEditUI.parentElement.querySelector("img");
    input.style.display = "block";
    input.value = image.getAttribute("src");
    input.oninput = () => {
      uiclicked = true;
      image.setAttribute("src", input.value);
      image.removeAttribute("width");
      image.removeAttribute("height");
      console.log(image.style);
      if (!image.getAttribute("style")) image.style = "max-width: 100%";
    };
    input.onblur = () => {
      imageEditUI._react_live_update();
    };
  } else if (action === "style") {
    uiclicked = true;
    const input = imageEditUI.querySelector("input");
    const image = imageEditUI.parentElement.querySelector("img");
    input.style.display = "block";
    input.value = image.getAttribute("style");
    input.oninput = () => {
      uiclicked = true;
      image.setAttribute("style", input.value);
    };
    input.onblur = () => {
      imageEditUI._react_live_update();
    };
  } else if (action === "class") {
    uiclicked = true;
    const input = imageEditUI.querySelector("input");
    const image = imageEditUI.parentElement.querySelector("img");
    input.style.display = "block";
    input.value = image.getAttribute("class");
    input.oninput = () => {
      uiclicked = true;
      image.setAttribute("class", input.value);
    };
    input.onblur = () => {
      imageEditUI._react_live_update();
    };
  } else if (action === "remove") {
    imageEditUI._react_live_remove();
  } else if (action === "add") {
    imageEditUI._react_live_add_node_after();
  } else if (action === "duplicate") {
    imageEditUI._react_live_duplicate();
  }
});

function setup(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.getAttribute("data-react-live-location")) {
    node._react_live_debug = (only_console_log = false) => {
      const targetLocation = node.getAttribute("data-react-live-location");
      const vscodeUrl = `vscode://file${targetLocation.startsWith("/") ? "" : "/"}${targetLocation}`;
      console.log(vscodeUrl);
      if (only_console_log) {
        const a = document.createElement("a");
        a.href = vscodeUrl;
        a.click();
      }
      fetch(
        `/_react_live_edit/update?debug=true${only_console_log ? "-console-only" : ""}&targetLocation=${encodeURIComponent(targetLocation)}`
      );
    };
  }
  if (node.getAttribute("data-react-live-editable")) {
    node._react_live_update = () => {
      if (dragSrcEl || node.dataset.reactLiveDragging) return;
      if (uiclicked) {
        uiclicked = false;
        return;
      }
      if (node === document.activeElement) return;
      onFocusUI.remove();
      const input = onFocusUI.querySelector("input");
      input.style.display = "none";
      const targetLocation = node.getAttribute("data-react-live-location");
      fetch(
        `/_react_live_edit/update?attrs=${encodeURIComponent(
          JSON.stringify({ src: node.getAttribute("src") })
        )}&newText=${encodeURIComponent(
          node.innerHTML
        )}&newStyle=${encodeURIComponent(
          node.getAttribute("style") ?? ""
        )}&newClass=${encodeURIComponent(
          node.getAttribute("class") ?? ""
        )}&targetLocation=${encodeURIComponent(targetLocation)}`
      );
    };
    node._react_live_change = (newTag) => {
      const targetLocation = node.getAttribute("data-react-live-location");
      fetch(
        `/_react_live_edit/update?newTag=${newTag}&targetLocation=${encodeURIComponent(targetLocation)}`
      );
    };
    node._react_live_add_node_after = () => {
      const targetLocation = node.getAttribute("data-react-live-location");
      fetch(
        `/_react_live_edit/update?add=true&targetLocation=${encodeURIComponent(targetLocation)}`
      );
    };
    node._react_live_duplicate = () => {
      const targetLocation = node.getAttribute("data-react-live-location");
      fetch(
        `/_react_live_edit/update?move=${encodeURIComponent(
          JSON.stringify({
            fromLocation: targetLocation,
            keepOriginal: true,
            pos: "bottom",
          })
        )}&targetLocation=${encodeURIComponent(targetLocation)}`
      );
    };
    node._react_live_remove = () => {
      const targetLocation = node.getAttribute("data-react-live-location");
      fetch(
        `/_react_live_edit/update?remove=true&targetLocation=${encodeURIComponent(targetLocation)}`
      );
      if (document.activeElement === liveEditable) {
        uiclicked = true;
      }
    };
    setupDrag(node);
    node.addEventListener("focus", () => {
      if (!node.innerHTML.trim()) {
        node.innerHTML = "<br>";
      }
      select.value = node.tagName.toLowerCase();
      node.append(onFocusUI);
    });
    node.addEventListener("blur", () => {
      if (contentIsHTML) {
        contentIsHTML = false;
        node.innerHTML = node.textContent;
      }
      console.log("blur");
      node._react_live_update();
    });
    if (node.tagName == "IMG") {
      if (node.width == 0 && node.height == 0 && node.src == "") {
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
          imageEditUI._react_live_add_node_after =
            node._react_live_add_node_after;
          imageEditUI._react_live_duplicate = node._react_live_duplicate;
          imageEditUI._react_live_remove = node._react_live_remove;
          imageEditUI._react_live_debug = node._react_live_debug;
          const controller = new AbortController();
          const signal = controller.signal;
          imageEditUI._react_live_update = () => {
            if (dragSrcEl || node.dataset.reactLiveDragging) return;
            if (uiclicked) {
              uiclicked = false;
              return;
            }
            controller.abort();
            wrapper.outerHTML = node.outerHTML;
            const input = imageEditUI.querySelector("input");
            input.style.display = "none";
            const targetLocation = node.getAttribute(
              "data-react-live-location"
            );
            fetch(
              `/_react_live_edit/update?attrs=${encodeURIComponent(
                JSON.stringify({ src: node.src })
              )}&newStyle=${encodeURIComponent(
                node.getAttribute("style") ?? ""
              )}&newClass=${encodeURIComponent(
                node.getAttribute("class") ?? ""
              )}&targetLocation=${encodeURIComponent(targetLocation)}`
            );
          };
          setTimeout(() => {
            document.addEventListener("click", imageEditUI._react_live_update, {
              signal: signal,
            });
          });
        },
        { once: true }
      );
    } else {
      node.setAttribute("contenteditable", "true");
    }
  }
  for (const child of node.children) {
    setup(child);
  }
}

window._react_live_remove_debug = (targetLocation) => {
  fetch(
    `/_react_live_edit/update?debug=false&targetLocation=${encodeURIComponent(targetLocation)}`
  );
};

const mutationObserver = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const addedNode of mutation.addedNodes) {
      setup(addedNode);
    }
    if (mutation.type === "attributes") {
      const liveEditable = mutation.target.closest(
        "[data-react-live-editable]"
      );
      if (!liveEditable) break;
      console.log("attribute");
      liveEditable._react_live_update();
    }
    if (mutation.type === "characterData" && mutation.target.parentElement) {
      const liveEditable = mutation.target.parentElement.closest(
        "[data-react-live-editable]"
      );
      if (!liveEditable) break;
      console.log("characterData");
      liveEditable._react_live_update();
    }
  }
});
mutationObserver.observe(document.body, {
  childList: true,
  subtree: true,
  attributeFilter: ["style", "class", "src"],
  characterData: true,
});

// ================================ Moving ================================
let dragSrcEl = null;
let dragTgtEl = null;
let dragGhost = null;
function handleDragStart(e) {
  if (e.target != this) return false;

  dragSrcEl = this;

  dragSrcEl.dataset.reactLiveDragging = true;
  document.querySelectorAll("[data-react-live-editable]").forEach((node) => {
    node.removeAttribute("contenteditable");
  });
  onFocusUI.remove();

  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", dragSrcEl.innerHTML);

  const scale = 0.4;
  const rect = dragSrcEl.getBoundingClientRect();
  dragGhost = dragSrcEl.cloneNode(true);
  dragGhost.style.position = "absolute";
  dragGhost.style.top = "0px";
  dragGhost.style.left = "-100%";
  dragGhost.style.height = scale * rect.height + "px";
  dragGhost.style.width = scale * rect.width + "px";
  dragGhost.style.fontSize =
    scale * parseFloat(window.getComputedStyle(dragSrcEl).fontSize) + "px";
  dragGhost.removeAttribute("data-react-live-editable");
  document.body.appendChild(dragGhost);
  e.dataTransfer.setDragImage(
    dragGhost,
    scale * (e.clientX - rect.left),
    scale * (e.clientY - rect.top)
  );
}
function handleDragOver(e) {
  if (!dragSrcEl) return;
  e.preventDefault();

  e.dataTransfer.dropEffect = "move";
}

function handleDragEnter(e) {
  if (!dragSrcEl) return;

  dragTgtEl = e.target.closest("[data-react-live-editable]");

  if (dragTgtEl == dragSrcEl) {
    document.querySelectorAll("[data-react-live-editable]").forEach((node) => {
      node.removeAttribute("data-react-live-drag");
    });
    dragTgtEl = null;
  }
}

const style = document.createElement("style");
style.innerHTML = /* css */ `
  [data-react-live-drag="bottom"] {
    border-bottom: 3px solid rgb(0, 0, 0, 0.5); 
  }
  [data-react-live-drag="top"] {
    border-top: 3px solid rgb(0, 0, 0, 0.5);
  }
`;
document.getElementsByTagName("head")[0].appendChild(style);
function handleDrag(e) {
  if (!dragSrcEl || !dragTgtEl || dragSrcEl === dragTgtEl || e.clientY === 0) {
    return;
  }

  document.querySelectorAll("[data-react-live-editable]").forEach((node) => {
    node.removeAttribute("data-react-live-drag");
  });

  const rect = dragTgtEl.getBoundingClientRect();
  const fraction = (e.clientY - rect.top) / rect.height;
  if (fraction > 0.5) {
    dragTgtEl.dataset.reactLiveDrag = "bottom";
  } else {
    dragTgtEl.dataset.reactLiveDrag = "top";
  }
}

function handleDragEnd(e) {
  if (dragSrcEl && dragTgtEl && dragSrcEl !== dragTgtEl) {
    const pos = dragTgtEl.dataset.reactLiveDrag;
    const toLocation = dragTgtEl.getAttribute("data-react-live-location");
    const fromLocation = dragSrcEl.getAttribute("data-react-live-location");
    dragTgtEl.insertAdjacentHTML(
      pos === "top" ? "beforebegin" : "afterend",
      dragSrcEl.outerHTML
    );
    dragSrcEl.remove();
    fetch(
      `/_react_live_edit/update?move=${encodeURIComponent(
        JSON.stringify({
          fromLocation,
          keepOriginal: false,
          pos,
        })
      )}&targetLocation=${encodeURIComponent(toLocation)}`
    );
  }

  dragSrcEl.removeAttribute("data-react-live-dragging");
  dragSrcEl = null;
  dragTgtEl = null;

  document.querySelectorAll("[data-react-live-editable]").forEach((node) => {
    node.removeAttribute("data-react-live-drag");
    node.setAttribute("contenteditable", "true");
  });
  dragGhost.remove();
  dragGhost = null;
}

function setupDrag(node) {
  node.setAttribute("draggable", "true");
  node.addEventListener("dragstart", handleDragStart, false);
  node.addEventListener("dragenter", handleDragEnter, false);
  node.addEventListener("dragover", handleDragOver, false);
  node.addEventListener("dragend", handleDragEnd, false);
  node.addEventListener("drag", handleDrag, false);
}

document.addEventListener("dragover", (e) => {
  if (dragTgtEl) {
    e.preventDefault();
  }
});

document.addEventListener("click", function (event) {
  if (event.ctrlKey || event.metaKey) {
    const location = event.target.closest("[data-react-live-location]");
    if (location) {
      location._react_live_debug(true);
    }
  }
});
