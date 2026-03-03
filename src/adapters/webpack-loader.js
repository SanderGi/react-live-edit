const { preprocessCode } = require("../backend");

module.exports = function (source) {
  this.cacheable();

  const options = this.getOptions();
  let newSource = preprocessCode(this.resourcePath, source, options);

  this.callback(null, newSource);
};
