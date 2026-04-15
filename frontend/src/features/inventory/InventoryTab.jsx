import { useEffect, useMemo, useState } from "react";

const DEFAULT_VISIBLE_COLUMNS = {
  sku: true,
  name: true,
  department: true,
  category: true,
  supplier: false,
  quantityOnHand: true,
  reorderLevel: false,
  unit: false,
  unitPrice: true
};

export function InventoryTab({
  itemForm,
  setItemForm,
  items,
  onCreateItem,
  onUpdateItem,
  onUploadImage,
  onDeleteItem,
  setSelectedItemId,
  txForm,
  setTxForm,
  onCreateTransaction,
  onMergeCategory,
  selectedItem,
  transactions,
  canManage
}) {
  const COLUMN_PREFS_KEY = "inventory_visible_columns";
  const DENSITY_PREFS_KEY = "inventory_compact_density";
  const CATEGORY_PRESETS_KEY = "inventory_category_presets";
  const UNCATEGORIZED_LABEL = "Uncategorized";
  const [sortBy, setSortBy] = useState("sku");
  const [direction, setDirection] = useState("asc");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [mergeFromCategory, setMergeFromCategory] = useState("");
  const [mergeToCategory, setMergeToCategory] = useState("");
  const [clearCategoryName, setClearCategoryName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [page, setPage] = useState(1);
  const [modalItem, setModalItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [addImagePreviewBroken, setAddImagePreviewBroken] = useState(false);
  const [editImagePreviewBroken, setEditImagePreviewBroken] = useState(false);
  const [addImageError, setAddImageError] = useState("");
  const [editImageError, setEditImageError] = useState("");
  const [addImagePreviewUrl, setAddImagePreviewUrl] = useState("");
  const [editImagePreviewUrl, setEditImagePreviewUrl] = useState("");
  const [addImageUploading, setAddImageUploading] = useState(false);
  const [editImageUploading, setEditImageUploading] = useState(false);
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const raw = window.localStorage.getItem(COLUMN_PREFS_KEY);
      if (!raw) {
        return DEFAULT_VISIBLE_COLUMNS;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return DEFAULT_VISIBLE_COLUMNS;
      }
      return Object.fromEntries(
        Object.keys(DEFAULT_VISIBLE_COLUMNS).map((key) => [
          key,
          parsed[key] === undefined ? DEFAULT_VISIBLE_COLUMNS[key] : Boolean(parsed[key])
        ])
      );
    } catch {
      return DEFAULT_VISIBLE_COLUMNS;
    }
  });
  const [compactRows, setCompactRows] = useState(() => {
    const stored = window.localStorage.getItem(DENSITY_PREFS_KEY);
    return stored === "compact";
  });
  const [categoryPresets, setCategoryPresets] = useState(() => {
    try {
      const raw = window.localStorage.getItem(CATEGORY_PRESETS_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
        .filter(Boolean);
    } catch {
      return [];
    }
  });
  const pageSize = 6;
  const departmentOptions = useMemo(
    () => ["HOUSEKEEPING", "MINIBAR", "KITCHEN_BAR", "MAINTENANCE", "FRONT_DESK"],
    []
  );
  function toDepartmentLabel(value) {
    if (!value) return "Unassigned";
    if (value === "HOUSEKEEPING") return "Housekeeping";
    if (value === "MINIBAR") return "Minibar";
    if (value === "KITCHEN_BAR") return "Kitchen/Bar";
    if (value === "MAINTENANCE") return "Maintenance";
    if (value === "FRONT_DESK") return "Front Desk";
    return value;
  }

  function toMovementLabel(type) {
    if (type === "IN") return "Receive";
    if (type === "OUT") return "Issue";
    if (type === "ADJUSTMENT") return "Adjustment";
    return type || "-";
  }

  function normalizeCategoryValue(value) {
    const normalized = (value || "").trim();
    return normalized || UNCATEGORIZED_LABEL;
  }

  const itemCategories = useMemo(
    () => [...new Set(items.map((item) => normalizeCategoryValue(item.category)))].sort((a, b) => a.localeCompare(b)),
    [items]
  );
  const categories = useMemo(
    () => [...new Set([...itemCategories, ...categoryPresets])].sort((a, b) => a.localeCompare(b)),
    [itemCategories, categoryPresets]
  );
  const categoryStats = useMemo(
    () => categories.map((category) => ({
      name: category,
      count: items.filter((item) => normalizeCategoryValue(item.category) === category).length
    })),
    [categories, items]
  );

  const visibleItems = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    const filtered = items.filter((item) => {
      const matchesQuery = `${item.sku} ${item.name}`.toLowerCase().includes(normalizedQuery);
      const matchesCategory = categoryFilter === "ALL" || normalizeCategoryValue(item.category) === categoryFilter;
      const matchesDepartment = departmentFilter === "ALL" || String(item.department || "") === departmentFilter;
      return matchesQuery && matchesCategory && matchesDepartment;
    });
    const next = [...filtered];
    next.sort((a, b) => {
      const left = sortBy === "quantityOnHand" ? Number(a.quantityOnHand) : (a[sortBy] || "").toString().toLowerCase();
      const right = sortBy === "quantityOnHand" ? Number(b.quantityOnHand) : (b[sortBy] || "").toString().toLowerCase();
      if (left < right) return direction === "asc" ? -1 : 1;
      if (left > right) return direction === "asc" ? 1 : -1;
      return 0;
    });
    const start = (page - 1) * pageSize;
    return next.slice(start, start + pageSize);
  }, [items, sortBy, direction, query, categoryFilter, departmentFilter, page]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      items.filter((item) => {
        const matchesQuery = `${item.sku} ${item.name}`.toLowerCase().includes(query.toLowerCase().trim());
        const matchesCategory = categoryFilter === "ALL" || normalizeCategoryValue(item.category) === categoryFilter;
        const matchesDepartment = departmentFilter === "ALL" || String(item.department || "") === departmentFilter;
        return matchesQuery && matchesCategory && matchesDepartment;
      }).length / pageSize
    )
  );

  useEffect(() => {
    setPage((prev) => Math.min(Math.max(1, prev), totalPages));
  }, [totalPages]);

  function onSort(column) {
    if (sortBy === column) {
      setDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(column);
    setDirection("asc");
    setPage(1);
  }

  function handleDeleteItem(id) {
    if (!canManage) {
      return;
    }
    const confirmed = window.confirm("Delete this item and all related transactions?");
    if (!confirmed) {
      return;
    }
    onDeleteItem(id);
  }

  function closeModal() {
    setModalItem(null);
  }

  function openItemModal(item) {
    setModalItem(item);
    setSelectedItemId(item.id);
  }

  function startEditItem(item) {
    setEditItem({
      id: item.id,
      sku: item.sku || "",
      name: item.name || "",
      category: item.category || "",
      department: item.department || "HOUSEKEEPING",
      supplier: item.supplier || "",
      unit: item.unit || "",
      imageUrl: item.imageUrl || "",
      quantityOnHand: item.quantityOnHand ?? 0,
      reorderLevel: item.reorderLevel ?? 0,
      unitPrice: item.unitPrice ?? 0
    });
    setEditImagePreviewBroken(false);
    setEditImageError("");
    setEditImagePreviewUrl("");
  }

  function closeEditModal() {
    setEditItem(null);
  }

  function closeCatalogModal() {
    setCatalogModalOpen(false);
  }

  async function handleCatalogCreateItem(event) {
    const success = await onCreateItem(event);
    if (success) {
      closeCatalogModal();
    }
  }

  async function handleCatalogMergeCategorySubmit(event) {
    event.preventDefault();
    if (!canManage) {
      return;
    }
    const source = mergeFromCategory.trim();
    const target = mergeToCategory.trim();
    const impactedCount = items.filter((item) => normalizeCategoryValue(item.category) === source).length;
    const confirmed = window.confirm(
      `Move ${impactedCount} item(s) from "${source}" to "${target}"?`
    );
    if (!confirmed) {
      return;
    }
    const success = await onMergeCategory(source, target);
    if (!success) {
      return;
    }
    setMergeFromCategory("");
    setMergeToCategory("");
    closeCatalogModal();
  }

  function handleAddCategoryPreset(event) {
    event.preventDefault();
    const nextCategory = newCategoryName.trim();
    if (!nextCategory) {
      return;
    }
    if (categories.some((entry) => entry.toLowerCase() === nextCategory.toLowerCase())) {
      setNewCategoryName("");
      return;
    }
    setCategoryPresets((prev) => [...prev, normalizeCategoryValue(nextCategory)].sort((a, b) => a.localeCompare(b)));
    setNewCategoryName("");
  }

  function removeCategoryPreset(categoryName) {
    setCategoryPresets((prev) => prev.filter((entry) => entry !== categoryName));
  }

  async function handleImageFileUpload(file, mode) {
    if (!file) {
      return;
    }
    const setError = mode === "add" ? setAddImageError : setEditImageError;
    const setUploading = mode === "add" ? setAddImageUploading : setEditImageUploading;
    const setPreview = mode === "add" ? setAddImagePreviewUrl : setEditImagePreviewUrl;
    if (!file.type.startsWith("image/")) {
      setError("Only image files are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be 2MB or smaller.");
      return;
    }
    setError("");
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const uploadedUrl = await onUploadImage(file);
      if (mode === "add") {
        setItemForm((p) => ({ ...p, imageUrl: uploadedUrl }));
      } else {
        setEditItem((p) => ({ ...p, imageUrl: uploadedUrl }));
      }
    } catch {
      setError("Image upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function getStockStatus(item) {
    const quantity = Number(item.quantityOnHand || 0);
    const reorder = Number(item.reorderLevel || 0);
    const criticalThreshold = Math.max(1, Math.floor(reorder * 0.5));
    if (quantity <= criticalThreshold) {
      return { label: "Critical", className: "chip chip-danger" };
    }
    if (quantity <= reorder) {
      return { label: "Low", className: "chip chip-warning" };
    }
    return { label: "Healthy", className: "chip chip-success" };
  }

  function handleSaveEdit(e) {
    e.preventDefault();
    if (!editItem) return;
    if (editImageError) {
      return;
    }
    onUpdateItem(editItem);
    closeEditModal();
  }

  const moneyFormatter = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });
  const visibleDataColumnCount = Object.values(visibleColumns).filter(Boolean).length;
  const recentTransactions = useMemo(() => {
    if (!modalItem || String(selectedItem?.id) !== String(modalItem.id)) {
      return [];
    }
    return transactions.slice(0, 3);
  }, [modalItem, selectedItem, transactions]);

  useEffect(() => {
    window.localStorage.setItem(COLUMN_PREFS_KEY, JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    window.localStorage.setItem(DENSITY_PREFS_KEY, compactRows ? "compact" : "comfortable");
  }, [compactRows]);

  useEffect(() => {
    window.localStorage.setItem(CATEGORY_PRESETS_KEY, JSON.stringify(categoryPresets));
  }, [categoryPresets]);

  useEffect(() => {
    if (categoryFilter !== "ALL" && !categories.includes(categoryFilter)) {
      setCategoryFilter("ALL");
      setPage(1);
    }
  }, [categories, categoryFilter]);

  useEffect(() => {
    if (departmentFilter !== "ALL" && !departmentOptions.includes(departmentFilter)) {
      setDepartmentFilter("ALL");
      setPage(1);
    }
  }, [departmentOptions, departmentFilter]);

  useEffect(() => {
    if (modalItem && !items.some((item) => String(item.id) === String(modalItem.id))) {
      closeModal();
    }
    if (editItem && !items.some((item) => String(item.id) === String(editItem.id))) {
      closeEditModal();
    }
  }, [items, modalItem, editItem]);

  useEffect(() => {
    if (!modalItem) {
      return undefined;
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        closeModal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalItem]);

  useEffect(() => {
    if (!catalogModalOpen) {
      return undefined;
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        closeCatalogModal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [catalogModalOpen]);

  useEffect(() => () => {
    if (addImagePreviewUrl) {
      URL.revokeObjectURL(addImagePreviewUrl);
    }
    if (editImagePreviewUrl) {
      URL.revokeObjectURL(editImagePreviewUrl);
    }
  }, [addImagePreviewUrl, editImagePreviewUrl]);

  return (
    <section className="grid one">
      <section className="grid two">
        <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Catalog</p>
            <h2>Inventory Catalog</h2>
            <p>Manage all SKU records with streamlined search and controlled actions.</p>
          </div>
          <span className="chip chip-muted">{items.length} items</span>
        </div>
        <div className="table-toolbar">
          <input
            placeholder="Search inventory..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All departments</option>
            {departmentOptions.map((dept) => (
              <option key={dept} value={dept}>{toDepartmentLabel(dept)}</option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          {(query.trim() || categoryFilter !== "ALL" || departmentFilter !== "ALL") && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setQuery("");
                setDepartmentFilter("ALL");
                setCategoryFilter("ALL");
                setPage(1);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
        <div className="column-toggle-row" aria-label="Toggle visible columns">
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.sku}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, sku: e.target.checked }))}
            />
            SKU
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.name}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, name: e.target.checked }))}
            />
            Name
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.department}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, department: e.target.checked }))}
            />
            Department
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.category}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, category: e.target.checked }))}
            />
            Category
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.supplier}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, supplier: e.target.checked }))}
            />
            Supplier
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.quantityOnHand}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, quantityOnHand: e.target.checked }))}
            />
            Qty
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.reorderLevel}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, reorderLevel: e.target.checked }))}
            />
            Par Level
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.unit}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, unit: e.target.checked }))}
            />
            Unit
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={visibleColumns.unitPrice}
              onChange={(e) => setVisibleColumns((prev) => ({ ...prev, unitPrice: e.target.checked }))}
            />
            Unit Price
          </label>
          <button
            type="button"
            className="link"
            onClick={() => setVisibleColumns(DEFAULT_VISIBLE_COLUMNS)}
          >
            Reset columns
          </button>
          <button
            type="button"
            className="link"
            onClick={() => setCompactRows((prev) => !prev)}
          >
            Density: {compactRows ? "Compact" : "Comfortable"}
          </button>
        </div>
        {categories.length > 0 && (
          <div className="category-chips">
            {categories.slice(0, 8).map((category) => (
              <button
                key={category}
                type="button"
                className={categoryFilter === category ? "chip chip-warning category-chip active" : "chip chip-muted category-chip"}
                onClick={() => {
                  setCategoryFilter(category);
                  setPage(1);
                }}
              >
                {category}
              </button>
            ))}
            {categoryFilter !== "ALL" && (
              <button type="button" className="chip chip-muted category-chip" onClick={() => setCategoryFilter("ALL")}>
                Clear filter
              </button>
            )}
          </div>
        )}
        <div className="table-wrap mobile-hide">
          <table className={compactRows ? "table table-compact" : "table"}>
            <thead>
              <tr>
                {visibleColumns.sku && (
                  <th className="sortable" aria-sort={sortBy === "sku" ? (direction === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" className="sort-button" onClick={() => onSort("sku")}>
                      SKU
                    </button>
                  </th>
                )}
                {visibleColumns.name && (
                  <th className="sortable" aria-sort={sortBy === "name" ? (direction === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" className="sort-button" onClick={() => onSort("name")}>
                      Name
                    </button>
                  </th>
                )}
                {visibleColumns.department && <th>Department</th>}
                {visibleColumns.category && (
                  <th className="sortable" aria-sort={sortBy === "category" ? (direction === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" className="sort-button" onClick={() => onSort("category")}>
                      Category
                    </button>
                  </th>
                )}
                {visibleColumns.supplier && (
                  <th className="sortable" aria-sort={sortBy === "supplier" ? (direction === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" className="sort-button" onClick={() => onSort("supplier")}>
                      Supplier
                    </button>
                  </th>
                )}
                {visibleColumns.quantityOnHand && (
                  <th
                    className="sortable"
                    aria-sort={
                      sortBy === "quantityOnHand"
                        ? direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button type="button" className="sort-button" onClick={() => onSort("quantityOnHand")}>
                      Qty
                    </button>
                  </th>
                )}
                {visibleColumns.reorderLevel && <th>Par Level</th>}
                {visibleColumns.unit && <th>Unit</th>}
                {visibleColumns.unitPrice && <th>Unit Price</th>}
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.length === 0 && (
                <tr>
                  <td colSpan={visibleDataColumnCount + 1} className="table-empty">No inventory items match your search.</td>
                </tr>
              )}
              {visibleItems.map((item) => (
                <tr key={item.id}>
                  {visibleColumns.sku && <td>{item.sku}</td>}
                  {visibleColumns.name && (
                    <td>
                      <button type="button" className="link item-link" onClick={() => openItemModal(item)}>
                        {item.name}
                      </button>
                    </td>
                  )}
                  {visibleColumns.department && <td>{toDepartmentLabel(item.department)}</td>}
                {visibleColumns.category && <td>{normalizeCategoryValue(item.category)}</td>}
                  {visibleColumns.supplier && <td>{item.supplier || "-"}</td>}
                  {visibleColumns.quantityOnHand && (
                    <td>
                      <span className={item.quantityOnHand <= item.reorderLevel ? "chip chip-warning" : "chip chip-muted"}>
                        {item.quantityOnHand}
                      </span>
                    </td>
                  )}
                  {visibleColumns.reorderLevel && <td>{item.reorderLevel ?? 0}</td>}
                  {visibleColumns.unit && <td>{item.unit || "-"}</td>}
                  {visibleColumns.unitPrice && <td>{moneyFormatter.format(Number(item.unitPrice || 0))}</td>}
                  <td className="table-actions actions-col">
                    <button className="link" onClick={() => setSelectedItemId(item.id)}>
                      View Tx
                    </button>
                    {canManage && (
                      <button className="danger" onClick={() => handleDeleteItem(item.id)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mobile-list">
          {visibleItems.length === 0 && (
            <div className="mobile-card muted">
              No inventory items match your search.
              {(query.trim() || categoryFilter !== "ALL") && (
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setQuery("");
                    setCategoryFilter("ALL");
                    setPage(1);
                  }}
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
          {visibleItems.map((item) => (
            <article key={`mobile-item-${item.id}`} className="mobile-card">
              <div className="mobile-card-head">
                <strong>{item.name}</strong>
                <span className={item.quantityOnHand <= item.reorderLevel ? "chip chip-warning" : "chip chip-muted"}>
                  Qty {item.quantityOnHand}
                </span>
              </div>
              <p><strong>SKU:</strong> {item.sku}</p>
              <p><strong>Department:</strong> {toDepartmentLabel(item.department)}</p>
              <p><strong>Category:</strong> {normalizeCategoryValue(item.category)}</p>
              <p><strong>Supplier:</strong> {item.supplier || "-"}</p>
              <p><strong>Par Level:</strong> {item.reorderLevel ?? 0}</p>
              <p><strong>Unit:</strong> {item.unit || "-"}</p>
              <p><strong>Unit Price:</strong> {moneyFormatter.format(Number(item.unitPrice || 0))}</p>
              <div className="mobile-card-actions">
                <button type="button" className="link" onClick={() => openItemModal(item)}>
                  Details
                </button>
                <button type="button" className="link" onClick={() => setSelectedItemId(item.id)}>
                  View Tx
                </button>
                {canManage && (
                  <button className="danger" onClick={() => handleDeleteItem(item.id)}>
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="pager">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
            Previous
          </button>
          <span>Page {page} of {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
            Next
          </button>
        </div>
      </article>

        <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Activity</p>
            <h2>Movement Log</h2>
            <p>Record receiving, issuing, and adjustments in a single timeline.</p>
          </div>
          <span className="chip chip-muted">{transactions.length} entries</span>
        </div>
        {canManage && (
          <form onSubmit={onCreateTransaction} className="form">
            <select value={txForm.itemId} onChange={(e) => setTxForm((p) => ({ ...p, itemId: e.target.value }))} required>
              <option value="">Select item</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.sku} - {item.name}
                </option>
              ))}
            </select>
            <select value={txForm.type} onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value }))}>
              <option value="IN">Receive</option>
              <option value="OUT">Issue</option>
              <option value="ADJUSTMENT">Adjustment</option>
            </select>
            <input type="number" min="1" value={txForm.quantity} onChange={(e) => setTxForm((p) => ({ ...p, quantity: e.target.value }))} required />
            <input placeholder="Reference (optional)" value={txForm.reference || ""} onChange={(e) => setTxForm((p) => ({ ...p, reference: e.target.value }))} />
            <input placeholder="Note" value={txForm.note} onChange={(e) => setTxForm((p) => ({ ...p, note: e.target.value }))} />
            <button type="submit">Save movement</button>
          </form>
        )}
        <h3>{selectedItem ? `Transactions for ${selectedItem.sku}` : "Select an item"}</h3>
        <div className="table-wrap mobile-hide">
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Quantity</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={3} className="table-empty">No transactions yet for this selection.</td>
                </tr>
              )}
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>
                    <span className={tx.type === "IN" ? "chip chip-success" : tx.type === "OUT" ? "chip chip-danger" : "chip chip-muted"}>
                      {toMovementLabel(tx.type)}
                    </span>
                  </td>
                  <td>{tx.quantity}</td>
                  <td>{tx.note || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mobile-list">
          {transactions.length === 0 && (
            <div className="mobile-card muted">No transactions yet for this selection.</div>
          )}
          {transactions.map((tx) => (
            <article key={`mobile-tx-${tx.id}`} className="mobile-card">
              <div className="mobile-card-head">
                <strong>{toMovementLabel(tx.type)}</strong>
                <span className={tx.type === "IN" ? "chip chip-success" : tx.type === "OUT" ? "chip chip-danger" : "chip chip-muted"}>
                  {tx.quantity}
                </span>
              </div>
              <p><strong>Note:</strong> {tx.note || "-"}</p>
            </article>
          ))}
        </div>
      </article>
      </section>

      {canManage && (
        <article className="card">
          <div className="section-head">
            <div>
              <p className="section-kicker">Admin Tools</p>
              <h2>Catalog Management</h2>
              <p>Use a focused modal workflow for onboarding items and category standardization.</p>
            </div>
            <span className="chip chip-success">Admin</span>
          </div>
          <button type="button" onClick={() => setCatalogModalOpen(true)}>
            Open Catalog Manager
          </button>
        </article>
      )}

      {canManage && catalogModalOpen && (
        <section className="modal-overlay" onClick={closeCatalogModal} role="presentation">
          <article className="modal-card" role="dialog" aria-modal="true" aria-label="Catalog management" onClick={(e) => e.stopPropagation()}>
            <div className="section-head modal-head">
              <div>
                <p className="section-kicker">Admin Tools</p>
                <h2>Catalog Management</h2>
                <p>Use the two sections below to quickly add items and manage categories with fewer steps.</p>
              </div>
              <button type="button" className="link" onClick={closeCatalogModal}>Close</button>
            </div>
            <div className="grid two calm-sections">
              <section className="sub-card">
                <h3>Add Inventory Item</h3>
                <p>Enter core item details and save in one pass.</p>
                <form onSubmit={handleCatalogCreateItem} className="form form-inline-3">
                  <input placeholder="SKU" value={itemForm.sku} onChange={(e) => setItemForm((p) => ({ ...p, sku: e.target.value }))} required />
                  <input placeholder="Name" value={itemForm.name} onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))} required />
                  <select value={itemForm.department || "HOUSEKEEPING"} onChange={(e) => setItemForm((p) => ({ ...p, department: e.target.value }))} required>
                    {departmentOptions.map((dept) => (
                      <option key={`add-${dept}`} value={dept}>{toDepartmentLabel(dept)}</option>
                    ))}
                  </select>
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Upload image"
                    onChange={(e) => {
                      setAddImagePreviewBroken(false);
                      void handleImageFileUpload(e.target.files?.[0], "add");
                    }}
                  />
                  {addImageError && <p className="form-error">{addImageError}</p>}
                  {addImageUploading && <p className="subtitle">Uploading image...</p>}
                  {(addImagePreviewUrl || itemForm.imageUrl) && !addImageError && (
                    <div className="image-preview-box">
                      {!addImagePreviewBroken ? (
                        <img
                          src={addImagePreviewUrl || itemForm.imageUrl}
                          alt="New item preview"
                          className="image-preview"
                          onError={() => setAddImagePreviewBroken(true)}
                        />
                      ) : (
                        <p className="form-error">Image preview could not be loaded.</p>
                      )}
                    </div>
                  )}
                  <input list="category-suggestions" placeholder="Category" value={itemForm.category} onChange={(e) => setItemForm((p) => ({ ...p, category: e.target.value }))} />
                  <datalist id="category-suggestions">
                    {categories.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                  <input placeholder="Unit (e.g., each, pack, case)" value={itemForm.unit || ""} onChange={(e) => setItemForm((p) => ({ ...p, unit: e.target.value }))} />
                  <input type="number" placeholder="Qty" value={itemForm.quantityOnHand} onChange={(e) => setItemForm((p) => ({ ...p, quantityOnHand: e.target.value }))} />
                  <input type="number" placeholder="Par Level" value={itemForm.reorderLevel} onChange={(e) => setItemForm((p) => ({ ...p, reorderLevel: e.target.value }))} />
                  <input type="number" step="0.01" placeholder="Unit price" value={itemForm.unitPrice} onChange={(e) => setItemForm((p) => ({ ...p, unitPrice: e.target.value }))} />
                  <button type="submit" disabled={Boolean(addImageError) || addImageUploading}>Add Item</button>
                </form>
              </section>
              <section className="sub-card">
                <h3>Category Manager</h3>
                <p>Create categories, merge duplicates, or move items to Uncategorized.</p>
                <form className="form form-inline-3" onSubmit={handleAddCategoryPreset}>
                  <input
                    placeholder="New category name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    required
                  />
                  <button type="submit">Add Category</button>
                </form>
                {categoryStats.length > 0 && (
                  <div className="category-chips" aria-label="Category list">
                    {categoryStats.map((category) => (
                      <button
                        key={`stats-${category.name}`}
                        type="button"
                        className={category.count > 0 ? "chip chip-muted category-chip" : "chip chip-success category-chip"}
                        onClick={() => {
                          setCategoryFilter(category.name);
                          closeCatalogModal();
                        }}
                      >
                        {category.name} ({category.count})
                      </button>
                    ))}
                  </div>
                )}
                <form className="form form-inline-3" onSubmit={handleCatalogMergeCategorySubmit}>
                  <select value={mergeFromCategory} onChange={(e) => setMergeFromCategory(e.target.value)} required>
                    <option value="">Source category</option>
                    {itemCategories.map((category) => (
                      <option key={`from-${category}`} value={category}>{category}</option>
                    ))}
                  </select>
                  <input
                    list="category-target-suggestions"
                    placeholder="Target category (new or existing)"
                    value={mergeToCategory}
                    onChange={(e) => setMergeToCategory(e.target.value)}
                    required
                  />
                  <datalist id="category-target-suggestions">
                    {categories.map((category) => (
                      <option key={`to-${category}`} value={category} />
                    ))}
                  </datalist>
                  <button type="submit" disabled={!mergeFromCategory || !mergeToCategory}>Move items to target category</button>
                </form>
                <form className="form form-inline-3">
                  <select value={clearCategoryName} onChange={(e) => setClearCategoryName(e.target.value)}>
                    <option value="">Category to clear</option>
                    {itemCategories.map((category) => (
                      <option key={`clear-${category}`} value={category}>{category}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!clearCategoryName) {
                        return;
                      }
                      const success = await onMergeCategory(clearCategoryName, UNCATEGORIZED_LABEL);
                      if (success) {
                        setClearCategoryName("");
                      }
                    }}
                    disabled={!clearCategoryName}
                  >
                    Move items to {UNCATEGORIZED_LABEL}
                  </button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      if (!clearCategoryName) {
                        return;
                      }
                      removeCategoryPreset(clearCategoryName);
                    }}
                    disabled={!clearCategoryName}
                  >
                    Remove Preset
                  </button>
                </form>
              </section>
            </div>
          </article>
        </section>
      )}

      {modalItem && (
        <section className="modal-overlay" onClick={closeModal} role="presentation">
          <article className="modal-card" role="dialog" aria-modal="true" aria-label="Item inventory details" onClick={(e) => e.stopPropagation()}>
            <div className="section-head modal-head">
              <div>
                <p className="section-kicker">Item Inventory</p>
                <h2>{modalItem.name}</h2>
                <p>SKU: {modalItem.sku}</p>
              </div>
              <button type="button" className="link" onClick={closeModal}>Close</button>
            </div>

            <div className="item-modal-grid">
              <div className="item-image-frame">
                {modalItem.imageUrl ? (
                  <img src={modalItem.imageUrl} alt={`${modalItem.name} preview`} className="item-image" />
                ) : (
                  <div className="item-image placeholder">
                    <span>{(modalItem.name || "?").slice(0, 2).toUpperCase()}</span>
                  </div>
                )}
              </div>
              <div className="item-details-list">
                <div className="item-detail-row">
                  <span>Stock status</span>
                  <strong>
                    <span className={getStockStatus(modalItem).className}>{getStockStatus(modalItem).label}</span>
                  </strong>
                </div>
                <div className="item-detail-row">
                  <span>Quantity on hand</span>
                  <strong>{modalItem.quantityOnHand ?? 0}</strong>
                </div>
                <div className="item-detail-row">
                  <span>Reorder level</span>
                  <strong>{modalItem.reorderLevel ?? 0}</strong>
                </div>
              <div className="item-detail-row">
                <span>Department</span>
                <strong>{toDepartmentLabel(modalItem.department)}</strong>
              </div>
                <div className="item-detail-row">
                  <span>Category</span>
                  <strong>{normalizeCategoryValue(modalItem.category)}</strong>
                </div>
                <div className="item-detail-row">
                  <span>Supplier</span>
                  <strong>{modalItem.supplier || "-"}</strong>
                </div>
              <div className="item-detail-row">
                <span>Unit</span>
                <strong>{modalItem.unit || "-"}</strong>
              </div>
                <div className="item-detail-row">
                  <span>Unit price</span>
                  <strong>{moneyFormatter.format(Number(modalItem.unitPrice || 0))}</strong>
                </div>
              </div>
            </div>
            <div className="recent-transactions">
              <h3>Recent Transactions</h3>
              {recentTransactions.length === 0 && (
                <p className="subtitle">No recent transactions found for this item.</p>
              )}
              {recentTransactions.map((tx) => (
                <div key={tx.id} className="item-detail-row">
                  <span>{toMovementLabel(tx.type)} x {tx.quantity}</span>
                  <strong>{tx.note || "No note"}</strong>
                </div>
              ))}
            </div>
            {canManage && (
              <div className="modal-actions">
                <button type="button" onClick={() => startEditItem(modalItem)}>Edit Item</button>
              </div>
            )}
          </article>
        </section>
      )}

      {editItem && (
        <section className="modal-overlay" onClick={closeEditModal} role="presentation">
          <article className="modal-card" role="dialog" aria-modal="true" aria-label="Edit item details" onClick={(e) => e.stopPropagation()}>
            <div className="section-head modal-head">
              <div>
                <p className="section-kicker">Edit Item</p>
                <h2>{editItem.name || "Item"}</h2>
              </div>
              <button type="button" className="link" onClick={closeEditModal}>Close</button>
            </div>
            <form className="form form-inline-3" onSubmit={handleSaveEdit}>
              <input value={editItem.sku} onChange={(e) => setEditItem((p) => ({ ...p, sku: e.target.value }))} placeholder="SKU" required />
              <input value={editItem.name} onChange={(e) => setEditItem((p) => ({ ...p, name: e.target.value }))} placeholder="Name" required />
              <input value={editItem.category} onChange={(e) => setEditItem((p) => ({ ...p, category: e.target.value }))} placeholder="Category" />
              <select value={editItem.department} onChange={(e) => setEditItem((p) => ({ ...p, department: e.target.value }))} required>
                {departmentOptions.map((dept) => (
                  <option key={`edit-${dept}`} value={dept}>{toDepartmentLabel(dept)}</option>
                ))}
              </select>
              <input value={editItem.supplier} onChange={(e) => setEditItem((p) => ({ ...p, supplier: e.target.value }))} placeholder="Supplier" />
              <input value={editItem.unit} onChange={(e) => setEditItem((p) => ({ ...p, unit: e.target.value }))} placeholder="Unit (e.g., each, pack, case)" />
              <input
                type="file"
                accept="image/*"
                aria-label="Upload edit image"
                onChange={(e) => {
                  setEditImagePreviewBroken(false);
                  void handleImageFileUpload(e.target.files?.[0], "edit");
                }}
              />
              <input type="number" value={editItem.quantityOnHand} onChange={(e) => setEditItem((p) => ({ ...p, quantityOnHand: e.target.value }))} placeholder="Qty" required />
              <input type="number" value={editItem.reorderLevel} onChange={(e) => setEditItem((p) => ({ ...p, reorderLevel: e.target.value }))} placeholder="Par Level" required />
              <input type="number" step="0.01" value={editItem.unitPrice} onChange={(e) => setEditItem((p) => ({ ...p, unitPrice: e.target.value }))} placeholder="Unit Price" required />
              {editImageError && <p className="form-error">{editImageError}</p>}
              {editImageUploading && <p className="subtitle">Uploading image...</p>}
              {(editImagePreviewUrl || editItem.imageUrl) && !editImageError && (
                <div className="image-preview-box">
                  {!editImagePreviewBroken ? (
                    <img
                      src={editImagePreviewUrl || editItem.imageUrl}
                      alt="Edit item preview"
                      className="image-preview"
                      onError={() => setEditImagePreviewBroken(true)}
                    />
                  ) : (
                    <p className="form-error">Image preview could not be loaded.</p>
                  )}
                </div>
              )}
              <div className="modal-actions">
                <button type="submit" disabled={Boolean(editImageError) || editImageUploading}>Save Changes</button>
              </div>
            </form>
          </article>
        </section>
      )}
    </section>
  );
}
