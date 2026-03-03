const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const { App } = require("react-live-edit/dev-server");

module.exports = {
  mode: "development", // Set to 'production' for production builds
  entry: "./app/index.js", // Main React entry file
  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "bundle.js",
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        include: [path.resolve(__dirname, "app"), path.resolve(__dirname)],
        use: {
          loader: "babel-loader",
          options: {
            presets: ["@babel/preset-env", "@babel/preset-react"],
          },
        },
      },
      {
        test: /\.(jsx|tsx)$/,
        exclude: /node_modules/,
        include: path.resolve(__dirname, "app"),
        use: {
          loader: "react-live-edit/webpack-loader",
          options: {
            // editable: "manual",
            customComponents: ["FeatureCard", "MilestoneCard", "TeamQuote"],
          },
        },
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./app/index.html",
    }),
  ],
  devtool: "source-map",
  devServer: {
    static: {
      directory: path.join(__dirname, "dist"),
    },
    port: 3000,
    hot: true, // Enable Hot Module Replacement
    open: true, // Open browser automatically
    app: App("app"),
  },
};
