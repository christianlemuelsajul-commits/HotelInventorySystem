import { useEffect, useMemo, useState } from "react";
import { api } from "../../services";

export function ReportsTab({ summary, lowStock, user, isAdmin, focusLowStockSignal }) {
  const [direction, setDirection] = useState("asc");
  const [query, setQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [showPreview, setShowPreview] = useState(false);
  const [auditEvents, setAuditEvents] = useState([]);
  const [auditTotalElements, setAuditTotalElements] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditActionFilter, setAuditActionFilter] = useState("ALL");
  const [auditActorInput, setAuditActorInput] = useState("");
  const [auditActorQuery, setAuditActorQuery] = useState("");
  const [auditDetailsInput, setAuditDetailsInput] = useState("");
  const [auditDetailsQuery, setAuditDetailsQuery] = useState("");
  const [auditFrom, setAuditFrom] = useState("");
  const [auditTo, setAuditTo] = useState("");
  const [auditSortBy, setAuditSortBy] = useState("createdAt");
  const [auditSortDir, setAuditSortDir] = useState("desc");
  const [auditPage, setAuditPage] = useState(1);
  const [activeAuditPreset, setActiveAuditPreset] = useState("");
  const auditPageSize = 20;
  const pageSize = 6;
  const moneyFormatter = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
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

  const filteredLowStock = useMemo(
    () => lowStock.filter((item) => {
      const matchesQuery = `${item.sku} ${item.name}`.toLowerCase().includes(query.toLowerCase().trim());
      const matchesDepartment = departmentFilter === "ALL" || String(item.department || "") === departmentFilter;
      return matchesQuery && matchesDepartment;
    }),
    [lowStock, query, departmentFilter]
  );
  const sortedLowStock = useMemo(() => {
    const next = [...filteredLowStock];
    next.sort((a, b) => {
      const delta = Number(a.quantityOnHand) - Number(b.quantityOnHand);
      return direction === "asc" ? delta : -delta;
    });
    const start = (page - 1) * pageSize;
    return next.slice(start, start + pageSize);
  }, [filteredLowStock, direction, page]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLowStock.length / pageSize)
  );

  const displayedAuditEvents = auditEvents;

  const auditActionOptions = useMemo(
    () => ["LOGIN_SUCCESS", "LOGIN_FAILED", "USER_CREATED", "REPORT_EXPORT_CSV", "REPORT_EXPORT_PDF"],
    []
  );
  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const activeFiltersSummary = useMemo(() => {
    const parts = [];
    if (query.trim()) parts.push(`Search: ${query.trim()}`);
    if (departmentFilter !== "ALL") parts.push(`Dept: ${toDepartmentLabel(departmentFilter)}`);
    parts.push(`Qty: ${direction === "asc" ? "Low to high" : "High to low"}`);
    parts.push(`Page: ${page}`);
    return parts.join(" | ");
  }, [query, departmentFilter, direction, page]);
  const auditCounts = useMemo(() => {
    let loginSuccess = 0;
    let loginFailed = 0;
    let exports = 0;
    for (const event of displayedAuditEvents) {
      if (event.action === "LOGIN_SUCCESS") loginSuccess += 1;
      else if (event.action === "LOGIN_FAILED") loginFailed += 1;
      else if (event.action.startsWith("REPORT_EXPORT")) exports += 1;
    }
    return { loginSuccess, loginFailed, exports };
  }, [displayedAuditEvents]);

  function loadAuditEvents() {
    if (!isAdmin) {
      return Promise.resolve();
    }
    setAuditLoading(true);
    return api.getEvents({
      action: auditActionFilter === "ALL" ? "" : auditActionFilter,
      actor: auditActorQuery.trim(),
      details: auditDetailsQuery.trim(),
      fromDate: auditFrom,
      toDate: auditTo,
      sortBy: auditSortBy,
      sortDir: auditSortDir,
      page: Math.max(0, auditPage - 1),
      size: auditPageSize
    })
      .then((response) => {
        setAuditEvents(response.items || []);
        setAuditTotalElements(response.totalElements || 0);
        setAuditTotalPages(Math.max(1, response.totalPages || 1));
      })
      .catch(() => {
        setAuditEvents([]);
        setAuditTotalElements(0);
        setAuditTotalPages(1);
      })
      .finally(() => setAuditLoading(false));
  }

  function applyAuditPreset(preset) {
    setActiveAuditPreset(preset);
    if (preset === "today-logins") {
      setAuditActionFilter("LOGIN_SUCCESS");
      setAuditActorInput("");
      setAuditActorQuery("");
      setAuditDetailsInput("");
      setAuditDetailsQuery("");
      setAuditFrom(todayDate);
      setAuditTo(todayDate);
      setAuditSortBy("createdAt");
      setAuditSortDir("desc");
      return;
    }
    if (preset === "exports-week") {
      const now = new Date();
      const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - dayOfWeek + 1);
      setAuditActionFilter("ALL");
      setAuditActorInput("");
      setAuditActorQuery("");
      setAuditDetailsInput("LOW_STOCK_REPORT");
      setAuditDetailsQuery("LOW_STOCK_REPORT");
      setAuditFrom(monday.toISOString().slice(0, 10));
      setAuditTo(now.toISOString().slice(0, 10));
      setAuditSortBy("createdAt");
      setAuditSortDir("desc");
      return;
    }
    if (preset === "failed-logins") {
      setAuditActionFilter("LOGIN_FAILED");
      setAuditActorInput("");
      setAuditActorQuery("");
      setAuditDetailsInput("");
      setAuditDetailsQuery("");
      setAuditFrom("");
      setAuditTo("");
      setAuditSortBy("createdAt");
      setAuditSortDir("desc");
    }
  }

  function getExportMeta() {
    const exportedAt = new Date().toLocaleString();
    const exportedBy = user?.username || "Unknown User";
    const requestId = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return { exportedAt, exportedBy, filters: activeFiltersSummary, requestId, startedAtMs: Date.now() };
  }

  function toActionLabel(action) {
    if (action === "LOGIN_SUCCESS") return "Login Success";
    if (action === "LOGIN_FAILED") return "Login Failed";
    if (action === "USER_CREATED") return "User Created";
    if (action === "REPORT_EXPORT_CSV") return "Export CSV";
    if (action === "REPORT_EXPORT_PDF") return "Export PDF";
    return action.replaceAll("_", " ");
  }

  function toActionChipClass(action) {
    if (action === "LOGIN_SUCCESS") return "chip chip-success";
    if (action === "LOGIN_FAILED") return "chip chip-danger";
    if (action === "USER_CREATED") return "chip chip-success";
    if (action.startsWith("REPORT_EXPORT_")) return "chip chip-warning";
    return "chip chip-muted";
  }

  function formatAuditDetails(event) {
    const rawDetails = String(event.details || "").trim();
    if (!rawDetails) {
      return "-";
    }

    const keyLabels = {
      username: "Username",
      role: "Role",
      clientIp: "Client IP",
      userAgent: "Browser",
      report: "Report",
      format: "Format",
      rows: "Rows",
      requestId: "Request ID",
      durationMs: "Duration",
      filters: "Filters",
      checksum: "Checksum",
      itemId: "Item ID",
      sku: "SKU"
    };

    const pairs = [];
    const pairRegex = /([a-zA-Z][a-zA-Z0-9]*)=([^=]+?)(?=\s+[a-zA-Z][a-zA-Z0-9]*=|$)/g;
    let match = pairRegex.exec(rawDetails);
    while (match) {
      pairs.push({ key: match[1], value: match[2].trim() });
      match = pairRegex.exec(rawDetails);
    }

    if (pairs.length === 0) {
      return rawDetails.replaceAll("_", " ");
    }

    const formattedParts = pairs.map(({ key, value }) => {
      const label = keyLabels[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (ch) => ch.toUpperCase());
      let prettyValue = value.replaceAll("_", " ");
      if (key === "durationMs") {
        prettyValue = `${value} ms`;
      } else if (prettyValue === "-" && (key === "checksum" || key === "requestId" || key === "filters")) {
        prettyValue = "Not provided";
      }
      return `${label}: ${prettyValue}`;
    });

    return formattedParts.join(" | ");
  }

  function buildCsv(meta) {
    const rows = [
      ["Application", "Inventory System"],
      ["Report", "Low Stock by Department"],
      ["Exported By", meta.exportedBy],
      ["Exported At", meta.exportedAt],
      ["Filters", meta.filters],
      [],
      ["SKU", "Name", "Category", "On Hand", "Reorder Level"],
      ...filteredLowStock.map((item) => [
        item.sku,
        item.name,
        item.category || "",
        String(item.quantityOnHand),
        String(item.reorderLevel)
      ])
    ];
    return rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replaceAll("\"", "\"\"")}"`)
          .join(",")
      )
      .join("\n");
  }

  function handleExportCsv() {
    const meta = getExportMeta();
    const csv = buildCsv(meta);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "low-stock-report.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    const durationMs = Date.now() - meta.startedAtMs;
    api.recordExport({
      reportName: "LOW_STOCK_REPORT",
      format: "CSV",
      filterSummary: meta.filters,
      rowCount: filteredLowStock.length,
      requestId: meta.requestId,
      durationMs
    })
      .then(() => loadAuditEvents())
      .catch(() => {});
  }

  function handleExportPdf() {
    const meta = getExportMeta();
    Promise.all([import("jspdf"), import("jspdf-autotable")])
      .then(([jsPdfModule, autoTableModule]) => {
        const { jsPDF } = jsPdfModule;
        const autoTable = autoTableModule.default;
        const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
        const exportFileName = `low-stock-report-${new Date().toISOString().slice(0, 10)}.pdf`;

        doc.setFillColor(22, 78, 99);
        doc.rect(0, 0, 595, 64, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.text("Inventory System", 40, 28);
        doc.setFontSize(18);
        doc.text("Low Stock Report", 40, 48);
        doc.setTextColor(17, 24, 39);
        doc.setFontSize(11);
        doc.text(`Generated on: ${meta.exportedAt}`, 40, 84);
        doc.text(`Exported By: ${meta.exportedBy}`, 40, 100);
        doc.text(`Filters: ${meta.filters}`, 40, 116);
        doc.text(`Total Items: ${summary?.totalItems ?? 0}`, 40, 134);
        doc.text(`Low Stock Items: ${summary?.lowStockItems ?? 0}`, 220, 134);
        doc.text(`Inventory Value: ${moneyFormatter.format(summary?.totalInventoryValue ?? 0)}`, 400, 134);

        const rows =
          filteredLowStock.length > 0
            ? filteredLowStock.map((item) => [
                item.sku,
                item.name,
                item.category || "-",
                String(item.quantityOnHand),
                String(item.reorderLevel)
              ])
            : [["-", "No matching low-stock results.", "-", "-", "-"]];

        autoTable(doc, {
          startY: 152,
          head: [["SKU", "Name", "Category", "On Hand", "Reorder Level"]],
          body: rows,
          styles: { fontSize: 9, cellPadding: 6 },
          headStyles: { fillColor: [31, 41, 55] },
          alternateRowStyles: { fillColor: [245, 247, 250] },
          didDrawPage: () => {
            const pageHeight = doc.internal.pageSize.getHeight();
            doc.setFontSize(9);
            doc.setTextColor(107, 114, 128);
            doc.text(`Generated from Inventory System | Request ID: ${meta.requestId}`, 40, pageHeight - 20);
            doc.text(`Page ${doc.getCurrentPageInfo().pageNumber}`, 540, pageHeight - 20, { align: "right" });
          }
        });

        doc.save(exportFileName);
        const durationMs = Date.now() - meta.startedAtMs;
        return api.recordExport({
          reportName: "LOW_STOCK_REPORT",
          format: "PDF",
          filterSummary: meta.filters,
          rowCount: filteredLowStock.length,
          requestId: meta.requestId,
          durationMs
        });
      })
      .then(() => loadAuditEvents())
      .catch(() => {
        window.alert("PDF export failed. Please try again.");
      });
  }

  useEffect(() => {
    loadAuditEvents();
  }, [isAdmin, auditActionFilter, auditActorQuery, auditDetailsQuery, auditFrom, auditTo, auditSortBy, auditSortDir, auditPage]);

  useEffect(() => {
    setPage((prev) => Math.min(Math.max(1, prev), totalPages));
  }, [totalPages]);

  useEffect(() => {
    setAuditPage((prev) => Math.min(Math.max(1, prev), auditTotalPages));
  }, [auditTotalPages]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAuditActorQuery(auditActorInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [auditActorInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAuditDetailsQuery(auditDetailsInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [auditDetailsInput]);

  useEffect(() => {
    setAuditPage(1);
  }, [auditActionFilter, auditActorQuery, auditDetailsQuery, auditFrom, auditTo, auditSortBy, auditSortDir]);

  useEffect(() => {
    if (!focusLowStockSignal) {
      return;
    }
    setQuery("");
    setDepartmentFilter("ALL");
    setDirection("asc");
    setPage(1);
    setShowPreview(true);
  }, [focusLowStockSignal]);

  function handleOnHandSortToggle() {
    setDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    setPage(1);
  }

  function handleOnHandSortKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOnHandSortToggle();
    }
  }

  return (
    <section className="grid one">
      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Reports Overview</p>
            <h2>Operational Stock Summary</h2>
            <p>Executive KPIs to support planning, replenishment, and service continuity.</p>
          </div>
          <span className="chip chip-muted">Reports</span>
        </div>
        {summary && ( 
          <div className="stats">
            <div className="stat">
              <span>Total items</span>
              <strong>{summary.totalItems}</strong>
            </div>
            <div className="stat">
              <span>Low stock items</span>
              <strong>{summary.lowStockItems}</strong>
            </div>
            <div className="stat">
              <span>Total quantity</span>
              <strong>{summary.totalQuantityOnHand}</strong>
            </div>
            <div className="stat">
              <span>Inventory value</span>
              <strong>{moneyFormatter.format(summary.totalInventoryValue ?? 0)}</strong>
            </div>
          </div>
        )}
      </article>
      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Export Center</p>
            <h2>Low Stock by Department</h2>
            <p>Review filtered low-stock records, then export exactly what is visible in your filters.</p>
          </div>
          <span className="chip chip-warning">{lowStock.length} tracked</span>
        </div>
        <div className="table-toolbar">
          <input
            placeholder="Search low-stock items..."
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
          <div className="report-actions">
            <button
              type="button"
              className={showPreview ? "preview-toggle active" : "preview-toggle"}
              onClick={() => setShowPreview((prev) => !prev)}
            >
              {showPreview ? "Hide export preview" : "Show export preview"}
            </button>
            <button type="button" onClick={handleExportCsv} disabled={filteredLowStock.length === 0}>
              Export CSV
            </button>
            <button type="button" onClick={handleExportPdf} disabled={filteredLowStock.length === 0}>
              Export PDF
            </button>
            {(query.trim() || departmentFilter !== "ALL") && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  setQuery("");
                  setDepartmentFilter("ALL");
                  setPage(1);
                }}
              >
                Clear filters
              </button>
            )}
            <span className="export-hint-chip" title={activeFiltersSummary}>
              Export respects current filters
            </span>
          </div>
        </div>
        {showPreview && (
          <div className="report-preview">
            <p><strong>Preview:</strong> {sortedLowStock.length} record(s) in current view.</p>
            <p>Includes active search + sorting, and can be exported to CSV/PDF.</p>
            <p>Exports include only user + timestamp (no backend internal fields).</p>
            <p><strong>Current filters:</strong> {activeFiltersSummary}</p>
          </div>
        )}
        <div className="table-wrap mobile-hide">
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th
                  className="sortable"
                  role="button"
                  tabIndex={0}
                  aria-sort={direction === "asc" ? "ascending" : "descending"}
                  onClick={handleOnHandSortToggle}
                  onKeyDown={handleOnHandSortKeyDown}
                >
                  On Hand
                </th>
                <th>Reorder Level</th>
              </tr>
            </thead>
            <tbody>
              {sortedLowStock.length === 0 && (
                <tr>
                  <td colSpan={4} className="table-empty">No matching low-stock results.</td>
                </tr>
              )}
              {sortedLowStock.map((item) => (
                <tr key={item.id}>
                  <td>{item.sku}</td>
                  <td>{item.name}</td>
                  <td><span className="chip chip-warning">{item.quantityOnHand}</span></td>
                  <td><span className="chip chip-muted">{item.reorderLevel}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mobile-list">
          {sortedLowStock.length === 0 && (
            <div className="mobile-card muted">No matching low-stock results.</div>
          )}
          {sortedLowStock.map((item) => (
            <article key={`mobile-low-stock-${item.id}`} className="mobile-card">
              <div className="mobile-card-head">
                <strong>{item.name}</strong>
                <span className="chip chip-warning">Qty {item.quantityOnHand}</span>
              </div>
              <p><strong>SKU:</strong> {item.sku}</p>
              <p><strong>Reorder Level:</strong> {item.reorderLevel}</p>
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
      {isAdmin && (
        <article className="card">
          <div className="section-head">
            <div>
              <p className="section-kicker">Admin Monitoring</p>
              <h2>Login and Export Audit Trail</h2>
              <p>Administrator-only visibility into authentication and report-export events.</p>
            </div>
            <span className="chip chip-danger">Admin Only</span>
          </div>
          <div className="audit-controls">
            <select value={auditActionFilter} onChange={(e) => setAuditActionFilter(e.target.value)}>
              <option value="ALL">All actions</option>
              {auditActionOptions.map((action) => (
                <option key={action} value={action}>{toActionLabel(action)}</option>
              ))}
            </select>
            <input
              placeholder="Search actor username..."
              value={auditActorInput}
              onChange={(e) => setAuditActorInput(e.target.value)}
            />
            <input
              placeholder="Search context (IP, report, request ID)..."
              value={auditDetailsInput}
              onChange={(e) => setAuditDetailsInput(e.target.value)}
            />
            <input type="date" value={auditFrom} onChange={(e) => setAuditFrom(e.target.value)} />
            <input type="date" value={auditTo} onChange={(e) => setAuditTo(e.target.value)} />
            <select value={auditSortBy} onChange={(e) => setAuditSortBy(e.target.value)}>
              <option value="createdAt">Sort: Time</option>
              <option value="action">Sort: Action</option>
            </select>
            <select value={auditSortDir} onChange={(e) => setAuditSortDir(e.target.value)}>
              <option value="desc">Newest / Z-A</option>
              <option value="asc">Oldest / A-Z</option>
            </select>
            <button
              type="button"
              className="link"
              onClick={() => {
                setAuditActionFilter("ALL");
                setAuditActorInput("");
                setAuditActorQuery("");
                setAuditDetailsInput("");
                setAuditDetailsQuery("");
                setAuditFrom("");
                setAuditTo("");
                setAuditSortBy("createdAt");
                setAuditSortDir("desc");
                setActiveAuditPreset("");
              }}
            >
              Reset
            </button>
          </div>
          <div className="audit-presets">
            <button type="button" className={activeAuditPreset === "today-logins" ? "active-preset" : ""} onClick={() => applyAuditPreset("today-logins")}>Today Logins</button>
            <button type="button" className={activeAuditPreset === "exports-week" ? "active-preset" : ""} onClick={() => applyAuditPreset("exports-week")}>Exports This Week</button>
            <button type="button" className={activeAuditPreset === "failed-logins" ? "active-preset" : ""} onClick={() => applyAuditPreset("failed-logins")}>Failed Logins</button>
          </div>
          <div className="audit-kpis">
            <span className="chip chip-success">Login Success: {auditCounts.loginSuccess}</span>
            <span className="chip chip-danger">Login Failed: {auditCounts.loginFailed}</span>
            <span className="chip chip-warning">Exports: {auditCounts.exports}</span>
            {activeAuditPreset && <span className="chip chip-muted">Preset: {activeAuditPreset.replaceAll("-", " ")}</span>}
          </div>
          <div className="audit-summary">
            <span className="chip chip-muted">{auditTotalElements} event(s)</span>
            <button type="button" className="link" onClick={() => loadAuditEvents()}>Refresh audit</button>
          </div>
          <div className="table-wrap mobile-hide">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Context</th>
                </tr>
              </thead>
              <tbody>
                {auditLoading && (
                  <tr>
                    <td colSpan={4} className="table-empty">Loading audit events...</td>
                  </tr>
                )}
                {!auditLoading && displayedAuditEvents.length === 0 && (
                  <tr>
                    <td colSpan={4} className="table-empty">No audit events for selected filters.</td>
                  </tr>
                )}
                {!auditLoading && displayedAuditEvents.map((event) => (
                  <tr key={event.id}>
                    <td>{new Date(event.createdAt).toLocaleString()}</td>
                    <td>{event.actor}</td>
                    <td><span className={toActionChipClass(event.action)}>{toActionLabel(event.action)}</span></td>
                    <td>{formatAuditDetails(event)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mobile-list">
            {auditLoading && (
              <div className="mobile-card muted">Loading audit events...</div>
            )}
            {!auditLoading && displayedAuditEvents.length === 0 && (
              <div className="mobile-card muted">No audit events for selected filters.</div>
            )}
            {!auditLoading && displayedAuditEvents.map((event) => (
              <article key={`mobile-audit-${event.id}`} className="mobile-card">
                <div className="mobile-card-head">
                  <strong>{toActionLabel(event.action)}</strong>
                  <span className={toActionChipClass(event.action)}>{event.actor}</span>
                </div>
                <p><strong>Time:</strong> {new Date(event.createdAt).toLocaleString()}</p>
                <p><strong>Context:</strong> {formatAuditDetails(event)}</p>
              </article>
            ))}
          </div>
          <div className="pager audit-pager">
            <button onClick={() => setAuditPage((p) => Math.max(1, p - 1))} disabled={auditPage === 1}>
              Previous
            </button>
            <span>Page {auditPage} of {auditTotalPages}</span>
            <button onClick={() => setAuditPage((p) => Math.min(auditTotalPages, p + 1))} disabled={auditPage >= auditTotalPages}>
              Next
            </button>
          </div>
        </article>
      )}
    </section>
  );
}
