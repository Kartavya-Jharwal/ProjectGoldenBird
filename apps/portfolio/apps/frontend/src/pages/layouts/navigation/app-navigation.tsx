import Home from "reicon/icons/Home";
import BookOpen from "reicon/icons/BookOpen";
import ShieldCheck from "reicon/icons/ShieldCheck";
import Users from "reicon/icons/Users";
import Scale from "reicon/icons/Scale";
import Calendar from "reicon/icons/Calendar";
import Target from "reicon/icons/Target";
import Wallet from "reicon/icons/Wallet";
import ChartPie from "reicon/icons/ChartPie";
import Receipt from "reicon/icons/Receipt";
import ChartBar from "reicon/icons/ChartBar";
import FileText from "reicon/icons/FileText";
import ChartLine from "reicon/icons/ChartLine";
import Sparkles from "reicon/icons/Sparkles";
import Shuffle from "reicon/icons/Shuffle";
import Flame from "reicon/icons/Flame";
import Eye from "reicon/icons/Eye";
import Settings from "reicon/icons/Settings";
import InfoCircle from "reicon/icons/InfoCircle";
import User from "reicon/icons/User";
import Database from "reicon/icons/Database";
import Link from "reicon/icons/Link";
import Palette from "reicon/icons/Palette";
import Accessibility from "reicon/icons/Accessibility";
import Briefcase from "reicon/icons/Briefcase";
import { ReiconGlyph } from "@/components/reicon";
import type { IconFunction } from "reicon/createIcon";
import type { ReactNode } from "react";

export interface NavLink {
  children?: NavLink[];
  depth?: number;
  allowedRoles?: OfficeRole[];
  id?: string;
  title: string;
  href: string;
  icon?: ReactNode;
  keywords?: string[];
  label?: string; // Optional descriptive label for launcher/search
}

export interface NavigationProps {
  primary: NavLink[];
  secondary?: NavLink[];
  addons?: NavLink[];
  addonMenuItems?: NavLink[];
  pinnedAddons?: NavLink[];
  setAddonPinned?: (item: NavLink, pinned: boolean) => void;
}

