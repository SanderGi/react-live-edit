const fs = require("fs");
const path = require("path");

function isWithin(directoryPath, filePath) {
  const rel = path.relative(directoryPath, filePath);
  return rel && !rel.startsWith("../") && rel !== "..";
}

const parser = require("@babel/parser");
const traverse = require("@babel/traverse").default;
const generate = require("@babel/generator").default;
const t = require("@babel/types");
const prettier = require("@prettier/sync").default;

const LIVE_LOCATION_ATTR = "data-react-live-location";
const LIVE_EDITABLE_ATTR = "data-react-live-editable";
const ATTR_CUSTOM_COMPONENT = "data-react-live-custom-component";
const ATTR_INSTANCE_CHILD = "data-react-live-instance-child";
const INTERNAL_LOCATION_PROP = "__reactLiveLocation";
const INTERNAL_EDITABLE_PROP = "__reactLiveEditable";

function getJSXTagName(node) {
  return t.isJSXIdentifier(node.openingElement.name)
    ? node.openingElement.name.name
    : null;
}

function getNamedAttribute(attributes, name) {
  return attributes.find(
    (attr) => t.isJSXAttribute(attr) && t.isJSXIdentifier(attr.name, { name })
  );
}

function getNamedAttributeIndex(attributes, name) {
  return attributes.findIndex(
    (attr) => t.isJSXAttribute(attr) && t.isJSXIdentifier(attr.name, { name })
  );
}

function setStringAttribute(attributes, name, value) {
  let attribute = getNamedAttribute(attributes, name);
  if (!attribute) {
    attribute = t.jsxAttribute(t.jsxIdentifier(name));
    attributes.push(attribute);
  }
  attribute.value = t.stringLiteral(value);
}

function setBooleanAttribute(attributes, name) {
  let attribute = getNamedAttribute(attributes, name);
  if (!attribute) {
    attribute = t.jsxAttribute(t.jsxIdentifier(name));
    attributes.push(attribute);
  } else {
    attribute.value = null;
  }
}

function removeNamedAttribute(attributes, name) {
  const attributeIndex = getNamedAttributeIndex(attributes, name);
  if (attributeIndex !== -1) {
    attributes.splice(attributeIndex, 1);
  }
}

function normalizeCustomComponentNames(options = {}) {
  if (!options.customComponents) return new Set();
  const raw = Array.isArray(options.customComponents)
    ? options.customComponents
    : Object.keys(options.customComponents);
  return new Set(raw.filter(Boolean));
}

function isCustomComponent(node, customComponentNames) {
  const name = getJSXTagName(node);
  return !!name && customComponentNames.has(name);
}

function parseJSX(text) {
  const content = parser.parse(
    `function fn() { return <div>${text.replaceAll(
      "<br>",
      "<br></br>"
    )}</div>; }`,
    {
      sourceType: "module",
      plugins: ["jsx"],
    }
  );
  traverse(content, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      const style = getNamedAttribute(attributes, "style");
      if (!style) return;
      style.value = convertHtmlStyleToJsx(style.value.value);
    },
  });
  return content.program.body[0].body.body[0].argument.children;
}

function convertHtmlStyleToJsx(styleString) {
  const styleObject = {};
  const declarations = styleString.split(";");

  for (const declaration of declarations) {
    const trimmedDeclaration = declaration.trim();
    if (trimmedDeclaration === "") continue;
    if (trimmedDeclaration.startsWith("/*")) continue; // ignore comments

    const parts = trimmedDeclaration.split(":");
    if (parts.length < 2) continue; // Skip malformed declarations

    const propertyName = parts[0].trim();
    const propertyValue = parts.slice(1).join(":").trim(); // Handle values with colons

    // Convert to camelCase
    const camelCasedPropertyName = propertyName.replace(/-(\w)/g, (_, char) =>
      char.toUpperCase()
    );

    styleObject[camelCasedPropertyName] = propertyValue;
  }
  return t.jsxExpressionContainer(
    t.objectExpression(
      Object.entries(styleObject).map((ent) =>
        t.objectProperty(t.identifier(ent[0]), t.stringLiteral(ent[1]))
      )
    )
  );
}

