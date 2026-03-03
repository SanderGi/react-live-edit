import reactLiveEditPlugin from "react-live-edit/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    reactLiveEditPlugin({
      test: /\.(jsx|tsx)$/,
      options: {
        // editable: "manual",
        customComponents: ["FeatureCard", "MilestoneCard", "TeamQuote"],
      },
    }),
  ],
});