export type OfficeRole = "Associate"|"Managing Director"|"Family Patriarch"|"Family Board"|"Legal Counsel";
export const allRoles:OfficeRole[]=["Associate","Managing Director","Family Patriarch","Family Board","Legal Counsel"];
const leaders:OfficeRole[]=["Managing Director","Family Patriarch"];
/** Roles that open The Garden (knowledge tree, charter, IPS, review). Includes Family Board. */
const gardenLeaders:OfficeRole[]=[...leaders,"Family Board"];
const staff:OfficeRole[]=[...leaders,"Associate"];
const investments:OfficeRole[]=[...staff,"Legal Counsel"];
export function currentRole():OfficeRole { const id=localStorage.getItem("familybizness:selected-demo-profile");return ({"office-role-0":"Family Patriarch","office-role-1":"Family Board","office-role-2":"Managing Director","office-role-3":"Managing Director","office-role-4":"Associate","office-role-5":"Legal Counsel"} as Record<string,OfficeRole>)[id??""]??"Managing Director"; }
const navigationIcons: Record<string, IconFunction> = {
  "Home": Home,
  "Stewardship": ChartPie,
  "The Garden": BookOpen,
  "Charter & adoption": BookOpen,
  "please fix": ShieldCheck,
  "Investment Policy Statement": ShieldCheck,
  "Review & sign-off": Eye,
  "Governance & Succession": Users,
  "Estate Planning": Scale,
  "The Nest": Sparkles,
  "The Counting House": Wallet,
  "Capital and Liquidity": Wallet,
  "Overview": ChartPie,
  "Budget and Expenditure": Receipt,
  "Investment Fees": Receipt,
  "Trading Analytics": ChartBar,
  "Financial Statements": FileText,
  "Portfolio and Scenario": ChartLine,
  "Portfolio": Briefcase,
  "Stochastic Process Lab": Sparkles,
  "Scenario Analysis": Shuffle,
  "Allocations": ChartPie,
  "Family FIRE": Flame,
  "X-ray and Risk": Eye,
  "Birdhouse": Briefcase,
  "Calendar": Calendar,
  "Family Goals": Target,
  "Tasks & ownership": Briefcase,
  "Relationship book": Users,
  "Golden Bird config": Settings,
  "General": User,
  "Appearance": Palette,
  "Data": Database,
  "Integrations": Link,
  "Accessibility": Accessibility,
  "About": InfoCircle,
};
const page = (title: string, href: string, allowedRoles: OfficeRole[] = staff): NavLink => ({
  title, href, allowedRoles, icon: <ReiconGlyph icon={navigationIcons[title] ?? FileText} />,
});
export const settingsNavigation:NavLink[]=[page("General","/settings/general",staff),page("Appearance","/settings/appearance",staff),page("Data","/settings/records",staff),page("Integrations","/settings/connections",staff),page("Accessibility","/settings/accessibility",staff)];
export type OfficePerspective = "garden" | "counting-house" | "birdhouse";
export function readOfficePerspective(): OfficePerspective | null {
  const fromQuery = new URLSearchParams(window.location.search).get("perspective");
  if (fromQuery === "garden" || fromQuery === "counting-house" || fromQuery === "birdhouse") {
    sessionStorage.setItem("goldenbird:perspective", fromQuery);
    return fromQuery;
  }
  const stored = sessionStorage.getItem("goldenbird:perspective");
  return stored === "garden" || stored === "counting-house" || stored === "birdhouse" ? stored : null;
}
export const officeNavigation:NavigationProps={primary:[
 page("Home","/office/home",allRoles),
 {...page("The Garden","/office/garden",gardenLeaders),children:[
  page("Knowledge tree","/office/garden",gardenLeaders),
  page("Family archive","/office/garden/archive",gardenLeaders),
  page("The Family Business Field","/office/garden/volumes",gardenLeaders),
  page("Curriculum","/office/garden/curriculum",gardenLeaders),
  page("Bibliography","/office/garden/bibliography",gardenLeaders),
  page("Charter & adoption","/office/constitution",gardenLeaders),
  page("please fix","/office/constitution?tab=fix",gardenLeaders),
  page("Investment Policy Statement","/office/policy",gardenLeaders),
  page("Review & sign-off","/office/review",gardenLeaders),
  page("Governance & Succession","/office/business",gardenLeaders),
  page("Estate Planning","/office/business?tab=estate",gardenLeaders),
  page("The Nest","/office/nest",staff),
 ]},
 {...page("The Counting House","/office/finance",[...staff,"Family Board"]),children:[
  page("Stewardship","/office/overview"),
  {...page("Capital and Liquidity","/office/finance",[...staff,"Family Board"]),children:[page("Overview","/office/finance",[...staff,"Family Board"]),page("Budget and Expenditure","/spending/budget"),page("Investment Fees","/office/fees"),page("Trading Analytics","/office/trading"),page("Financial Statements","/office/statements")]},
  {...page("Portfolio and Scenario","/office/simulation",investments),children:[page("Portfolio","/office/simulation?tab=portfolio",investments),page("Stochastic Process Lab","/office/stochastic",investments),page("Scenario Analysis","/office/scenarios",investments),page("Allocations","/office/simulation?tab=allocation",investments),page("Family FIRE","/office/simulation?tab=fire",investments),page("X-ray and Risk","/office/simulation?tab=xray",investments)]},
 ]},
 {...page("Birdhouse","/office/relationships",allRoles),children:[
  page("Relationship book","/office/relationships",allRoles),
  page("Family Goals","/goals",gardenLeaders),
  page("Calendar","/office",staff),
  page("Tasks & ownership","/office/tasks",staff),
  page("Capital requests","/office/philanthropy",[...staff,"Family Board"]),
 ]},
],secondary:[{...page("Golden Bird config","/settings/general",staff),children:settingsNavigation},page("About","/about",staff)]};
export function filterNavigation(items:NavLink[],role=currentRole(),depth=0):NavLink[]{return items.flatMap(item=>{const children=item.children?filterNavigation(item.children,role,depth+1):undefined;const allowed=!item.allowedRoles||item.allowedRoles.includes(role);return allowed||children?.length?[{...item,depth,href:allowed?item.href:children![0].href,children}]:[];});}
export function flattenNavigation(items:NavLink[]):NavLink[]{return Array.from(new Map(items.flatMap(item=>[item,...flattenNavigation(item.children??[])]).map(item=>[item.href,item])).values());}
export function catalogNavigation(role = currentRole()): NavigationProps {
  return { primary: filterNavigation(officeNavigation.primary, role), secondary: filterNavigation(officeNavigation.secondary ?? [], role), addons: [], pinnedAddons: [], addonMenuItems: [] };
}
export function officeApps(role = currentRole()): NavLink[] {
  const catalog = catalogNavigation(role);
  return [...catalog.primary.filter(item => item.href !== "/office/home"), ...(catalog.secondary ?? []).filter(item => item.title === "Golden Bird config")];
}
/** Which house a path belongs to — used to soft-land denied deep links inside that house. */
export function houseForPath(path: string): OfficePerspective | null {
  const bare = path.split("?")[0] || "/";
  if (bare === "/" || bare === "/office/home") return null;
  if (bare.startsWith("/settings") || bare === "/about") return null;
  if (
    ["/office/garden", "/office/constitution", "/office/policy", "/office/review", "/office/nest", "/office/sources", "/governance/constitution", "/office/business", "/office/case"].some(
      prefix => bare === prefix || bare.startsWith(`${prefix}/`),
    )
  ) return "garden";
  if (bare === "/office" || bare.startsWith("/office/relationships") || bare === "/office/tasks" || bare === "/office/philanthropy" || bare.startsWith("/goals")) return "birdhouse";
  if (
    bare.startsWith("/office/") ||
    ["/holdings", "/insights", "/activities", "/spending", "/accounts", "/import", "/income", "/net-worth", "/dashboard"].some(
      prefix => bare === prefix || bare.startsWith(`${prefix}/`),
    )
  ) return "counting-house";
  return null;
}
/** First page this role may open in a house (nav remaps parent hrefs when the default door is denied). */
export function houseEntryPath(house: OfficePerspective, role = currentRole()): string {
  const title = house === "garden" ? "The Garden" : house === "counting-house" ? "The Counting House" : "Birdhouse";
  return officeApps(role).find(row => row.title === title)?.href ?? "/office/home";
}
/** Keep an allowed path; otherwise soft-land on the house entry or home. */
export function resolveEntryPath(path: string, role = currentRole()): string {
  const bare = (path.split("?")[0] || "/office/home");
  if (routeAllowed(bare, role)) return path.startsWith("#") ? path.slice(1) || "/office/home" : path || "/office/home";
  const house = houseForPath(bare);
  return house ? houseEntryPath(house, role) : "/office/home";
}
export function routeAllowed(path:string,role=currentRole()){if(path==="/office")return staff.includes(role);if(path==="/"||path==="/office/home")return true;if(path==="/settings")return settingsNavigation.some(item=>item.allowedRoles?.includes(role));if(["/office/governance","/office/estate"].some(x=>path===x||path.startsWith(x+"/")))return gardenLeaders.includes(role);if(["/office/sources","/governance/constitution","/office/case"].some(x=>path===x||path.startsWith(x+"/")))return leaders.includes(role);const matches=flattenNavigation([...officeNavigation.primary,...officeNavigation.secondary??[]]).filter(item=>path===item.href.split("?")[0]||path.startsWith(item.href.split("?")[0]+"/"));if(matches.length){const longest=Math.max(...matches.map(item=>item.href.split("?")[0].length));return matches.some(item=>item.href.split("?")[0].length===longest&&item.allowedRoles?.includes(role));}return role==="Managing Director"||role==="Family Patriarch"||(role==="Associate"&&!path.includes("constitution")&&!path.startsWith("/goals"))||(role==="Legal Counsel"&&["/holdings","/insights","/activities"].some(x=>path.startsWith(x)));}
export function useNavigation():NavigationProps{
  readOfficePerspective();
  return catalogNavigation();
}

