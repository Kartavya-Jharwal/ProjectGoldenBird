import Users from "reicon/icons/Users";
import { ReiconGlyph } from "@/components/reicon";
import {useFamilyName,familyTitle} from "@/features/family-office/family-name";
import "./profile-shell.css";
import { type ReactNode, useEffect, useState } from "react";
import { DitherButton, DitherGradient } from "@/components/dither-kit";
import { Button, buttonVariants, cardSurfaceClassName } from "@fb/ui";
import { ProfileContext } from "./profile-context";
import { profileCommand, type ProfileState, type ProfileSummary } from "./api";
import { installProfileSession, selectedProfileId } from "./session";
import { isOfficePersona } from "./profile-workspace";
import { ProfileAvatar } from "./profile-avatar";
import { hasSeenOfficeEntry, localRoleProfiles, readLocalProfileState, selectedLocalPersona, sourceExampleProfileId } from "./local-engine";
import { onboardingKey, relationshipKey, relationshipRegions, roleRelationshipBrief, seedRelationshipBook } from "@/features/family-office/relationship-crm-model";
import { currentRole, houseEntryPath, resolveEntryPath, type OfficePerspective } from "@/pages/layouts/navigation/app-navigation";

const selected = selectedLocalPersona();
try { const session = readLocalProfileState().session; if (session) installProfileSession(session); } catch { /* Recovery stays inside profile entry. */ }

