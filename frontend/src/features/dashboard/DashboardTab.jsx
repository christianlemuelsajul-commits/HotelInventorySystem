export function DashboardTab({ summary, lowStock }) {
  const lowStockRate = summary?.totalItems ? Math.round((summary.lowStockItems / summary.totalItems) * 100) : 0;
  const moneyFormatter = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  return (
    <section className="grid two">
      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Overview</p>
            <h2>Inventory Snapshot</h2>
            <p>Stock health with priority numbers first.</p>
          </div>
          <span className="chip chip-muted">Overview</span>
        </div>
        <div className="stats">
          <div className="stat">
            <span>Total SKUs</span>
            <strong>{summary?.totalItems ?? 0}</strong>
          </div>
          <div className="stat">
            <span>Total Units</span>
            <strong>{summary?.totalQuantityOnHand ?? 0}</strong>
          </div>
          <div className="stat">
            <span>Inventory Value</span>
            <strong>{moneyFormatter.format(summary?.totalInventoryValue ?? 0)}</strong>
          </div>
          <div className="stat">
            <span>Low Stock</span>
            <strong>{summary?.lowStockItems ?? 0}</strong>
          </div>
        </div>
        <div className="kpi-strip">
          <div className="kpi-label">
            <span>Low-stock ratio</span>
            <strong>{lowStockRate}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${lowStockRate}%` }} />
          </div>
        </div>
      </article>
      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Action Needed</p>
            <h2>Priority Replenishment</h2>
            <p>Items below par level that need attention first.</p>
          </div>
          <span className="chip chip-warning">{lowStock.length} items</span>
        </div>
        <div className="table-wrap mobile-hide">
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Item</th>
                <th>On Hand</th>
                <th>Par Level</th>
              </tr>
            </thead>
            <tbody>
              {lowStock.length === 0 && (
                <tr>
                  <td colSpan={4} className="table-empty">No low-stock items right now. You are in a safe range.</td>
                </tr>
              )}
              {lowStock.map((item) => (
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
          {lowStock.length === 0 && (
            <div className="mobile-card muted">No low-stock items right now. You are in a safe range.</div>
          )}
          {lowStock.map((item) => (
            <article key={`mobile-dashboard-low-${item.id}`} className="mobile-card">
              <div className="mobile-card-head">
                <strong>{item.name}</strong>
                <span className="chip chip-warning">Qty {item.quantityOnHand}</span>
              </div>
              <p><strong>SKU:</strong> {item.sku}</p>
              <p><strong>Par Level:</strong> {item.reorderLevel}</p>
            </article>
          ))}
        </div>
      </article>
    </section>
  );
}