/**
 * @param {parser.ParseResult<t.File>} ast
 * @param {string} targetLocation
 * @param {(path: import("@babel/traverse").NodePath<t.JSXElement>, attributes: (t.JSXAttribute | t.JSXSpreadAttribute)[]) => void} callback
 */
function traverseTo(ast, targetLocation, callback) {
  const filePath = targetLocation.split(":", 2)[0];
  let found = false;
  traverse(ast, {
    JSXElement(path) {
      const location = nodeToLocation(filePath, path.node);
      if (location !== targetLocation) return;

      const attributes = path.node.openingElement.attributes;
      const liveEditable = getNamedAttribute(attributes, LIVE_EDITABLE_ATTR);
      callback(path, attributes, liveEditable);
      found = true;
      path.stop();
    },
  });
  return found;
}

function saveUpdatedCode(filePath, ast, originalCode) {
  const output = generate(
    ast,
    {
      retainLines: true,
      comments: true,
    },
    originalCode
  );
  fs.writeFileSync(
    filePath,
    prettier.format(output.code, { parser: "babel" }),
    "utf-8"
  );
}

module.exports.update = (directoryPath, targetLocation, delta) => {
  const filePath = targetLocation.split(":", 2)[0];
  if (!isWithin(directoryPath, filePath)) return false;
  const {
    newTag,
    newText,
    newStyle,
    newClass,
    remove,
    move,
    add,
    debug,
    attrs,
  } = delta;

  const code = fs.readFileSync(filePath, "utf-8");
  const ast = parser.parse(code, {
    sourceType: "module",
    plugins: ["jsx"],
  });

  if (move) {
    const { fromLocation, keepOriginal } = move;
    const fromFilePath = fromLocation.split(":", 2)[0];
    let fromAST = ast;
    if (fromFilePath != filePath) {
      if (!isWithin(directoryPath, fromFilePath)) return false;
      move.fromCode = fs.readFileSync(fromFilePath, "utf-8");
      fromAST = parser.parse(move.fromCode, {
        sourceType: "module",
        plugins: ["jsx"],
      });
    }
    const found = traverseTo(fromAST, fromLocation, (path) => {
      move.node = t.cloneNode(path.node, true, true);
      if (!keepOriginal) {
        path.remove();
      }
    });
    if (!found) throw new Error("Could not find element to move :(");
    if (fromFilePath != filePath) {
      saveUpdatedCode(fromFilePath, fromAST, move.fromCode);
    }
  }

  const found = traverseTo(
    ast,
    targetLocation,
    (path, attributes, liveEditable) => {
      if (debug && debug.startsWith("true")) {
        console.warn(
          "\x1b[34m", // set color to blue
          "DEBUG",
          targetLocation,
          "\x1b[0m" // reset color
        );
        if (debug !== "true-console-only") {
          path.node.children.unshift(
            parseJSX(
              /* js */ `{(() => {debugger; window._react_live_remove_debug("${targetLocation}"); /* this is the source code you're looking for */})()}`
            )[0]
          );
        }
      } else if (debug === "false") {
        const index = path.node.children.findIndex(
          (c) => c.type === "JSXExpressionContainer"
        );
        if (index != -1) {
          path.node.children.splice(index, 1);
        }
      }
      // if (!liveEditable) return;
      if (newTag) {
        path.node.openingElement.name.name = newTag;
        path.node.closingElement.name.name = newTag;
        if (newTag === "img") {
          path.node.closingElement = null;
          path.node.children = [];
          path.node.openingElement.selfClosing = true;
        }
      }
      if (newText) {
        path.node.children = parseJSX(newText);
      }
      if (newStyle !== undefined) {
        if (!newStyle) {
          removeNamedAttribute(attributes, "style");
        } else {
          let style = getNamedAttribute(attributes, "style");
          if (!style) {
            style = t.jsxAttribute(t.jsxIdentifier("style"));
            attributes.push(style);
          }
          style.value = convertHtmlStyleToJsx(newStyle);
        }
      }
      if (newClass !== undefined) {
        if (!newClass) {
          removeNamedAttribute(attributes, "className");
        } else {
          let classNames = getNamedAttribute(attributes, "className");
          if (!classNames) {
            classNames = t.jsxAttribute(t.jsxIdentifier("className"));
            attributes.push(classNames);
          }
          classNames.value = t.stringLiteral(newClass);
        }
      }
      if (attrs !== undefined) {
        for (const [key, value] of Object.entries(attrs)) {
          if (value === null) {
            removeNamedAttribute(attributes, key);
          } else {
            let attr = getNamedAttribute(attributes, key);
            if (!attr) {
              attr = t.jsxAttribute(t.jsxIdentifier(key));
              attributes.push(attr);
            }
            attr.value = t.stringLiteral(value);
          }
        }
      }
      if (remove === "true") {
        path.remove();
      }
      const insertions = [];
      if (move && move.node) {
        insertions.push({
          node: move.node,
          pos: move.pos,
        });
      }
      if (add) {
        insertions.push({
          node: parseJSX(
            "<p data-react-live-editable>Click to edit me and drag to move me!</p>"
          )[0],
          pos: "bottom",
        });
      }
      for (const { node, pos } of insertions) {
        const insertionIX = path.parent.children.findIndex(
          (c) => c === path.node
        );
        const offset = pos === "top" ? 0 : 1;
        path.parent.children.splice(insertionIX + offset, 0, node);
      }
    }
  );

  if (move && !found) {
    throw new Error("Failed to move element :(");
  }

  removeLocationAttributes(ast);
  saveUpdatedCode(filePath, ast, code);

  return true;
};

