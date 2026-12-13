import { NavTip } from "./nav-tip";
import Search3 from "reicon/icons/Search3";
import ChevronLeft from "reicon/icons/ChevronLeft";
import ChevronRight from "reicon/icons/ChevronRight";
import ChevronDown from "reicon/icons/ChevronDown";
import { ReiconGlyph } from "@/components/reicon";
import { useEffect, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { ProfileMenu } from "@/features/profiles/profile-menu";
import { useFamilyName, familyTitle } from "@/features/family-office/family-name";
import { useOfficeShell } from "@/features/family-office/office-shell-store";
import { railNavigation, siloForPath, siloLabel, type NavLink, type NavigationProps } from "./app-navigation";
import "@/features/family-office/navigation-settings.css";

function covers(item: NavLink, here: string): boolean {
  return item.href === here || (item.children?.some(child => covers(child, here)) ?? false);
}

export function AppSidebar({ navigation }: { navigation: NavigationProps }) {
  const location = useLocation();
  useFamilyName();
  const collapsed = useOfficeShell(state => state.collapsed);
  const toggleCollapsed = useOfficeShell(state => state.toggleCollapsed);
  const openGroup = useOfficeShell(state => state.openGroup);
  const setOpenGroup = useOfficeShell(state => state.setOpenGroup);
  const here = location.pathname + location.search;
  const silo = siloForPath(location.pathname, location.search);
  const rail = railNavigation(location.pathname, location.search);
  const rows = [...rail.primary, ...(navigation.pinnedAddons ?? [])];
  const home = rows.find(item => item.href === "/office/home");
  const pages = rows.filter(item => item.href !== "/office/home");

  const pageKey = pages.map(item => item.title).join("|");
  useEffect(() => {
    const group = pages.find(item => item.children?.some(child => covers(child, here)));
    if (group) setOpenGroup(group.title);
  }, [here, pageKey]);

  function link(item: NavLink, active: boolean, ancestor: boolean) {
    return (
      <NavTip label={item.title} rail>
        <Link
          to={item.href}
          className={ancestor ? "nav-ancestor" : undefined}
          style={{ "--nav-depth": item.depth ?? 0 } as CSSProperties}
          aria-label={item.title}
          aria-current={active ? "page" : undefined}
        >
          <span className="nav-icon" aria-hidden="true">{item.icon}</span>
          {!collapsed && <span className="nav-label">{item.title}</span>}
        </Link>
      </NavTip>
    );
  }

  function row(item: NavLink) {
    const childMatches = item.children?.some(child => covers(child, here)) ?? false;
    const active = item.href === here && !item.children?.some(child => child.href === here);
    const ancestor = childMatches && !active;
    const open = !collapsed && !!item.children?.length && openGroup === item.title;
    return (
      <li key={`${item.title}:${item.href}`}>
        <div className="nav-group-row">
          <div className="nav-group-link">{link(item, active, ancestor)}</div>
          {!collapsed && !!item.children?.length && (
            <button
              type="button"
              className="nav-disclose"
              aria-expanded={open}
              aria-label={`${open ? "Hide" : "Show"} ${item.title} pages`}
              onClick={() => setOpenGroup(open ? null : item.title)}
            >
              <ReiconGlyph icon={ChevronDown} />
            </button>
          )}
        </div>
        {open && <ul>{item.children!.map(child => row(child))}</ul>}
      </li>
    );
  }

  return (
    <aside className={"hidden h-full shrink-0 md:block " + (collapsed ? "w-20" : "w-sidebar")}>
      <nav className="office-nav" aria-label="Main navigation">
        <header>
          <img src={`${import.meta.env.BASE_URL}brand-mark.svg`} width="32" height="32" alt="" />
          {!collapsed && (
            <div>
              <strong>{familyTitle()}</strong>
              <span className="nav-silo">{siloLabel(silo)}</span>
            </div>
          )}
        </header>
        <NavTip rail label="Search pages (Ctrl+K)">
          <button className="nav-control" aria-label="Search pages" onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, metaKey: true, bubbles: true }))}>
            <ReiconGlyph icon={Search3} />
            {!collapsed && <span>Ctrl K</span>}
          </button>
        </NavTip>
        {home && (
          <>
            {!collapsed && <p className="nav-section">Office</p>}
            <ul>{row(home)}</ul>
          </>
        )}
        {!!pages.length && (
          <>
            {!collapsed && <p className="nav-section">{silo === "home" ? "Choose" : "Pages"}</p>}
            <ul>{pages.map(item => row(item))}</ul>
          </>
        )}
        <NavTip rail label={collapsed ? "Open menu" : "Close menu"}>
          <button className="nav-control" aria-label={collapsed ? "Open menu" : "Close menu"} aria-expanded={!collapsed} onClick={toggleCollapsed}>
            <ReiconGlyph icon={collapsed ? ChevronRight : ChevronLeft} />
            {!collapsed && <span>{collapsed ? "Open menu" : "Close menu"}</span>}
          </button>
        </NavTip>
        <ProfileMenu collapsed={collapsed} />
      </nav>
    </aside>
  );
}
