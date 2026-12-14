import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@fb/ui";
import { SettingsHeader } from "../settings-header";
export default function AboutSettingsPage() {
  return (
    <div className="space-y-6">
      <SettingsHeader
        heading="About ProjectGoldenBird"
        text="The Counting House — Golden Bird single-family office workspace."
      />
      <Card>
        <CardHeader>
          <CardTitle>Open-source foundations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p>
            Portfolio workflows, constitution as code and financial analysis share one
            single-family office application and one canonical token system under AGPLv3.
          </p>
          <Link to="/open-source" className="underline underline-offset-4">
            Open-source licenses and attribution
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
