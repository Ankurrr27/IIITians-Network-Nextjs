import type { Config } from "@docusaurus/types";
import tailwindcss from "@tailwindcss/postcss";

const config: Config = {
  title: "IIITians Network Docs",
  tagline: "How the network works, feature by feature",
  url: "https://www.iiitiansnetwork.in",
  baseUrl: "/docs/",
  onBrokenLinks: "throw",
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: "throw",
    },
  },
  trailingSlash: true,
  plugins: [
    () => ({
      name: "tailwind-postcss",
      configurePostCss(options) {
        return {
          ...options,
          plugins: [...options.plugins, tailwindcss()],
        };
      },
    }),
  ],
  presets: [
    [
      "classic",
      {
        docs: {
          path: "docs-site/docs",
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
        },
        blog: false,
        theme: {
          customCss: "./docs-site/src/css/custom.css",
        },
      },
    ],
  ],
  themeConfig: {
    colorMode: {
      defaultMode: "light",
      disableSwitch: true,
      respectPrefersColorScheme: false,
    },
    navbar: {
      title: "IIITians Network",
      items: [],
    },
    footer: {
      style: "dark",
      copyright: `Copyright © ${new Date().getFullYear()} IIITians Network`,
    },
    prism: {
      additionalLanguages: ["bash", "json"],
    },
  },
};

export default config;