function nodeToLocation(filePath, node) {
  let line = node.openingElement.loc.end.line;
  let column = node.openingElement.loc.end.column;
  if (node.children.length > 0) {
    line = node.children[0].loc.end.line;
    column = node.children[0].loc.end.column;
  }
  return `${filePath}:${line}:${column}`;
}

function insertLocationAttributes(filePath, ast, customComponentNames) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      const locationAttrName = isCustomComponent(path.node, customComponentNames)
        ? INTERNAL_LOCATION_PROP
        : LIVE_LOCATION_ATTR;
      setStringAttribute(
        attributes,
        locationAttrName,
        nodeToLocation(filePath, path.node)
      );
    },
  });
}

function removeLocationAttributes(ast) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      removeNamedAttribute(attributes, LIVE_LOCATION_ATTR);
      removeNamedAttribute(attributes, INTERNAL_LOCATION_PROP);
      removeNamedAttribute(attributes, INTERNAL_EDITABLE_PROP);
    },
  });
}

function insertLiveEditableAttributes(ast, customComponentNames) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      const editable = getNamedAttribute(attributes, LIVE_EDITABLE_ATTR);
      const internalEditable = getNamedAttribute(
        attributes,
        INTERNAL_EDITABLE_PROP
      );
      if (editable) {
        path.skip();
        return;
      }
      if (internalEditable) {
        return;
      }
      const tagName = getJSXTagName(path.node);
      const isCustom = isCustomComponent(path.node, customComponentNames);
      const isCandidate =
        tagName === "img" ||
        isCustom ||
        !path.node.children.every(
          (node) => node.type !== "JSXText" || !node.value.trim()
        );
      if (!isCandidate) return;
      if (isCustom) {
        setBooleanAttribute(attributes, INTERNAL_EDITABLE_PROP);
      } else {
        setBooleanAttribute(attributes, LIVE_EDITABLE_ATTR);
        path.skip();
      }
    },
  });
}

function nodeToTextLocation(filePath, node) {
  if (!node.loc) return null;
  return `${filePath}:${node.loc.end.line}:${node.loc.end.column}`;
}

