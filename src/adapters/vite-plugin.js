const { preprocessCode } = require("../backend");
const { App } = require("./dev-server");

module.exports = (config) => {
  const directory = config.dirname || "src";
  return {
    name: "react-live-edit-vite-plugin",
    enforce: "pre",
    transform(src, id) {
      if (!config.test.test(id)) return;

      const newSource = preprocessCode(id, src, config.options);
      return {
        code: newSource,
        map: null, // Source maps can be generated if needed
      };
    },
    configureServer(server) {
      server.middlewares.use(App(directory)());
    },
  };
};
