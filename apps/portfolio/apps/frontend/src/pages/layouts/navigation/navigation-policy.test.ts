import {describe,it,expect} from "vitest";
import {routeAllowed,filterNavigation,officeNavigation,flattenNavigation,officeApps,houseEntryPath,resolveEntryPath,houseForPath} from "./app-navigation";
describe("Office role navigation",()=>{
 it("soft-lands house doors for roles that cannot open the default page",()=>{
   expect(houseEntryPath("counting-house","Legal Counsel")).toBe("/office/simulation");
   expect(resolveEntryPath("/office/finance","Legal Counsel")).toBe("/office/simulation");
   expect(houseEntryPath("garden","Associate")).toBe("/office/nest");
   expect(resolveEntryPath("/office/garden","Associate")).toBe("/office/nest");
   expect(houseEntryPath("counting-house","Family Board")).toBe("/office/finance");
   expect(houseEntryPath("birdhouse","Legal Counsel")).toBe("/office/relationships");
   expect(houseForPath("/office/finance")).toBe("counting-house");
   expect(houseForPath("/office/nest")).toBe("garden");
   expect(resolveEntryPath("/settings/general","Legal Counsel")).toBe("/office/home");
 });

 it("opens the relationship book and gives associates a dedicated task route",()=>{
   expect(officeNavigation.primary.find(r=>r.title==="Birdhouse")?.href).toBe("/office/relationships");
   expect(routeAllowed("/office/tasks","Associate")).toBe(true);
   expect(routeAllowed("/office/business","Associate")).toBe(false);
   expect(routeAllowed("/office/philanthropy","Family Board")).toBe(true);
   expect(routeAllowed("/office/philanthropy","Legal Counsel")).toBe(false);
   expect(routeAllowed("/office","Family Board")).toBe(false);
   expect(routeAllowed("/office/relationships","Legal Counsel")).toBe(true);
 });
 it("assigns depth consistently from tree data",()=>{const rows=filterNavigation(officeNavigation.primary,"Managing Director");expect(rows[1].title).toBe("The Garden");expect(rows[1].depth).toBe(0);expect(rows[1].children?.every(row=>row.depth===1)).toBe(true);expect(rows.some(row=>row.title==="Birdhouse")).toBe(true);expect(rows.some(row=>row.title==="The Counting House")).toBe(true);});
 it("guards legacy case and source routes",()=>{for(const role of ["Associate","Family Board","Legal Counsel"] as const)for(const path of ["/office/sources","/governance/constitution","/office/case"])expect(routeAllowed(path,role)).toBe(false);for(const role of ["Associate","Legal Counsel"] as const)for(const path of ["/office/governance","/office/estate"])expect(routeAllowed(path,role)).toBe(false);});
 it("lets the board follow legacy governance redirects into the business workspace",()=>{expect(routeAllowed("/office/governance","Family Board")).toBe(true);expect(routeAllowed("/office/estate","Family Board")).toBe(true);expect(routeAllowed("/office/business","Family Board")).toBe(true);expect(routeAllowed("/office/garden","Family Board")).toBe(true);});
 it("keeps stewardship studio on the counting-house rail",()=>{expect(flattenNavigation(officeNavigation.primary).some(p=>p.title==="Stewardship"&&p.href==="/office/overview")).toBe(true);expect(routeAllowed("/office/overview","Associate")).toBe(true);expect(routeAllowed("/office/home","Legal Counsel")).toBe(true);});
 it("keeps board goals accessible while hiding finance details",()=>{expect(routeAllowed("/goals","Family Board")).toBe(true);expect(routeAllowed("/office/finance","Family Board")).toBe(true);expect(routeAllowed("/office/statements","Family Board")).toBe(false);expect(flattenNavigation(filterNavigation(officeNavigation.primary,"Family Board")).some(p=>p.href==="/goals")).toBe(true);});
 it("opens the Garden for Family Board while keeping Nest for staff",()=>{
   for (const path of ["/office/garden","/office/garden/curriculum","/office/constitution","/office/policy","/office/review","/office/business"]) expect(routeAllowed(path,"Family Board")).toBe(true);
   expect(routeAllowed("/office/nest","Family Board")).toBe(false);
   const garden=filterNavigation(officeNavigation.primary,"Family Board").find(row=>row.title==="The Garden");
   expect(garden?.children?.some(row=>row.href==="/office/garden")).toBe(true);
   expect(garden?.children?.some(row=>row.href==="/office/nest")).toBe(false);
 });
 it("keeps board and counsel within their specified page sets",()=>{for(const role of ["Family Board","Legal Counsel"] as const){expect(filterNavigation(officeNavigation.secondary??[],role)).toHaveLength(0);for(const path of ["/settings","/settings/general","/settings/records","/about"])expect(routeAllowed(path,role)).toBe(false);}});
 it("guards direct access for associate and counsel",()=>{expect(routeAllowed("/goals/new","Associate")).toBe(false);expect(routeAllowed("/office/constitution","Associate")).toBe(false);expect(routeAllowed("/office/garden","Associate")).toBe(false);expect(routeAllowed("/office/finance","Legal Counsel")).toBe(false);expect(routeAllowed("/office/stochastic","Legal Counsel")).toBe(true);});
 it("places please fix and the Nest under the Garden",()=>{const garden=filterNavigation(officeNavigation.primary,"Managing Director").find(row=>row.title==="The Garden");expect(garden?.children?.some(row=>row.href==="/office/constitution?tab=fix")).toBe(true);expect(garden?.children?.some(row=>row.href==="/office/nest")).toBe(true);expect(garden?.children?.some(row=>row.href==="/office/review")).toBe(true);expect(garden?.children?.some(row=>row.href==="/office/garden/curriculum")).toBe(true);expect(garden?.children?.some(row=>row.href==="/office/policy")).toBe(true);expect(garden?.children?.some(row=>row.href==="/office/business?tab=estate")).toBe(true);expect(garden?.children?.some(row=>row.href==="/goals")).toBe(false);});
 it("places Family Goals under Birdhouse",()=>{const birdhouse=filterNavigation(officeNavigation.primary,"Managing Director").find(row=>row.title==="Birdhouse");expect(birdhouse?.children?.some(row=>row.href==="/goals")).toBe(true);expect(houseForPath("/goals")).toBe("birdhouse");expect(houseForPath("/goals/new")).toBe("birdhouse");});
 it("offers each office from home without siloing the rail",()=>{const apps=officeApps("Managing Director").map(row=>row.title);expect(apps).toEqual(["The Garden","The Counting House","Birdhouse","Golden Bird config"]);const rows=filterNavigation(officeNavigation.primary,"Managing Director");expect(rows.some(row=>row.title==="The Garden"&&!!row.children?.length)).toBe(true);expect(rows.some(row=>row.title==="The Counting House"&&!!row.children?.length)).toBe(true);});
});
