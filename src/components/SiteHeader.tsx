"use client";
/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { ChevronDown, Menu, PanelLeft, X } from "lucide-react";
import styles from "./Navigation.module.css";

type QuickLink = {
  title: string;
  subtitle: string;
  href: string;
};

const navItems = [
  { name: "Home", href: "/#home" },
  { name: "Institutes", href: "/colleges" },
  { name: "Event", href: "/events" },
  { name: "Placement", href: "/placement" },
  { name: "Legacy", href: "/legacy" },
  { name: "Discuss", href: "/discuss" },
  { name: "Opportunity", href: "/opportunities" },
  { name: "Merch", href: "/merchandise" },
  { name: "Team", href: "/team" },
  { name: "Contact", href: "/contact" },
];

const quickLinks: Record<string, QuickLink[]> = {
  Institutes: [
    { title: "Explore Institutes", subtitle: "Browse and compare all IIITs", href: "/colleges" },
    { title: "Add Campus Images", subtitle: "Share campus memories", href: "/gallery" },
    { title: "Gallery Guide", subtitle: "How campus photos are approved", href: "/guide?flow=gallery" },
    { title: "Register your Club", subtitle: "Create a student club account", href: "/discuss?clubAccount=true" },
    { title: "Club Register Guide", subtitle: "Steps for club verification", href: "/guide?flow=club-register" },
  ],
  Events: [
    { title: "Explore Events", subtitle: "See public events and updates", href: "/events" },
    { title: "Register Your Event", subtitle: "Post through a club account", href: "/discuss?clubAccount=true" },
    { title: "Event Guide", subtitle: "Learn how event posting works", href: "/guide?flow=events" },
  ],
  Placements: [
    { title: "Placement Explorer", subtitle: "Compare college placement data", href: "/placement" },
    { title: "How to Read Placements", subtitle: "Understand branches and stats", href: "/guide?flow=placement" },
  ],
  Legacy: [
    { title: "Network Legacy", subtitle: "Browse legacy members", href: "/legacy" },
    { title: "Register Your Account", subtitle: "Submit your legacy profile", href: "/legacy#legacy-form" },
    { title: "Legacy Guide", subtitle: "How legacy approval works", href: "/guide?flow=legacy" },
  ],
  Opportunities: [
    { title: "Browse Opportunities", subtitle: "Explore all verified listings", href: "/opportunities" },
    { title: "Post Opportunity", subtitle: "Recruiters: submit a listing", href: "/opportunities?post=true" },
    { title: "For Recruiters", subtitle: "Hire across all IIITs", href: "/opportunities#recruiters" },
    { title: "Startup Roles", subtitle: "Founding & early-stage roles", href: "/opportunities#startups" },
  ],
  Discuss: [
    { title: "Make Announcement", subtitle: "Post an update as a club", href: "/discuss?clubAccount=true" },
    { title: "Register Your Club", subtitle: "Create a Discuss account", href: "/discuss?clubAccount=true&mode=register" },
    { title: "Discuss Guide", subtitle: "Posting and moderation flow", href: "/guide?flow=discuss" },
  ],
  Team: [
    { title: "Meet the Team", subtitle: "See IIITians Network members", href: "/team" },
    { title: "Register into Network", subtitle: "Fill the team form", href: "/team/join" },
    { title: "Team Guide", subtitle: "Learn how team joining works", href: "/guide?flow=team" },
  ],
  Contact: [
    { title: "Email", subtitle: "Official inquiries and collaboration", href: "mailto:iiitiansnetwork@gmail.com" },
    { title: "Instagram", subtitle: "Updates, highlights, and fast messages", href: "https://www.instagram.com/iiitiansnetwork" },
    { title: "Contact Page", subtitle: "All official channels", href: "/contact" },
  ],
};

function getQuickLinkGroup(name: string) {
  if (name === "Event") return "Events";
  if (name === "Placement") return "Placements";
  if (name === "Opportunity") return "Opportunities";
  return name;
}

function isActiveNavItem(
  name: string,
  href: string,
  pathname: string,
  hasClubAccountQuery: boolean
) {
  if (href === "/#home") return pathname === "/";
  if (name === "Institutes") {
    return (
      pathname.startsWith("/colleges") ||
      pathname.startsWith("/gallery") ||
      (pathname.startsWith("/discuss") && hasClubAccountQuery)
    );
  }
  if (name === "Discuss") return pathname.startsWith("/discuss") && !hasClubAccountQuery;
  return pathname.startsWith(href === "/docs/" ? "/docs" : href);
}