function ColdVisit({ profileId, roleName, onDone }: { profileId: string; roleName: string; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const steps = [
    { kicker: "Start from the financial picture", body: roleRelationshipBrief[roleName] ?? "This role enters the same office.", detail: `${familyTitle()} opens on the bird's-eye financial overview. Family capital, the largest exposure, and one spending change sit on that page. The three houses sit under it in the left navigation.` },
    { kicker: "The offices stay on the left", body: "The Garden, the Counting House, and Birdhouse.", detail: "The left navigation keeps each house in its own section with its pages expanded. The Garden holds charter, curriculum and review. The Counting House holds capital and scenarios. Birdhouse holds people, calendar and work. Your role opens only the pages it may use." },
    { kicker: "One review is already open", body: "KYC and the conflict review are waiting for sign-off.", detail: "They lead the relationship book and appear again on Review & sign-off. This visit ends on the financial overview." },
  ];
  const current = steps[step];
  return <main id="main" tabIndex={-1} data-profile={profileId} className="profile-entry profile-visit text-foreground">
    <a className="office-skip-link" href="#main">Skip to content</a>
    <header className="profile-entry-header"><div className="profile-entry-copy"><p>First visit · {roleName} · Step {step + 1} of {steps.length}</p><h1 className="text-3xl font-semibold">{current.kicker}</h1></div></header>
    <div className="profile-visit-progress" role="status" aria-label={`Step ${step + 1} of ${steps.length}`}>{steps.map((_, index) => <span key={index} data-state={index < step ? "done" : index === step ? "current" : "ahead"} aria-hidden="true" />)}</div>
    <div className="profile-visit-stage">
      <section className="profile-visit-board"><h2 className="text-xl font-semibold">{current.body}</h2><p>{current.detail}</p></section>
      {step === 0 && <section className="profile-visit-board" aria-label="Financial overview preview"><p>What the landing shows</p><p><strong>Family capital</strong> across the business and the investments.</p><p><strong>The largest exposure</strong> is the operating business.</p><p><strong>Try a change</strong> before opening the 500-path model.</p></section>}
      {step === 1 && <ul className="profile-visit-rooms" aria-label="Office sections"><li className="profile-visit-room"><strong>The Garden</strong><span>Knowledge tree, curriculum, charter, IPS, review, Nest.</span></li><li className="profile-visit-room"><strong>The Counting House</strong><span>Capital, statements, portfolio and scenarios.</span></li><li className="profile-visit-room"><strong>Birdhouse</strong><span>Relationships, calendar, tasks.</span></li></ul>}
      {step === 2 && <section className="profile-visit-board" aria-label="Open review"><p>Open for sign-off</p><h2 className="text-xl font-semibold">KYC and conflict review</h2><p>Northbridge and Croft & Hale are recorded. The review is open. It is not a completed filing.</p></section>}
    </div>
    <div className="profile-visit-actions">{step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}{step < steps.length - 1 ? <Button onClick={() => setStep(step + 1)}>Continue</Button> : <Button onClick={onDone}>Open the financial overview</Button>}</div>
  </main>;
}

/** Profile entry and management use the host's local command engine. */
function officeEntryPath() {
  const role = currentRole();
  const hash = window.location.hash;
  if (hash.startsWith("#/office/relationships")) return resolveEntryPath("/office/relationships", role);
  if (hash.startsWith("#/office/garden") || hash.startsWith("#/office/constitution")) return resolveEntryPath("/office/garden", role);
  if (hash.startsWith("#/office/finance") || hash.startsWith("#/office/statements")) return resolveEntryPath("/office/finance", role);
  if (hash.startsWith("#/office/simulation")) return resolveEntryPath("/office/simulation", role);
  if (hash.startsWith("#/office/stochastic")) return resolveEntryPath("/office/stochastic", role);
  const perspective = new URLSearchParams(window.location.search).get("perspective")
    ?? (() => { try { return sessionStorage.getItem("goldenbird:perspective"); } catch { return null; } })();
  // House doors respect ACL — Legal Counsel Counting House soft-lands on portfolio; Associate Garden on the Nest.
  if (perspective === "counting-house" || perspective === "garden" || perspective === "birdhouse") {
    return houseEntryPath(perspective as OfficePerspective, role);
  }
  // Hero Account entry and first visits land on the bird's-eye financial overview.
  return "/office/home";
}

export function ProfileShell({ children }: { children: ReactNode }) {
  useFamilyName();
  const [initial] = useState(() => { try { return { state: readLocalProfileState(), error: "" }; } catch (error) { return { state: { profiles: [], session: null, starting: false } as ProfileState, error: String(error) }; } });
  const [profiles, setProfiles] = useState(initial.state.profiles);
  const profile = profiles.find(row => row.id === selected);
  const [choosing, setChoosing] = useState(new URLSearchParams(window.location.search).has("choose-profile") || !profile || !initial.state.session || (!!selected && !isOfficePersona(selected) && !hasSeenOfficeEntry()));
  const [editing, setEditing] = useState<"add" | "edit" | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(initial.error);
  const [ready, setReady] = useState(!selected || (!isOfficePersona(selected) && selected !== sourceExampleProfileId));
  const [openingError, setOpeningError] = useState("");
  useEffect(() => {
    if (!profile || choosing) return;
    let disposed = false;
    const populate = isOfficePersona(profile.id)
      ? import("@/features/family-office/family-office-case").then(({ ensureFamilyOfficeCase }) => ensureFamilyOfficeCase(localStorage))
      : profile.id === sourceExampleProfileId
        ? import("@/features/family-office/golden-bird-case").then(({ ensureGoldenBirdCase }) => ensureGoldenBirdCase(localStorage, profile.id))
        : Promise.resolve();
    populate.then(() => { if (!disposed) setReady(true); }).catch(error => { if (!disposed) setOpeningError(String(error)); });
    return () => { disposed = true; };
  }, [profile?.id, choosing]);

  async function selectProfile(id: string) {
    if (saving) return;
    setSaving(true); setError("");
    try {
      await profileCommand<ProfileState>("unlock_profile", { profileId: id });
      const entryUrl = new URL(window.location.href); entryUrl.searchParams.delete("choose-profile"); window.history.replaceState(null, "", entryUrl);
      if (isOfficePersona(id)) window.location.hash = officeEntryPath();
      window.location.reload();
    } catch (error) { setError(error instanceof Error ? error.message : "Profile could not be opened."); setSaving(false); }
  }
  async function lockProfile() {
    try { await profileCommand<ProfileState>("lock_profile"); window.location.reload(); }
    catch (error) { setError(String(error)); setChoosing(true); }
  }
  const value = { profile, profiles, profileCount: profiles.length,
    addProfile: () => { setChoosing(true); setEditing("add"); setName(""); },
    manageProfile: () => { setChoosing(true); setEditing("edit"); setName(profile?.name ?? ""); },
    lockProfile: () => { void lockProfile(); }, switchProfile: () => setChoosing(true), selectProfile: (id: string) => { void selectProfile(id); } };
  const avatar = (row: ProfileSummary) => row.avatarId === "default" ? localRoleProfiles.find(role => role.id === row.id)?.avatarId ?? row.avatarId : row.avatarId;
  const tile = (row: ProfileSummary) => <article key={row.id} role="listitem" className={`${cardSurfaceClassName} flex flex-col items-center gap-3 p-5 text-center`}>
    <ProfileAvatar id={avatar(row)} className="size-20" animated={false}/>
    <h2 className="text-base font-semibold">{row.name}</h2>
    {roleRelationshipBrief[row.name] && <p className="text-sm">{roleRelationshipBrief[row.name]}</p>}
    <DitherButton aria-label={`Open ${row.name}`} color="green" variant="dotted" bloom="off" className={buttonVariants({ variant: "outline", className: "mt-auto" })} disabled={saving || row.lockEnabled} onClick={() => void selectProfile(row.id)}>Open profile</DitherButton>
    {row.lockEnabled && <p className="text-xs text-muted-foreground">Open this protected profile in its original host.</p>}
  </article>;
  if (choosing) return <main id="main" tabIndex={-1} className="profile-entry relative isolate text-foreground">
    <a className="office-skip-link" href="#main">Skip to content</a>
    <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 overflow-hidden" aria-hidden="true"><DitherGradient from="green" direction="down" opacity={0.1} className="size-full" /></div>
    <header className="profile-entry-header"><div className="profile-entry-mark"><ReiconGlyph icon={Users} className="profile-entry-glyph"/></div><div className="profile-entry-copy"><p className="text-sm text-muted-foreground">{familyTitle()}</p><h1 className="text-3xl font-semibold">Account</h1><p className="text-sm text-muted-foreground">Enter as a role. The Garden, the Counting House and Birdhouse share one record set — pick a standing, then open a house door.</p></div></header>
    {error && <p role="alert" className="rounded-md border p-3 text-sm text-destructive">{error}</p>}
    <div className="profile-role-carousel" role="list" aria-label="Office roles">{profiles.filter(row => isOfficePersona(row.id)).map(tile)}</div>
    <details className="rounded-lg border p-4" open={editing !== null || undefined}>
      <summary className="cursor-pointer text-sm font-medium">Profile setup and recovery</summary>
      <div className="mt-4 space-y-4">
        <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={value.addProfile}>Add profile</Button>{profile && <Button variant="outline" onClick={value.manageProfile}>Edit profile</Button>}<Button variant="outline" onClick={async () => { try { const state = await profileCommand<ProfileState>("get_profile_state"); setProfiles(state.profiles); setError(""); } catch (error) { setError(String(error)); } }}>Reload saved profiles</Button></div>
        {editing && <form className="space-y-3 rounded-md border bg-card p-4" onSubmit={async event => {
          event.preventDefault(); if (!name.trim() || saving) return; setSaving(true);
          try { const state = await profileCommand<ProfileState>(editing === "edit" ? "update_profile" : "create_profile", { name, ...(editing === "edit" && profile ? { profileId: profile.id } : {}) }); setProfiles(state.profiles); setEditing(null); setError(""); }
          catch (error) { setError(error instanceof Error ? error.message : "Profile could not be saved."); } finally { setSaving(false); }
        }}><label className="block text-sm">Profile name<input maxLength={60} required className="mt-1 block w-full rounded-md border bg-background p-2" value={name} onChange={event => setName(event.target.value)}/></label><div className="flex gap-3"><Button disabled={saving} type="submit">{saving ? "Saving profile..." : "Save profile"}</Button><Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button></div></form>}
        <details><summary className="cursor-pointer text-sm">Earlier saved workspaces</summary><div className="profile-role-carousel mt-4" role="list" aria-label="Earlier saved workspaces">{profiles.filter(row => !isOfficePersona(row.id)).map(tile)}</div></details>
      </div>
    </details>
  </main>;
  if (!ready) return <main className="mx-auto max-w-3xl space-y-4 p-6 text-foreground"><h1 className="text-2xl font-semibold">Opening the family office</h1>{openingError ? <><p role="alert">{openingError}</p><Button variant="outline" onClick={() => setChoosing(true)}>Choose another profile</Button></> : <p role="status">Preparing your workspace...</p>}</main>;
  if (profile && localStorage.getItem(onboardingKey(profile.id)) !== "done") return <ColdVisit profileId={profile.id} roleName={profile.name} onDone={() => { localStorage.setItem(onboardingKey(profile.id), "done"); const bookKey = relationshipKey(selectedProfileId() ?? profile.id); if (!localStorage.getItem(bookKey)) localStorage.setItem(bookKey, JSON.stringify(seedRelationshipBook())); window.location.hash = officeEntryPath(); window.location.reload(); }} />;
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
