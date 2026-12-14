import { render, screen, fireEvent, within, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { financeBookDefaults } from "./finance-book-model";
import { RelationshipWorkspace } from "./relationship-crm-page";

afterEach(() => {
  cleanup();
  localStorage.clear();
});
it("creates and edits a person, records an interaction and finds them again", () => {
  const open = () =>
    render(
      <MemoryRouter>
        <RelationshipWorkspace />
      </MemoryRouter>,
    );
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const fill = (name: string, value: string) =>
    fireEvent.change(
      (name === "Search records" ? screen : within(screen.getByRole("dialog"))).getByLabelText(name),
      { target: { value } },
    );
  open();
  click("New person");
  fill("Name", "Ada River");
  fill("Email", "ada@example.org");
  click("Save person");
  click("Edit record");
  fill("Name", "Ada Rivers");
  click("Save person");
  click("Add note");
  fill("Note", "Discuss mandate at the next board meeting");
  click("Save note");
  cleanup();
  open();
  fill("Search records", "ada@");
  click("Ada Rivers");
  expect(within(screen.getByRole("dialog")).getByText("Discuss mandate at the next board meeting")).toBeTruthy();
}, 30000);

it("shows Files, Members and Budget on the existing office records", () => {
  localStorage.setItem("profile:static-demo:family-office:book:1", JSON.stringify(financeBookDefaults));
  render(
    <MemoryRouter>
      <RelationshipWorkspace />
    </MemoryRouter>,
  );
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  expect(screen.getAllByText(/Helena Croft|James Adeyemi|Northbridge/i).length).toBeGreaterThan(0);

  click("Map");
  expect(screen.getByText(/One relationship book for the office/i)).toBeTruthy();
  expect(screen.getAllByRole("button", { name: /Helena Croft/i }).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/parent of|partner at|counsel/i).length).toBeGreaterThan(0);

  click("Files");
  fireEvent.change(screen.getByLabelText("Evidence title"), { target: { value: "Board pack note" } });
  fireEvent.change(screen.getByLabelText("Evidence target type"), { target: { value: "person" } });
  fireEvent.change(screen.getByLabelText("Evidence target"), { target: { value: "founder" } });
  fireEvent.change(screen.getByLabelText("Evidence note"), {
    target: { value: "Signed attendance sheet for the Q4 council." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save evidence note" }));
  expect(screen.getByText("Board pack note")).toBeTruthy();
  expect(screen.getByText("Signed attendance sheet for the Q4 council.")).toBeTruthy();

  click("Members");
  expect(screen.getByText("Family register")).toBeTruthy();
  expect(screen.getByText("Founder")).toBeTruthy();
  expect(screen.getByText("Operating-company staff")).toBeTruthy();
  expect(screen.getByText("Hospitality floor lead")).toBeTruthy();
  expect(screen.getByText(/Open tabs:/i)).toBeTruthy();

  click("Budget");
  expect(screen.getByText(/Operating forecast from the saved finance book/)).toBeTruthy();
  expect(screen.getAllByText(/holding|business|Hospitality|operating/i).length).toBeGreaterThan(0);
}, 30000);

it("surfaces seeded contracts and open reviews in Inbox", () => {
  render(
    <MemoryRouter initialEntries={["/office/relationships?view=Inbox"]}>
      <RelationshipWorkspace />
    </MemoryRouter>,
  );
  expect(
    screen.getAllByText(/KYC and conflict review|Counsel conflict check|Manager onboarding KYC/i).length,
  ).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Contracts" }));
  expect(screen.getAllByText(/Family counsel engagement|Private banking mandate/i).length).toBeGreaterThan(0);
}, 30000);