function markCustomComponentInstanceChildren(filePath, node) {
  node.children = node.children.map((child) => {
    if (t.isJSXElement(child)) {
      setBooleanAttribute(child.openingElement.attributes, ATTR_INSTANCE_CHILD);
      return child;
    }
    if (!t.isJSXText(child)) return child;
    if (!child.value.trim()) return child;

    const textLocation = nodeToTextLocation(filePath, child);
    const spanAttributes = [];
    if (textLocation) {
      spanAttributes.push(
        t.jsxAttribute(
          t.jsxIdentifier(LIVE_LOCATION_ATTR),
          t.stringLiteral(textLocation)
        )
      );
    }
    spanAttributes.push(t.jsxAttribute(t.jsxIdentifier(LIVE_EDITABLE_ATTR)));
    spanAttributes.push(t.jsxAttribute(t.jsxIdentifier(ATTR_INSTANCE_CHILD)));

    return t.jsxElement(
      t.jsxOpeningElement(t.jsxIdentifier("span"), spanAttributes, false),
      t.jsxClosingElement(t.jsxIdentifier("span")),
      [t.jsxText(child.value)]
    );
  });
}

function wrapCustomComponentNodes(filePath, ast, customComponentNames) {
  traverse(ast, {
    JSXElement(path) {
      if (!isCustomComponent(path.node, customComponentNames)) return;

      const originalAttributes = path.node.openingElement.attributes;
      const locationAttr = getNamedAttribute(
        originalAttributes,
        INTERNAL_LOCATION_PROP
      );
      const editableAttr = getNamedAttribute(
        originalAttributes,
        INTERNAL_EDITABLE_PROP
      );
      if (!locationAttr || !editableAttr || !locationAttr.value) return;

      const locationValue = t.isStringLiteral(locationAttr.value)
        ? locationAttr.value.value
        : null;
      if (!locationValue) return;

      const child = t.cloneNode(path.node, true);
      markCustomComponentInstanceChildren(filePath, child);
      removeNamedAttribute(child.openingElement.attributes, INTERNAL_LOCATION_PROP);
      removeNamedAttribute(child.openingElement.attributes, INTERNAL_EDITABLE_PROP);

      const wrapper = t.jsxElement(
        t.jsxOpeningElement(
          t.jsxIdentifier("div"),
          [
            t.jsxAttribute(
              t.jsxIdentifier(LIVE_LOCATION_ATTR),
              t.stringLiteral(locationValue)
            ),
            t.jsxAttribute(t.jsxIdentifier(LIVE_EDITABLE_ATTR)),
            t.jsxAttribute(
              t.jsxIdentifier(ATTR_CUSTOM_COMPONENT),
              t.stringLiteral(getJSXTagName(path.node) || "component")
            ),
          ],
          false
        ),
        t.jsxClosingElement(t.jsxIdentifier("div")),
        [child]
      );

      path.replaceWith(wrapper);
      path.skip();
    },
  });
}

function ensureClientRuntimeImport(ast) {
  const body = ast.program.body;
  const hasClientImport = body.some(
    (node) =>
      t.isImportDeclaration(node) &&
      t.isStringLiteral(node.source, { value: "react-live-edit/client" })
  );
  if (hasClientImport) return;

  const importNode = t.importDeclaration(
    [],
    t.stringLiteral("react-live-edit/client")
  );

  let insertIndex = 0;
  while (
    insertIndex < body.length &&
    t.isExpressionStatement(body[insertIndex]) &&
    typeof body[insertIndex].directive === "string"
  ) {
    insertIndex += 1;
  }
  body.splice(insertIndex, 0, importNode);
}

function removeInternalRuntimeProps(ast) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      removeNamedAttribute(attributes, INTERNAL_LOCATION_PROP);
      removeNamedAttribute(attributes, INTERNAL_EDITABLE_PROP);
    },
  });
}

module.exports.preprocessCode = (filePath, code, options = {}) => {
  const customComponentNames = normalizeCustomComponentNames(options);
  const ast = parser.parse(code, {
    sourceType: "module",
    plugins: ["jsx"],
  });
  insertLocationAttributes(filePath, ast, customComponentNames);
  if (options.editable !== "manual") {
    insertLiveEditableAttributes(ast, customComponentNames);
  }
  wrapCustomComponentNodes(filePath, ast, customComponentNames);
  removeInternalRuntimeProps(ast);
  ensureClientRuntimeImport(ast);
  return generate(
    ast,
    {
      retainLines: true,
      comments: true,
    },
    code
  ).code;
};
