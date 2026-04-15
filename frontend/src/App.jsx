import { AppHeader } from "./layout/AppHeader";
import { DashboardTab } from "./features/dashboard/DashboardTab";
import { LoginPage } from "./features/auth/LoginPage";
import { InventoryTab } from "./features/inventory/InventoryTab";
import { ReportsTab } from "./features/reports/ReportsTab";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { useDashboardData } from "./hooks/useDashboardData";
import { SettingsPage } from "./features/settings/SettingsPage";
import { HelpPage } from "./features/help/HelpPage";

export default function App() {
  const { isAuthenticated, isAdmin, user, authError, authLoading, loginLockUntil, login, logout } = useAuth();
  const [activePage, setActivePage] = useState("overview");
  const [toasts, setToasts] = useState([]);
  const [lastLowStockAlertKey, setLastLowStockAlertKey] = useState("");
  const [theme, setTheme] = useState("light");
  const [focusLowStockSignal, setFocusLowStockSignal] = useState(0);
  const [isSmallMobile, setIsSmallMobile] = useState(() => window.innerWidth <= 560);
  const [dismissedError, setDismissedError] = useState("");
  const [showOnboardingHint, setShowOnboardingHint] = useState(false);
  const pages = useMemo(() => ["overview", "inventory", "reports", "settings", "help"], []);
  const notify = (message, type = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 2800);
  };
  const {
    items,
    lowStock,
    summary,
    transactions,
    selectedItem,
    setSelectedItemId,
    itemForm,
    setItemForm,
    txForm,
    setTxForm,
    error,
    loading,
    loadDashboard,
    handleCreateItem,
    handleUpdateItem,
    handleDeleteItem,
    handleCreateTransaction,
    handleUploadImage,
    handleMergeCategory
  } = useDashboardData(isAuthenticated, notify);

  useEffect(() => {
    if (!pages.includes(activePage)) {
      setActivePage("overview");
    }
  }, [pages, activePage]);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("inventory-theme");
    if (storedTheme === "light" || storedTheme === "dark") {
      setTheme(storedTheme);
      return;
    }
    const systemPrefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(systemPrefersDark ? "dark" : "light");
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("inventory-theme", theme);
  }, [theme]);

  useEffect(() => {
    function onResize() {
      setIsSmallMobile(window.innerWidth <= 560);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !lowStock?.length) {
      return;
    }
    const ids = lowStock.map((item) => item.id).sort((a, b) => Number(a) - Number(b)).join(",");
    const alertKey = `${lowStock.length}:${ids}`;
    if (alertKey === lastLowStockAlertKey) {
      return;
    }
    notify(`${lowStock.length} item(s) are currently low on stock.`, "warning");
    setLastLowStockAlertKey(alertKey);
  }, [isAuthenticated, lowStock, lastLowStockAlertKey]);

  useEffect(() => {
    if (!error) {
      setDismissedError("");
    }
  }, [error]);

  useEffect(() => {
    if (!isAuthenticated) {
      setShowOnboardingHint(false);
      return;
    }
    const dismissed = window.localStorage.getItem("inventory_onboarding_hint_dismissed");
    setShowOnboardingHint(dismissed !== "true");
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLogin={login}
        loading={authLoading}
        error={authError}
        loginLockUntil={loginLockUntil}
      />
    );
  }

  return (
    <main className="page">
      <AppHeader
        loading={loading}
        onRefresh={loadDashboard}
        pages={pages}
        activePage={activePage}
        onChangePage={setActivePage}
        user={user}
        onLogout={logout}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
        stats={{
          stockUnits: summary?.totalQuantityOnHand ?? 0,
          inventoryValue: summary?.totalInventoryValue ?? 0,
          totalItems: summary?.totalItems ?? 0,
          lowStock: summary?.lowStockItems ?? 0
        }}
      />

      <section className="content-shell">
        <div
          className={isSmallMobile ? "content-pane mobile-page-transition" : "content-pane"}
          key={isSmallMobile ? activePage : "content-desktop"}
        >
          {showOnboardingHint && (
            <section className="onboarding-hint" aria-live="polite">
              <div>
                <strong>Quick start</strong>
                <p>
                  Start in <strong>Inventory</strong> to confirm stock, then open <strong>Reports</strong> to export low-stock data.
                </p>
              </div>
              <button
                type="button"
                className="link"
                onClick={() => {
                  window.localStorage.setItem("inventory_onboarding_hint_dismissed", "true");
                  setShowOnboardingHint(false);
                }}
              >
                Dismiss tip
              </button>
            </section>
          )}
          {error && dismissedError !== error && (
            <section className="error-banner" role="alert" aria-live="assertive">
              <div>
                <strong>Action needed</strong>
                <p>{error}</p>
              </div>
              <div className="error-banner-actions">
                <button type="button" onClick={() => loadDashboard()}>
                  Retry load
                </button>
                <button type="button" className="link" onClick={() => setDismissedError(error)}>
                  Dismiss message
                </button>
              </div>
            </section>
          )}
          {loading && !summary && items.length === 0 && (
            <article className="card loading-card">
              <h2>Loading your workspace...</h2>
              <p className="subtitle">Preparing inventory, reports, and dashboard metrics.</p>
            </article>
          )}

          {activePage === "overview" && (!loading || summary || items.length > 0) && (
            <DashboardTab summary={summary} lowStock={lowStock} />
          )}

          {activePage === "inventory" && (!loading || summary || items.length > 0) && (
            <InventoryTab
              itemForm={itemForm}
              setItemForm={setItemForm}
              items={items}
              onCreateItem={handleCreateItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              setSelectedItemId={setSelectedItemId}
              txForm={txForm}
              setTxForm={setTxForm}
              onCreateTransaction={handleCreateTransaction}
              onUploadImage={handleUploadImage}
              onMergeCategory={handleMergeCategory}
              selectedItem={selectedItem}
              transactions={transactions}
              canManage={isAdmin}
            />
          )}

          {activePage === "reports" && (!loading || summary || items.length > 0) && (
            <ReportsTab
              summary={summary}
              lowStock={lowStock}
              user={user}
              isAdmin={isAdmin}
              focusLowStockSignal={focusLowStockSignal}
            />
          )}

          {activePage === "settings" && (
            <SettingsPage
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
              user={user}
              isAdmin={isAdmin}
              onNotify={notify}
            />
          )}

          {activePage === "help" && <HelpPage user={user} isAdmin={isAdmin} />}
        </div>
      </section>
      <section className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={
              toast.type === "error"
                ? "toast toast-error"
                : toast.type === "warning"
                  ? "toast toast-warning"
                  : "toast toast-success"
            }
          >
            {toast.message}
          </div>
        ))}
      </section>
      {isAuthenticated && (
        <button
          type="button"
          className={isSmallMobile ? "low-stock-indicator mobile-hidden" : "low-stock-indicator"}
          aria-live="polite"
          onClick={() => {
            setActivePage("reports");
            setFocusLowStockSignal((prev) => prev + 1);
          }}
        >
          <strong>Low Stock</strong>
          <span>{lowStock?.length ?? 0} item(s)</span>
        </button>
      )}
      {isAuthenticated && isSmallMobile && (
        <nav className="mobile-action-bar" aria-label="Mobile quick actions">
          <button
            type="button"
            className={activePage === "inventory" ? "mobile-action-btn active" : "mobile-action-btn"}
            onClick={() => setActivePage("inventory")}
            aria-current={activePage === "inventory" ? "page" : undefined}
          >
            Inventory
          </button>
          <button
            type="button"
            className={activePage === "reports" ? "mobile-action-btn active" : "mobile-action-btn"}
            onClick={() => {
              setActivePage("reports");
              setFocusLowStockSignal((prev) => prev + 1);
            }}
            aria-current={activePage === "reports" ? "page" : undefined}
          >
            Low Stock ({lowStock?.length ?? 0})
          </button>
          <button
            type="button"
            className="mobile-action-btn"
            onClick={loadDashboard}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </nav>
      )}
    </main>
  );
}
