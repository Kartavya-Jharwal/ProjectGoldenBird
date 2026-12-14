import { SimulationDonorLab } from "./simulation-lab-workspace";
import { FamilyOfficeShell } from "./family-office-shell";
import InvestmentWorkspace from "./investment-workspace";
export default function SimulationPage(){return <FamilyOfficeShell title="Portfolio & multi-generation scenarios"><p className="text-sm text-muted-foreground">Constrained allocation, Monte Carlo spending paths and the stochastic process lab — run from the same seeded mandate the Counting House uses for capital.</p><InvestmentWorkspace/><SimulationDonorLab/></FamilyOfficeShell>;}
