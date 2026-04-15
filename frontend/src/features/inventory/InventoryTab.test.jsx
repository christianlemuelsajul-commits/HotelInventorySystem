import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { InventoryTab } from "./InventoryTab";

function renderInventory(overrides = {}) {
  const props = {
    itemForm: { sku: "", name: "", imageUrl: "", category: "", department: "HOUSEKEEPING", unit: "", quantityOnHand: 0, reorderLevel: 0, unitPrice: 0 },
    setItemForm: vi.fn(),
    items: [
      {
        id: 1,
        sku: "SKU-001",
        name: "Bath Towel",
        category: "Linen",
        department: "HOUSEKEEPING",
        supplier: "Acme Supply",
        unit: "each",
        quantityOnHand: 3,
        reorderLevel: 5,
        unitPrice: 12.5,
        imageUrl: "https://example.com/item.png"
      }
    ],
    locations: [{ id: 1, name: "Main Store", active: true }],
    onCreateItem: vi.fn((e) => e.preventDefault()),
    onUpdateItem: vi.fn(),
    onUploadImage: vi.fn(),
    onDeleteItem: vi.fn(),
    setSelectedItemId: vi.fn(),
    txForm: { itemId: "", type: "IN", quantity: 1, note: "", reference: "" },
    setTxForm: vi.fn(),
    onCreateTransaction: vi.fn((e) => e.preventDefault()),
    onMergeCategory: vi.fn(),
    selectedItem: { id: 1, sku: "SKU-001" },
    transactions: [{ id: 10, type: "IN", quantity: 2, note: "Received shipment" }],
    canManage: true,
    ...overrides
  };
  return render(<InventoryTab {...props} />);
}

describe("InventoryTab", () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("toggles a column visibility", async () => {
    const user = userEvent.setup();
    renderInventory();
    const table = screen.getAllByRole("table")[0];

    expect(within(table).queryByRole("columnheader", { name: "Supplier" })).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Supplier"));
    expect(within(table).getByRole("columnheader", { name: "Supplier" })).toBeInTheDocument();
  });

  it("opens and closes item modal", async () => {
    const user = userEvent.setup();
    renderInventory();

    await user.click(screen.getAllByRole("button", { name: "Bath Towel" })[0]);
    expect(screen.getByRole("dialog", { name: "Item inventory details" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Item inventory details" })).not.toBeInTheDocument();
    });
  });

  it("restores column preferences from localStorage", async () => {
    const user = userEvent.setup();
    const firstRender = renderInventory();
    await user.click(screen.getAllByLabelText("SKU")[0]);
    firstRender.unmount();

    renderInventory();
    const table = screen.getAllByRole("table")[0];
    expect(within(table).queryByRole("columnheader", { name: "SKU" })).not.toBeInTheDocument();
  });

  it("opens catalog management as a modal", async () => {
    const user = userEvent.setup();
    renderInventory();

    await user.click(screen.getAllByRole("button", { name: "Open Catalog Manager" })[0]);
    expect(screen.getByRole("dialog", { name: "Catalog management" })).toBeInTheDocument();
  });

  it("closes catalog modal after successful add item submit", async () => {
    const user = userEvent.setup();
    const onCreateItem = vi.fn(async (e) => {
      e.preventDefault();
      return true;
    });
    renderInventory({
      onCreateItem,
      itemForm: {
        sku: "SKU-NEW",
        name: "New Item",
        imageUrl: "",
        category: "",
        department: "HOUSEKEEPING",
        unit: "",
        quantityOnHand: 1,
        reorderLevel: 1,
        unitPrice: 1
      }
    });

    await user.click(screen.getAllByRole("button", { name: "Open Catalog Manager" })[0]);
    const modal = screen.getByRole("dialog", { name: "Catalog management" });
    const addButton = within(modal).getByRole("button", { name: "Add Item" });
    await user.click(addButton);

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Catalog management" })).not.toBeInTheDocument();
    });
  });

  it("adds a category preset from category manager", async () => {
    const user = userEvent.setup();
    renderInventory();

    await user.click(screen.getAllByRole("button", { name: "Open Catalog Manager" })[0]);
    const modal = screen.getByRole("dialog", { name: "Catalog management" });

    await user.type(within(modal).getByPlaceholderText("New category name"), "Beverages");
    await user.click(within(modal).getByRole("button", { name: "Add Category" }));

    expect(within(modal).getByRole("button", { name: "Beverages (0)" })).toBeInTheDocument();
  });
});
