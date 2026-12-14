# Donor — pending ingestion

Contender clones are required before unfinished donors can be ingested. On this machine `donor/contenders/` holds the README placeholder and a local Twenty clone. `.local-references/contenders` is absent. Clones stay gitignored.

## Wait for restore

| Donor | Strategy note | Status in host |
|---|---|---|
| Simulation lab | [Simulation - Donor Scaffold And Integration Plan](Simulation%20-%20Donor%20Scaffold%20And%20Integration%20Plan.md) | Stochastic lab UI exists; full donor scaffold was never integrated from a restored clone |
| Policy module (IPS / review depth) | [Policy Module - Donor Audit And Integration Plan](Policy%20Module%20-%20Donor%20Audit%20And%20Integration%20Plan.md) | Constitution slice and `please fix` live in the Garden; further IPS/review depth waits on the donor tree |
| ERP / calendar | [ERPNext](ERPNext%20-%20Donor%20Intake%20And%20Integration%20Plan.md), [Calendar](Calendar%20-%20Donor%20Intake%20And%20Integration%20Plan.md) | Already adapted into the host; re-homed under **Birdhouse** rather than re-cloned |
| Twenty CRM | [Twenty - Donor Intake And Integration Plan](Twenty%20-%20Donor%20Intake%20And%20Integration%20Plan.md) | Shallow clone is at `donor/contenders/twenty` (`00e21fb`). Frontend inventory started. No host tab and no server runtime yet. |

## When clones return

1. Place them under `donor/contenders/` (gitignored).
2. Follow [Donor - Conversion Playbook](Donor%20-%20Conversion%20Playbook.md): static UI into `apps/portfolio`, canonical tokens, no third app.
3. Extend the existing smoke gate; do not invent upstream commits.

Do not start ingestion against an empty contenders folder.
