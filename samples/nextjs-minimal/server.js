const express = require("express");
const next = require("next");
const { App: LiveEditApp } = require("react-live-edit/dev-server");

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "3000", 10);
const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = express();
  server.use(LiveEditApp("app")());

  server.all(/.*/, (req, res) => handle(req, res));

  server.listen(port, () => {
    console.log(`> Next.js sample ready on http://localhost:${port}`);
  });
});
