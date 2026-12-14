import Search3 from "reicon/icons/Search3";
import ChevronLeft from "reicon/icons/ChevronLeft";
import ChevronRight from "reicon/icons/ChevronRight";
import { ReiconGlyph } from "@/components/reicon";
import { useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { ProfileMenu } from "@/features/profiles/profile-menu";
import { useFamilyName, familyTitle } from "@/features/family-office/family-name";
import { type NavigationProps, type NavLink } from "./app-navigation";
import "@/features/family-office/navigation-settings.css";

export function AppSidebar({ navigation }: { navigation: NavigationProps }) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  useFamilyName();
  const here = location.pathname + location.search;

  function covers(item: NavLink): boolean {
    return item.href === here || (item.children?.some(covers) ?? false);
  }

  function row(item: NavLink) {
    const childMatches = item.children?.some(covers) ?? false;
    const active = item.href === here && !item.children?.some(child => child.href === here);
    const ancestor = childMatches && !active;
    return (
      <li key={`${item.title}:${item.href}`}>
        <Link
          to={item.href}
          className={ancestor ? "nav-ancestor" : undefined}
          style={{ "--nav-depth": item.depth ?? 0 } as CSSProperties}
          title={item.title}
          aria-label={item.title}
          aria-current={active ? "page" : undefined}
        >
          <span className="nav-icon" aria-hidden="true">{item.icon}</span>
          {!collapsed && item.title}
        </Link>
        {item.children && <ul>{item.children.map(child => row(child))}</ul>}
      </li>
    );
  }

  return (
    <aside className={"hidden h-full shrink-0 md:block " + (collapsed ? "w-20" : "w-sidebar")}>
      <nav className="office-nav" aria-label="Main navigation">
        <header>
          <img src={`${import.meta.env.BASE_URL}brand-mark.svg`} width="32" height="32" alt="" />
          {!collapsed && <strong>{familyTitle()}</strong>}
        </header>
        <button
          className="nav-control"
          title="Search pages (Ctrl+K)"
          aria-label="Search pages"
          onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, metaKey: true, bubbles: true }))}
        >
          <ReiconGlyph icon={Search3} />
          {!collapsed && <span>Ctrl K</span>}
        </button>
        <ul>{[...navigation.primary, ...(navigation.secondary ?? []), ...(navigation.pinnedAddons ?? [])].map(item => row(item))}</ul>
        <button
          className="nav-control"
          title={collapsed ? "Open menu" : "Close menu"}
          aria-label={collapsed ? "Open menu" : "Close menu"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <ReiconGlyph icon={collapsed ? ChevronRight : ChevronLeft} />
          {!collapsed && <span>Close menu</span>}
        </button>
        <ProfileMenu collapsed={collapsed} />
      </nav>
    </aside>
  );
}