export default function SiteHeader({
  pathname,
  hasClubAccountQuery = false,
  isDarkMode,
  docsSidebarOpen = false,
  onDocsSidebarToggle,
  navbarChildren,
  onNavigate,
}: {
  pathname: string;
  hasClubAccountQuery?: boolean;
  isDarkMode: boolean;
  docsSidebarOpen?: boolean;
  onDocsSidebarToggle?: () => void;
  navbarChildren?: ReactNode;
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [mobileQuickOpen, setMobileQuickOpen] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState("");
  const [profilePhotoError, setProfilePhotoError] = useState(false);
  const [profileEmail, setProfileEmail] = useState("");
  const isSolidNav = isDarkMode || isScrolled;

  useEffect(() => {
    const syncProfilePhoto = () => {
      const hasProfileSession = !!localStorage.getItem("legacyProfileToken");
      setProfilePhotoError(false);
      setProfilePhoto(hasProfileSession ? localStorage.getItem("legacyProfilePhoto") || "" : "");
      setProfileEmail(hasProfileSession ? localStorage.getItem("legacyProfileEmail") || "" : "");
    };

    syncProfilePhoto();
    window.addEventListener("legacy-profile-updated", syncProfilePhoto);
    return () => window.removeEventListener("legacy-profile-updated", syncProfilePhoto);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const hero = document.getElementById("hero");
      setIsScrolled(hero ? hero.getBoundingClientRect().bottom <= 80 : window.scrollY > 10);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    onNavigate?.(event, href);
    setIsOpen(false);
    setMobileQuickOpen("");
  };

  const profileHref = profileEmail
    ? `/legacy/profile/${encodeURIComponent(profileEmail.split("@")[0])}`
    : "/legacy/profile";

  const headerClass = [
    styles.navbarRoot,
    isDarkMode ? styles.navbarDark : isScrolled ? styles.navbarLight : styles.navbarAtTop,
  ].join(" ");

  return (
    <>
      <nav
        className={`navbar navbar--fixed-top ${headerClass} ${docsSidebarOpen ? "navbar-sidebar--show" : ""}`}
      >
        <div className={styles.shell}>
          <div className={styles.brandGroup}>
            <a href="/" onClick={(event) => handleLinkClick(event, "/")} className={styles.brand}>
              <img
                src={isSolidNav && !isDarkMode ? "/IIITians-Network-Logo-Blue.png" : "/IIITians-Network-Logo-Light.png"}
                width="56"
                height="56"
                alt="IIITians Network"
              />
              <span className={isSolidNav && !isDarkMode ? styles.brandTextSolid : styles.brandTextTop}>
                IIITians Network
              </span>
            </a>
            <a
              href="https://esports.iiitiansnetwork.in"
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.esports} ${isSolidNav && !isDarkMode ? styles.esportsSolid : ""}`}
              title="Inter-IIIT Esports Championship"
            >
              <span
                className={`${styles.esportsLogo} ${isSolidNav && !isDarkMode ? styles.esportsLogoSolid : ""}`}
                style={{
                  WebkitMask: "url(/ieclogo.png) center/contain no-repeat",
                  mask: "url(/ieclogo.png) center/contain no-repeat",
                }}
                aria-hidden="true"
              />
              <span className={isSolidNav && !isDarkMode ? styles.brandTextSolid : styles.brandTextTop}>
                InterIIIT Esports
              </span>
            </a>
          </div>

          <div className={styles.desktopLinks}>
            {navItems.map((item) => {
              const links = quickLinks[getQuickLinkGroup(item.name)];
              const active = isActiveNavItem(
                item.name,
                item.href,
                pathname,
                hasClubAccountQuery
              );
              return (
                <div key={item.name} className={styles.navItem}>
                  <a
                    href={item.href}
                    onClick={(event) => handleLinkClick(event, item.href)}
                    aria-current={active ? "page" : undefined}
                    className={`${styles.navLink} ${isSolidNav ? styles.navLinkSolid : styles.navLinkTop} ${active ? styles.navLinkActive : ""}`}
                  >
                    {item.name}
                  </a>
                  {links && (
                    <div className={styles.dropdown}>
                      {links.map((link) => (
                        <a
                          key={`${link.title}-${link.href}`}
                          href={link.href}
                          onClick={(event) => handleLinkClick(event, link.href)}
                          className={styles.dropdownLink}
                        >
                          <span>{link.title}</span>
                          <small>{link.subtitle}</small>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className={styles.menuButtons}>
            <a
              href={profileHref}
              onClick={(event) => handleLinkClick(event, profileHref)}
              className={`${styles.profileLink} ${isSolidNav ? styles.profileLinkSolid : styles.profileLinkTop}`}
              aria-label="Open your legacy profile"
              title="My legacy profile"
            >
              {profilePhoto && !profilePhotoError ? (
                <img src={profilePhoto} alt="" className={styles.profileAvatar} onError={() => setProfilePhotoError(true)} />
              ) : (
                <img
                  src="/legacy-graduate-avatar.png"
                  alt=""
                  className={`${styles.profileAvatar} ${styles.profileAvatarDefault}`}
                />
              )}
            </a>
            {onDocsSidebarToggle && (
              <button
                type="button"
                onClick={onDocsSidebarToggle}
                className={`${styles.docsSidebarToggle} ${isSolidNav ? styles.menuToggleSolid : styles.menuToggleTop}`}
                aria-label="Toggle documentation sidebar"
                aria-expanded={docsSidebarOpen}
              >
                <PanelLeft size={22} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className={`${styles.menuToggle} ${isSolidNav ? styles.menuToggleSolid : styles.menuToggleTop}`}
              aria-label="Open navigation"
              aria-expanded={isOpen}
            >
              <Menu size={24} />
            </button>
          </div>
        </div>
        {navbarChildren}
      </nav>

      {isOpen && (
        <>
          <button
            type="button"
            className={styles.overlay}
            onClick={() => setIsOpen(false)}
            aria-label="Close navigation"
          />
          <aside className={`${styles.drawer} ${isDarkMode ? styles.drawerDark : ""}`}>
            <div className={`${styles.drawerHeader} ${isDarkMode ? styles.drawerHeaderDark : ""}`}>
              <span>Menu</span>
              <button type="button" onClick={() => setIsOpen(false)} aria-label="Close navigation">
                <X size={20} />
              </button>
            </div>
            <div className={styles.drawerLinks}>
              {navItems.map((item) => {
                const links = quickLinks[getQuickLinkGroup(item.name)];
                const active = isActiveNavItem(
                  item.name,
                  item.href,
                  pathname,
                  hasClubAccountQuery
                );
                const isExpanded = mobileQuickOpen === item.name;
                return (
                  <div key={item.name} className={styles.mobileItem}>
                    <div className={`${styles.mobileRow} ${active ? styles.mobileRowActive : ""} ${isDarkMode ? styles.mobileRowDark : ""}`}>
                      <a
                        href={item.href}
                        onClick={(event) => handleLinkClick(event, item.href)}
                        aria-current={active ? "page" : undefined}
                      >
                        {item.name}
                      </a>
                      {links && (
                        <button
                          type="button"
                          onClick={() => setMobileQuickOpen(isExpanded ? "" : item.name)}
                          aria-label={`Toggle ${item.name} submenu`}
                          aria-expanded={isExpanded}
                        >
                          <ChevronDown size={15} className={isExpanded ? styles.chevronOpen : ""} />
                        </button>
                      )}
                    </div>
                    {isExpanded && links && (
                      <div className={`${styles.mobileSubmenu} ${isDarkMode ? styles.mobileSubmenuDark : ""}`}>
                        {links.map((link) => (
                          <a
                            key={`${link.title}-${link.href}`}
                            href={link.href}
                            onClick={(event) => handleLinkClick(event, link.href)}
                          >
                            {link.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <a
                href="https://esports.iiitiansnetwork.in"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.esportsBanner}
              >
                <img src="/InstaBanner.png" alt="Inter-IIIT Esports Championship" />
                <span>
                  <strong>Play Now</strong>
                  <small>Inter-IIIT Esports Championship</small>
                </span>
              </a>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
