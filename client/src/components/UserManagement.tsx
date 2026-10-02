import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  resetUserPassword,
} from "../api";
import type { AdminUser, Role } from "../types";

export const UserManagement: React.FC = () => {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");

  // Create User Modal state
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [createForm, setCreateForm] = useState({
    fullName: "",
    email: "",
    role: "REQUESTER" as Role,
    isActive: true,
    initialPassword: "",
  });
  const [createErrors, setCreateErrors] = useState<{ [key: string]: string }>({});
  const [createApiError, setCreateApiError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Edit User Modal state
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    role: "REQUESTER" as Role,
    isActive: true,
  });
  const [editErrors, setEditErrors] = useState<{ [key: string]: string }>({});
  const [editApiError, setEditApiError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Reset Password inside Edit Modal state
  const [newInitialPassword, setNewInitialPassword] = useState<string>("");
  const [resetPasswordError, setResetPasswordError] = useState<string | null>(null);
  const [resetPasswordSuccess, setResetPasswordSuccess] = useState<string | null>(null);
  const [isResettingPassword, setIsResettingPassword] = useState<boolean>(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUsers({
        search: searchTerm,
        role: roleFilter,
      });
      setUsers(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load user accounts";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Password policy validation helper
  const validatePasswordComplexity = (password: string) => {
    const rules = [
      { text: "At least 8 characters", valid: password.length >= 8 },
      { text: "At least 1 uppercase letter", valid: /[A-Z]/.test(password) },
      { text: "At least 1 lowercase letter", valid: /[a-z]/.test(password) },
      { text: "At least 1 number", valid: /[0-9]/.test(password) },
      { text: "At least 1 special character", valid: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password) },
    ];
    const isValid = rules.every((r) => r.valid);
    return { rules, isValid };
  };

  // Open Edit Modal
  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    setEditForm({
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    });
    setEditErrors({});
    setEditApiError(null);
    setNewInitialPassword("");
    setResetPasswordError(null);
    setResetPasswordSuccess(null);
  };

  // Close Edit Modal
  const closeEditModal = () => {
    setEditingUser(null);
    setEditErrors({});
    setEditApiError(null);
  };

  // Handle Create User Submit
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};

    const trimmedName = createForm.fullName.trim();
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
      errors.fullName = "Full name is required (2–100 characters).";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!createForm.email.trim() || !emailRegex.test(createForm.email.trim())) {
      errors.email = "A valid email address is required.";
    }

    const pwValidation = validatePasswordComplexity(createForm.initialPassword);
    if (!pwValidation.isValid) {
      errors.initialPassword = "Password must meet all complexity requirements.";
    }

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    setIsCreating(true);
    setCreateApiError(null);

    try {
      await createAdminUser({
        fullName: trimmedName,
        email: createForm.email.trim().toLowerCase(),
        role: createForm.role,
        isActive: createForm.isActive,
        initialPassword: createForm.initialPassword,
      });

      setShowCreateModal(false);
      setCreateForm({
        fullName: "",
        email: "",
        role: "REQUESTER",
        isActive: true,
        initialPassword: "",
      });
      await loadUsers();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create user";
      setCreateApiError(message);
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Edit User Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const errors: { [key: string]: string } = {};
    const trimmedName = editForm.fullName.trim();
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
      errors.fullName = "Full name is required (2–100 characters).";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!editForm.email.trim() || !emailRegex.test(editForm.email.trim())) {
      errors.email = "A valid email address is required.";
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    setIsUpdating(true);
    setEditApiError(null);

    try {
      await updateAdminUser(editingUser.id, {
        fullName: trimmedName,
        email: editForm.email.trim().toLowerCase(),
        role: editForm.role,
        isActive: editForm.isActive,
      });

      closeEditModal();
      await loadUsers();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update user";
      setEditApiError(message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Reset Password Submit
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const pwValidation = validatePasswordComplexity(newInitialPassword);
    if (!pwValidation.isValid) {
      setResetPasswordError("New password must meet all complexity requirements.");
      return;
    }

    setIsResettingPassword(true);
    setResetPasswordError(null);
    setResetPasswordSuccess(null);

    try {
      const res = await resetUserPassword(editingUser.id, newInitialPassword);
      setResetPasswordSuccess(res.message);
      setNewInitialPassword("");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to reset initial password";
      setResetPasswordError(message);
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Safety checks for editing user
  const isEditingSelf = editingUser ? editingUser.id === currentUser?.id : false;
  const activeAdminCount = users.filter(
    (u) => u.role === "ADMINISTRATOR" && u.isActive
  ).length;
  const isLastActiveAdmin = editingUser
    ? editingUser.role === "ADMINISTRATOR" && editingUser.isActive && activeAdminCount <= 1
    : false;

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case "ADMINISTRATOR":
        return <span className="badge bg-dark text-white px-2 py-1">Administrator</span>;
      case "IT_STAFF":
        return <span className="badge bg-primary text-white px-2 py-1">IT Staff</span>;
      case "REQUESTER":
        return <span className="badge bg-light text-secondary border px-2 py-1">Requester</span>;
      default:
        return <span className="badge bg-secondary">{role}</span>;
    }
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      {/* Page Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4 gap-2">
        <div>
          <span className="small text-muted text-uppercase fw-semibold">Administration</span>
          <h2 className="h4 fw-bold text-dark mb-0 d-flex align-items-center">
            User Accounts
            <span className="badge bg-light text-success border ms-2 small" style={{ fontSize: "0.8rem" }}>
              {users.length} {users.length === 1 ? "User" : "Users"}
            </span>
          </h2>
        </div>
        <button
          type="button"
          className="btn btn-zg-primary d-flex align-items-center gap-2"
          onClick={() => {
            setShowCreateModal(true);
            setCreateApiError(null);
            setCreateErrors({});
          }}
        >
          <span>+</span> Create User
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="zg-card p-3 mb-4 shadow-sm">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-8">
            <input
              type="text"
              className="form-control form-control-sm zg-input"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-4">
            <select
              className="form-select form-select-sm zg-input"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">All Roles</option>
              <option value="REQUESTER">Requester</option>
              <option value="IT_STAFF">IT Staff</option>
              <option value="ADMINISTRATOR">Administrator</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Users Table */}
      <div className="zg-card shadow-sm overflow-hidden mb-4">
        {loading ? (
          <div className="p-5 text-center">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading users...</span>
            </div>
            <p className="text-muted mt-2 mb-0 small">Fetching user accounts...</p>
          </div>
        ) : error ? (
          <div className="p-4 text-center">
            <p className="text-danger mb-2">⚠️ {error}</p>
            <button type="button" className="btn btn-sm btn-zg-outline" onClick={loadUsers}>
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="p-5 text-center text-muted fst-italic">
            No user accounts found matching your search and filter criteria.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "25%" }}>Full Name</th>
                  <th style={{ width: "30%" }}>Email Address</th>
                  <th style={{ width: "15%" }}>Role</th>
                  <th style={{ width: "15%" }}>Status</th>
                  <th style={{ width: "15%", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="fw-semibold text-dark">{u.fullName}</div>
                      {u.id === currentUser?.id && (
                        <span className="badge bg-light text-success border small" style={{ fontSize: "0.7rem" }}>
                          You
                        </span>
                      )}
                    </td>
                    <td className="text-secondary small">{u.email}</td>
                    <td>{getRoleBadge(u.role)}</td>
                    <td>
                      {u.isActive ? (
                        <span className="badge bg-success-subtle text-success border border-success px-2 py-1">
                          Active
                        </span>
                      ) : (
                        <span className="badge bg-secondary-subtle text-muted border px-2 py-1">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-zg-outline px-3"
                        onClick={() => openEditModal(u)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Create User Modal */}
      {/* ------------------------------------------------------------------ */}
      {showCreateModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold text-dark">Create New User</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowCreateModal(false)}
                  disabled={isCreating}
                />
              </div>

              <form onSubmit={handleCreateSubmit}>
                <div className="modal-body py-3">
                  {createApiError && (
                    <div className="alert alert-danger py-2 px-3 small mb-3">{createApiError}</div>
                  )}

                  {/* Full Name */}
                  <div className="mb-3">
                    <label htmlFor="create-fullName" className="zg-label">
                      Full Name <span className="zg-required">*</span>
                    </label>
                    <input
                      id="create-fullName"
                      type="text"
                      className={`form-control zg-input ${createErrors.fullName ? "is-invalid" : ""}`}
                      placeholder="e.g. Kevin Patel"
                      value={createForm.fullName}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      disabled={isCreating}
                    />
                    {createErrors.fullName && (
                      <div className="zg-error-feedback">{createErrors.fullName}</div>
                    )}
                  </div>

                  {/* Email Address */}
                  <div className="mb-3">
                    <label htmlFor="create-email" className="zg-label">
                      Email Address <span className="zg-required">*</span>
                    </label>
                    <input
                      id="create-email"
                      type="email"
                      className={`form-control zg-input ${createErrors.email ? "is-invalid" : ""}`}
                      placeholder="user@toktickit.com"
                      value={createForm.email}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      disabled={isCreating}
                    />
                    {createErrors.email && (
                      <div className="zg-error-feedback">{createErrors.email}</div>
                    )}
                  </div>

                  {/* Role */}
                  <div className="mb-3">
                    <label htmlFor="create-role" className="zg-label">
                      Role <span className="zg-required">*</span>
                    </label>
                    <select
                      id="create-role"
                      className="form-select zg-input"
                      value={createForm.role}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, role: e.target.value as Role }))
                      }
                      disabled={isCreating}
                    >
                      <option value="REQUESTER">Requester</option>
                      <option value="IT_STAFF">IT Staff</option>
                      <option value="ADMINISTRATOR">Administrator</option>
                    </select>
                  </div>

                  {/* Active Toggle */}
                  <div className="form-check form-switch mb-3">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="create-isActive"
                      checked={createForm.isActive}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                      disabled={isCreating}
                    />
                    <label className="form-check-label small fw-semibold" htmlFor="create-isActive">
                      Account Active
                    </label>
                  </div>

                  {/* Initial Password */}
                  <div className="mb-2">
                    <label htmlFor="create-password" className="zg-label">
                      Initial Password <span className="zg-required">*</span>
                    </label>
                    <input
                      id="create-password"
                      type="password"
                      className={`form-control zg-input ${createErrors.initialPassword ? "is-invalid" : ""}`}
                      placeholder="Enter temporary initial password"
                      value={createForm.initialPassword}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, initialPassword: e.target.value }))
                      }
                      disabled={isCreating}
                    />
                    {createErrors.initialPassword && (
                      <div className="zg-error-feedback">{createErrors.initialPassword}</div>
                    )}
                    <div className="small text-muted mt-1 fst-italic">
                      User will be prompted to choose a new password upon first login.
                    </div>
                  </div>

                  {/* Password rules checklist */}
                  <div className="p-2 border rounded bg-light mt-2">
                    <div className="small fw-semibold text-muted mb-1">Password Requirements:</div>
                    <ul className="list-unstyled mb-0 small" style={{ fontSize: "0.75rem" }}>
                      {validatePasswordComplexity(createForm.initialPassword).rules.map((r, i) => (
                        <li key={i} className={r.valid ? "text-success" : "text-muted"}>
                          {r.valid ? "✓ " : "• "} {r.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-zg-outline"
                    onClick={() => setShowCreateModal(false)}
                    disabled={isCreating}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-zg-primary px-3"
                    disabled={isCreating}
                  >
                    {isCreating ? "Creating..." : "Create User"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Edit User Modal */}
      {/* ------------------------------------------------------------------ */}
      {editingUser && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered" role="document">
            <div className="modal-content shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold text-dark">
                  Edit User: {editingUser.fullName}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={closeEditModal}
                  disabled={isUpdating || isResettingPassword}
                />
              </div>

              <div className="modal-body py-3">
                {editApiError && (
                  <div className="alert alert-danger py-2 px-3 small mb-3">{editApiError}</div>
                )}

                <form onSubmit={handleEditSubmit} className="mb-4 pb-3 border-bottom">
                  {/* Full Name */}
                  <div className="mb-3">
                    <label htmlFor="edit-fullName" className="zg-label">
                      Full Name <span className="zg-required">*</span>
                    </label>
                    <input
                      id="edit-fullName"
                      type="text"
                      className={`form-control zg-input ${editErrors.fullName ? "is-invalid" : ""}`}
                      value={editForm.fullName}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      disabled={isUpdating}
                    />
                    {editErrors.fullName && (
                      <div className="zg-error-feedback">{editErrors.fullName}</div>
                    )}
                  </div>

                  {/* Email Address */}
                  <div className="mb-3">
                    <label htmlFor="edit-email" className="zg-label">
                      Email Address <span className="zg-required">*</span>
                    </label>
                    <input
                      id="edit-email"
                      type="email"
                      className={`form-control zg-input ${editErrors.email ? "is-invalid" : ""}`}
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      disabled={isUpdating}
                    />
                    {editErrors.email && (
                      <div className="zg-error-feedback">{editErrors.email}</div>
                    )}
                  </div>

                  {/* Role */}
                  <div className="mb-3">
                    <label htmlFor="edit-role" className="zg-label">
                      Role <span className="zg-required">*</span>
                    </label>
                    <select
                      id="edit-role"
                      className="form-select zg-input"
                      value={editForm.role}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, role: e.target.value as Role }))
                      }
                      disabled={isUpdating || isLastActiveAdmin}
                    >
                      <option value="REQUESTER">Requester</option>
                      <option value="IT_STAFF">IT Staff</option>
                      <option value="ADMINISTRATOR">Administrator</option>
                    </select>
                    {isLastActiveAdmin && (
                      <div className="small text-muted mt-1 fst-italic">
                        Cannot demote the last active Administrator.
                      </div>
                    )}
                  </div>

                  {/* Active Toggle with Safety Guards */}
                  <div className="form-check form-switch mb-3">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="edit-isActive"
                      checked={editForm.isActive}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                      disabled={isUpdating || isEditingSelf || isLastActiveAdmin}
                    />
                    <label className="form-check-label small fw-semibold" htmlFor="edit-isActive">
                      Account Active
                    </label>
                    {isEditingSelf && (
                      <div className="small text-danger mt-1 fst-italic">
                        You cannot deactivate your own account.
                      </div>
                    )}
                    {isLastActiveAdmin && !isEditingSelf && (
                      <div className="small text-danger mt-1 fst-italic">
                        Cannot deactivate the last active Administrator.
                      </div>
                    )}
                  </div>

                  <div className="d-flex justify-content-end">
                    <button
                      type="submit"
                      className="btn btn-zg-primary btn-sm px-3"
                      disabled={isUpdating}
                    >
                      {isUpdating ? "Saving..." : "Save User Changes"}
                    </button>
                  </div>
                </form>

                {/* Reset Initial Password Sub-Section */}
                <div>
                  <h6 className="fw-bold text-dark mb-1">Reset Initial Password</h6>
                  <p className="small text-muted mb-2">
                    Forces the user to change their password on their next login.
                  </p>

                  {resetPasswordSuccess && (
                    <div className="alert alert-success py-2 px-3 small mb-2">
                      ✓ {resetPasswordSuccess}
                    </div>
                  )}

                  {resetPasswordError && (
                    <div className="alert alert-danger py-2 px-3 small mb-2">
                      {resetPasswordError}
                    </div>
                  )}

                  <form onSubmit={handleResetPasswordSubmit}>
                    <div className="input-group input-group-sm mb-2">
                      <input
                        type="password"
                        className="form-control zg-input"
                        placeholder="Enter new initial password"
                        value={newInitialPassword}
                        onChange={(e) => setNewInitialPassword(e.target.value)}
                        disabled={isResettingPassword}
                      />
                      <button
                        type="submit"
                        className="btn btn-outline-secondary"
                        disabled={isResettingPassword || !newInitialPassword.trim()}
                      >
                        {isResettingPassword ? "Setting..." : "Set New Initial Password"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-zg-outline btn-sm"
                  onClick={closeEditModal}
                  disabled={isUpdating || isResettingPassword}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
