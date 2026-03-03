const path = require("path");

module.exports = {
  webpack(config, { dev }) {
    if (dev) {
      config.module.rules.push({
        test: /\.(jsx|tsx)$/,
        exclude: /node_modules/,
        include: path.resolve(__dirname, "app"),
        use: {
          loader: "react-live-edit/webpack-loader",
          options: {
            customComponents: ["FeatureCard", "MilestoneCard", "TeamQuote"],
          },
        },
      });
    }

    return config;
  },
};
