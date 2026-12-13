import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CompanyBooksPanel } from "./company-books-panel";
import { goldenBirdManagementBook } from "./three-statement-model";

it("keeps the HUF and the consulting firm as accounting nodes and asks an admin before an API", () => {
  render(<CompanyBooksPanel book={goldenBirdManagementBook()} />);
  expect(screen.getByRole("heading", { name: "Accounting nodes" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Golden Bird HUF" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Golden Bird Solutions" })).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: "Tally website" })).toHaveLength(5);
  expect(screen.getAllByRole("link", { name: "Tally website" }).every(link => link.getAttribute("href") === "https://tallysolutions.com/")).toBe(true);
  expect(screen.queryByRole("link", { name: "Zoho Books website" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "QuickBooks website" })).not.toBeInTheDocument();
  expect(screen.getAllByText(/Within the check/).length).toBeGreaterThanOrEqual(3);
  expect(screen.getByText("Drivers behind this year").closest("details")).not.toHaveAttribute("open");
  fireEvent.click(screen.getAllByRole("radio", { name: "Connect Tally by API" })[0]);
  expect(screen.getByRole("status").textContent).toContain("Ask an admin to configure the API");
});
