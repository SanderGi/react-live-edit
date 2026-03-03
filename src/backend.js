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
      const style = attributes.find((attr) => attr.name.name == "style");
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
      const liveEditable = attributes.find(
        (attr) => attr.name.name === "data-react-live-editable"
      );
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
          const ix = attributes.findIndex((attr) => attr.name.name === "style");
          if (ix != -1) {
            attributes.splice(ix, 1);
          }
        } else {
          let style = attributes.find((attr) => attr.name.name === "style");
          if (!style) {
            style = t.jsxAttribute(t.jsxIdentifier("style"));
            attributes.push(style);
          }
          style.value = convertHtmlStyleToJsx(newStyle);
        }
      }
      if (newClass !== undefined) {
        if (!newClass) {
          const ix = attributes.findIndex(
            (attr) => attr.name.name === "className"
          );
          if (ix != -1) {
            attributes.splice(ix, 1);
          }
        } else {
          let classNames = attributes.find(
            (attr) => attr.name.name === "className"
          );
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
            const ix = attributes.findIndex((attr) => attr.name.name === key);
            if (ix != -1) {
              attributes.splice(ix, 1);
            }
          } else {
            let attr = attributes.find((attr) => attr.name.name === key);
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

function insertLocationAttributes(filePath, ast) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      let location = attributes.find(
        (attr) => attr.name.name === "data-react-live-location"
      );
      if (!location) {
        location = t.jsxAttribute(t.jsxIdentifier("data-react-live-location"));
        attributes.push(location);
      }
      location.value = t.stringLiteral(nodeToLocation(filePath, path.node));
    },
  });
}

function removeLocationAttributes(ast) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      const locationIX = attributes.findIndex(
        (attr) => attr.name.name === "data-react-live-location"
      );
      if (locationIX != -1) {
        attributes.splice(locationIX, 1);
      }
    },
  });
}

function insertLiveEditableAttributes(ast) {
  traverse(ast, {
    JSXElement(path) {
      const attributes = path.node.openingElement.attributes;
      const editable = attributes.find(
        (attr) => attr.name.name === "data-react-live-editable"
      );
      if (editable) {
        path.skip();
        return;
      }
      const tagName = path.node.openingElement.name.name;
      const isCandidate =
        tagName === "img" ||
        !path.node.children.every(
          (node) => node.type !== "JSXText" || !node.value.trim()
        );
      if (!isCandidate) return;
      attributes.push(
        t.jsxAttribute(t.jsxIdentifier("data-react-live-editable"))
      );
      path.skip();
    },
  });
}

module.exports.preprocessCode = (filePath, code, options) => {
  const ast = parser.parse(code, {
    sourceType: "module",
    plugins: ["jsx"],
  });
  insertLocationAttributes(filePath, ast);
  if (options.editable !== "manual") {
    insertLiveEditableAttributes(ast);
  }
  return (
    'import "react-live-edit/client";\n' +
    generate(
      ast,
      {
        retainLines: true,
        comments: true,
      },
      code
    ).code
  );
};
