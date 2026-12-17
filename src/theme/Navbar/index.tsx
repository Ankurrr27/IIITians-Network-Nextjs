import { useEffect } from "react";
import { useColorMode } from "@docusaurus/theme-common";
import { useNavbarMobileSidebar } from "@docusaurus/theme-common/internal";
import NavbarMobileSidebar from "@docusaurus/theme-classic/lib/theme/Navbar/MobileSidebar";
import SiteHeader from "../../components/SiteHeader";

export default function Navbar() {
  const { setColorMode } = useColorMode();
  const mobileSidebar = useNavbarMobileSidebar();

  useEffect(() => {
    setColorMode("light");
    document.documentElement.dataset.theme = "light";
    document.body.dataset.theme = "light";
    localStorage.removeItem("iiitians-theme-mode");
  }, [setColorMode]);

  return (
    <SiteHeader
      pathname="/docs/overview"
      isDarkMode={false}
      docsSidebarOpen={mobileSidebar.shown}
      onDocsSidebarToggle={mobileSidebar.toggle}
      navbarChildren={
        <>
          <div
            role="presentation"
            className="navbar-sidebar__backdrop"
            onClick={mobileSidebar.toggle}
          />
          <NavbarMobileSidebar />
        </>
      }
    />
  );
}
