import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebars: SidebarsConfig = {
  docsSidebar: [
    "index",
    "overview",
    {
      type: "category",
      label: "Using the app",
      items: ["user-guide", "public-features"],
    },
    {
      type: "category",
      label: "Moderation and administration",
      items: ["admin-workflows", "roles-and-access"],
    },
    {
      type: "category",
      label: "How it all connects",
      items: ["how-the-platform-works", "operations"],
    },
  ],
};

export default sidebars;
