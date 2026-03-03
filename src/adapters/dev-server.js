const path = require("path");
const { randomUUID } = require("crypto");
const express = require("express");
const { update, getJSX } = require("../backend");

module.exports.App =
  (dirname = "app") =>
  () => {
    const app = express();
    const directoryPath = path.join(process.cwd(), dirname);
    const uuid = randomUUID();

    app.get("/.well-known/appspecific/com.chrome.devtools.json", (req, res) => {
      res.json({
        workspace: {
          root: directoryPath,
          uuid,
        },
      });
    });

    app.get("/_react_live_edit/update", (req, res) => {
      const targetLocation = req.query.targetLocation;

      if (
        update(directoryPath, targetLocation, {
          newTag: req.query.newTag,
          newText: req.query.newText,
          newStyle: req.query.newStyle,
          newClass: req.query.newClass,
          remove: req.query.remove,
          move: req.query.move ? JSON.parse(req.query.move) : null,
          add: req.query.add,
          debug: req.query.debug,
          attrs: req.query.attrs ? JSON.parse(req.query.attrs) : undefined,
        })
      ) {
        res.sendStatus(200);
      } else {
        res.sendStatus(400);
      }
    });
    return app;
  };
