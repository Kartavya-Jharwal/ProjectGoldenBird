import { Card, CardContent, CardHeader, CardTitle } from "@fb/ui";
import { FamilyOfficeShell } from "./family-office-shell";

const agents = [
  {
    name: "The golden bird agent",
    role: "Context-aware assistant for the family's constitution, policies and recent decisions.",
  },
  {
    name: "The modelling agent",
    role: "Runs and explains financial analysis for human review.",
  },
  {
    name: "The jurisprudence agent",
    role: "Keeps legal context current across rule packs, always flagged for specialist review.",
  },
  {
    name: "The gardener",
    role: "Shapes the knowledge tree, grafts branches and proposes archives.",
  },
] as const;

/**
 * Wizard-of-Oz Nest facade. Custom elements only — no model calls, no tools, no live agents.
 */
export function NestWorkspace() {
  return (
    <FamilyOfficeShell title="The Nest">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Agents propose, humans ratify</CardTitle>
            <p className="text-sm text-muted-foreground">
              The Nest is a multi-agent surface shown as a working method. Each agent below is a custom element for review and ceremony. Nothing here calls a model, moves capital or amends a charter.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {agents.map((agent) => (
              <article key={agent.name} className="rounded-(--card-radius) border p-4">
                <h3 className="font-medium">{agent.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{agent.role}</p>
                <p className="mt-3 text-xs text-muted-foreground">Status: ready for human ratification · no autonomous action</p>
              </article>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bird&apos;s-eye nudge</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>Where the whole picture stands, the one risk that matters most, and the one change that would help — prepared here for a person with standing to decide.</p>
            <p>A little birdie told us: attributed diligence peeks stay beside the passages they cite. They are evidence offered to authority, not authority itself.</p>
          </CardContent>
        </Card>
      </div>
    </FamilyOfficeShell>
  );
}

export default NestWorkspace;