export function isPathActive(pathname: string, href: string): boolean {
  if(href.includes("?"))return pathname+window.location.search===href||pathname+window.location.hash.split("?").slice(1).map(x=>"?"+x).join("")===href;
  if (!href) {
    return false;
  }

  const ensureLeadingSlash = href.startsWith("/") ? href : `/${href}`;
  const normalize = (value: string) => {
    if (value.length > 1 && value.endsWith("/")) {
      return value.slice(0, -1);
    }
    return value;
  };

  const normalizedHref = normalize(ensureLeadingSlash);
  const normalizedPath = normalize(pathname);

  if (normalizedHref === "/") {
    return normalizedPath === "/";
  }

  // Preserve legacy deep links while keeping one daily destination per topic.
  if (normalizedHref === "/office") return normalizedPath === "/office";
  if (normalizedHref === "/office/review" && normalizedPath === "/office/review") return true;
  if (normalizedHref === "/office/finance" && normalizedPath === "/office/estate") return true;
  if (normalizedHref === "/office/simulation" && ["/", "/dashboard", "/net-worth", "/holdings", "/activities", "/insights"].some(path => normalizedPath === path || (path !== "/" && normalizedPath.startsWith(path + "/")))) return true;
  if (normalizedHref === "/office/business" && ["/office/governance", "/office/philanthropy"].includes(normalizedPath)) return true;
  if (normalizedHref === "/settings/general" && normalizedPath.startsWith("/settings")) return true;
  if (normalizedHref === "/office/constitution" && ["/office/sources", "/governance/constitution"].includes(normalizedPath)) return true;
  if (normalizedHref === "/office/nest" && normalizedPath === "/office/nest") return true;

  return normalizedPath === normalizedHref || normalizedPath.startsWith(`${normalizedHref}/`);
}
