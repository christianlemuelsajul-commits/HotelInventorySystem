import { useEffect, useState } from "react";
import { api } from "../../services";

export function SettingsPage({ theme, onToggleTheme, user, isAdmin, onNotify }) {
  const role = user?.role?.replace("ROLE_", "") || "USER";
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    username: "",
    password: "",
    role: "ROLE_USER"
  });
  const [createUserError, setCreateUserError] = useState("");
  const [createUserLoading, setCreateUserLoading] = useState(false);

  useEffect(() => {
    if (!showCreateUserModal) {
      return;
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setShowCreateUserModal(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCreateUserModal]);

  function resetCreateUserState() {
    setCreateUserForm({
      username: "",
      password: "",
      role: "ROLE_USER"
    });
    setCreateUserError("");
  }

  function openCreateUserModal() {
    resetCreateUserState();
    setShowCreateUserModal(true);
  }

  function closeCreateUserModal() {
    if (createUserLoading) {
      return;
    }
    setShowCreateUserModal(false);
  }

  async function handleCreateUserSubmit(event) {
    event.preventDefault();
    const username = createUserForm.username.trim();
    const password = createUserForm.password;
    if (!/^[a-zA-Z0-9_.-]{3,80}$/.test(username)) {
      setCreateUserError("Username must be 3-80 characters and only use letters, numbers, ., _, or -.");
      return;
    }
    if (password.length < 6) {
      setCreateUserError("Password must be at least 6 characters.");
      return;
    }
    setCreateUserLoading(true);
    setCreateUserError("");
    try {
      const created = await api.createUserByAdmin({
        username,
        password,
        role: createUserForm.role
      });
      setShowCreateUserModal(false);
      if (onNotify) {
        onNotify(`Account created: ${created.username} (${created.role.replace("ROLE_", "")})`, "success");
      }
    } catch (error) {
      setCreateUserError(error.message || "Could not create account.");
    } finally {
      setCreateUserLoading(false);
    }
  }

  return (
    <section className="grid one">
      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Preferences</p>
            <h2>Display Settings</h2>
            <p>Choose display options that keep the workspace clear and comfortable.</p>
          </div>
          <span className="chip chip-muted">{theme === "dark" ? "Dark mode" : "Light mode"}</span>
        </div>
        <div className="settings-row">
          <div>
            <strong>Theme preference</strong>
            <p className="subtitle">Your selection is persisted locally for subsequent sessions on this device.</p>
          </div>
          <button type="button" onClick={onToggleTheme}>
            Use {theme === "dark" ? "Light" : "Dark"} mode
          </button>
        </div>
      </article>

      <article className="card">
        <div className="section-head">
          <div>
            <p className="section-kicker">Security</p>
            <h2>Session and Access Guidance</h2>
            <p>Simple controls to protect account access and export usage.</p>
          </div>
          <span className="chip chip-warning">{role}</span>
        </div>
        <ul className="calm-list">
          <li>Sign out when stepping away from shared workstations.</li>
          <li>Use strong, unique passwords and avoid credential reuse.</li>
          <li>Review export activity in Reports before any external distribution.</li>
          <li>Coordinate credential rotation through your operations runbook.</li>
        </ul>
        {isAdmin && (
          <div className="settings-row settings-admin-row">
            <div>
              <strong>Account management</strong>
              <p className="subtitle">Create login accounts for staff members directly from this workspace.</p>
            </div>
            <button type="button" onClick={openCreateUserModal}>Add User Account</button>
          </div>
        )}
      </article>
      {isAdmin && showCreateUserModal && (
        <section className="modal-overlay" onClick={closeCreateUserModal} role="presentation">
          <article
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label="Create user account"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-head modal-head">
              <div>
                <p className="section-kicker">Admin Only</p>
                <h2>Create User Account</h2>
                <p>Add a new system login and assign the access level.</p>
              </div>
              <span className="chip chip-danger">Admin Only</span>
            </div>
            <form className="form" onSubmit={handleCreateUserSubmit}>
              <input
                placeholder="Username"
                autoComplete="off"
                value={createUserForm.username}
                onChange={(e) => setCreateUserForm((prev) => ({ ...prev, username: e.target.value }))}
                minLength={3}
                maxLength={80}
                disabled={createUserLoading}
                required
              />
              <input
                type="password"
                placeholder="Temporary password"
                autoComplete="new-password"
                value={createUserForm.password}
                onChange={(e) => setCreateUserForm((prev) => ({ ...prev, password: e.target.value }))}
                minLength={6}
                maxLength={120}
                disabled={createUserLoading}
                required
              />
              <select
                value={createUserForm.role}
                onChange={(e) => setCreateUserForm((prev) => ({ ...prev, role: e.target.value }))}
                disabled={createUserLoading}
              >
                <option value="ROLE_USER">Standard User</option>
                <option value="ROLE_ADMIN">Administrator</option>
              </select>
              {createUserError && <p className="form-error">{createUserError}</p>}
              <div className="modal-actions">
                <button type="button" className="link" onClick={closeCreateUserModal} disabled={createUserLoading}>Cancel</button>
                <button type="submit" disabled={createUserLoading}>
                  {createUserLoading ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </article>
        </section>
      )}
    </section>
  );
}
