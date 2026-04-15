export function HelpPage({ user, isAdmin }) {
  const role = user?.role?.replace("ROLE_", "") || "USER";

  return (
    <section className="grid one">
      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Quick Guide</p>
            <h2>Workspace Operating Guide</h2>
            <p>Simple page-by-page guide for daily tasks.</p>
          </div>
          <span className="chip chip-muted">{role}</span>
        </div>
        <ul className="calm-list">
          <li><strong>Overview:</strong> review stock health and replenishment priorities.</li>
          <li><strong>Inventory:</strong> search catalog records and validate movement history.</li>
          <li><strong>Reports:</strong> export low-stock views for planning and fulfillment workflows.</li>
          <li><strong>Settings:</strong> manage presentation preferences and session practices.</li>
        </ul>
      </article>

      {isAdmin && (
        <article className="card">
          <div className="section-head">
            <div>
              <p className="section-kicker">Admin Notes</p>
              <h2>Audit and Export Oversight</h2>
            <p>Use Reports to monitor authentication and export activity.</p>
            </div>
            <span className="chip chip-danger">Admin only</span>
          </div>
          <ul className="calm-list">
            <li>Apply filters by event type, user, and date range for focused review.</li>
            <li>Investigate failed-login spikes before high-volume export periods.</li>
            <li>Refresh the audit table after exports to confirm event registration.</li>
          </ul>
        </article>
      )}
    </section>
  );
}
