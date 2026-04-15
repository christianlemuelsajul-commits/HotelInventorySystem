import { useEffect, useState } from "react";

export function AppHeader({ loading, onRefresh, pages, activePage, onChangePage, stats, user, onLogout, theme, onToggleTheme }) {
  const pageMeta = {
    overview: { icon: "OV", label: "Overview" },
    inventory: { icon: "IN", label: "Inventory" },
    reports: { icon: "RP", label: "Reports" },
    settings: { icon: "ST", label: "Settings" },
    help: { icon: "HP", label: "Help" }
  };
  const [now, setNow] = useState(new Date());
  const [isMobileNav, setIsMobileNav] = useState(() => window.innerWidth <= 980);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function onResize() {
      const mobile = window.innerWidth <= 980;
      setIsMobileNav(mobile);
      if (!mobile) {
        setMobileNavOpen(false);
      }
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const dateText = now.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const timeText = now.toLocaleTimeString();

  return (
    <section className="layout-top">
      <aside
        id="app-side-navigation"
        className={mobileNavOpen ? "right-nav mobile-open" : "right-nav"}
      >
        <div className="brand-block">
          <div className="brand-logo">
            <span className="brand-cube">IQ</span>
          </div>
          <div>
            <p className="brand-name">Inventory System</p>
            <p className="brand-sub">Operations Workspace</p>
          </div>
        </div>
        <div className="profile-mini">
          <strong>{user.username}</strong>
          <span>{user.role.replace("ROLE_", "")}</span>
        </div>
        <h3>Navigation</h3>
        <nav className="tabs tabs-vertical">
          {pages.map((page) => (
            <button
              key={page}
              className={activePage === page ? "tab nav-tab active" : "tab nav-tab"}
              onClick={() => {
                onChangePage(page);
                if (isMobileNav) {
                  setMobileNavOpen(false);
                }
              }}
            >
              <span className="tab-icon">{pageMeta[page]?.icon || page.slice(0, 2).toUpperCase()}</span>
              {pageMeta[page]?.label || (page[0].toUpperCase() + page.slice(1))}
            </button>
          ))}
        </nav>

        <div className="side-stats">
          <div className="side-stat">
            <span>Stock Units</span>
            <strong>{stats.stockUnits}</strong>
          </div>
          <div className="side-stat">
            <span>Inventory Value</span>
            <strong>{stats.inventoryValue}</strong>
          </div>
          <div className="side-stat">
            <span>Items</span>
            <strong>{stats.totalItems}</strong>
          </div>
          <div className="side-stat">
            <span>Low Stock</span>
            <strong>{stats.lowStock}</strong>
          </div>
        </div>
      </aside>

      <header className="header">
        <div>
          <p className="kicker">Operations Control Center</p>
          <h1>{pageMeta[activePage]?.label || "Overview"}</h1>
          <p className="subtitle">A structured environment for inventory governance, reporting, and operational oversight.</p>
        </div>
        <div className="toolbar">
          {isMobileNav && (
            <button
              type="button"
              className="mobile-nav-toggle"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-controls="app-side-navigation"
            >
              {mobileNavOpen ? "Close Menu" : "Menu"}
            </button>
          )}
          <div className="live-datetime">
            <span>{dateText}</span>
            <strong>{timeText}</strong>
          </div>
          {!isMobileNav && (
            <button type="button" onClick={onToggleTheme}>
              Theme: {theme === "dark" ? "Dark" : "Light"}
            </button>
          )}
          {!isMobileNav && <span className="chip chip-muted">{user.username}</span>}
          <button onClick={onRefresh} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <button className="danger" onClick={onLogout}>Logout</button>
        </div>
      </header>
      {isMobileNav && mobileNavOpen && (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
    </section>
  );
}
