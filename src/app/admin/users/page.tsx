"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { useRole } from "@/context/RoleContext";
import { useAuth } from "@/context/AuthContext";
import {
  getAllUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser,
  type AppUser,
} from "@/lib/user-management";
import {
  logUserCreated,
  logUserStatusChange,
  logRoleChange,
} from "@/lib/audit-log";
import { getAllVenues } from "@/lib/venues";
import { Role } from "@/context/RoleContext";
import { Plus, X, Edit2 } from "lucide-react";
import { useRouter } from "next/navigation";

const roleLabels: Record<Role, string> = {
  manager: "Manager",
  ops: "Operations",
  venue: "Venue Partner",
};

export default function AdminUsersPage() {
  const { role } = useRole();
  const { currentUser } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "ops" as Role,
    allowedVenueIds: [] as string[],
  });
  const [error, setError] = useState("");
  const [venues] = useState(getAllVenues());
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<AppUser | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    setUsers(getAllUsers());
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      if (editingUser) {
        // Update existing user
        updateUser(editingUser.id, {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          allowedVenueIds: formData.role === "venue" ? formData.allowedVenueIds : undefined,
        });
        setShowAddModal(false);
        setEditingUser(null);
        setFormData({ name: "", email: "", password: "", role: "ops", allowedVenueIds: [] });
      } else {
        // Create new user
        const newUser = createUser(
          formData.name,
          formData.email,
          formData.password,
          formData.role,
          formData.role === "venue" ? formData.allowedVenueIds : undefined
        );

        if (currentUser) {
          logUserCreated(currentUser.email, newUser.email, newUser.name);
        }

        setShowAddModal(false);
        setFormData({ name: "", email: "", password: "", role: "ops", allowedVenueIds: [] });
      }
      loadUsers();
    } catch (err: any) {
      setError(err.message || "Failed to save user");
    }
  };

  const handleToggleStatus = (user: AppUser) => {
    try {
      const updated = toggleUserStatus(user.id);
      if (currentUser) {
        logUserStatusChange(
          currentUser.email,
          user.email,
          updated.status
        );
      }
      loadUsers();
    } catch (err: any) {
      setError(err.message || "Failed to update user status");
    }
  };

  const handleDeleteUser = (user: AppUser) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = () => {
    if (!userToDelete) return;
    deleteUser(userToDelete.id);
    const deletingCurrent = currentUser && currentUser.email.toLowerCase() === userToDelete.email.toLowerCase();
    setShowDeleteModal(false);
    setUserToDelete(null);
    loadUsers();
    if (deletingCurrent) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("user_data");
      window.dispatchEvent(new Event("userDataChanged"));
      router.push("/login");
    }
  };

  const handleUpdateRole = (user: AppUser, newRole: Role) => {
    const isPrimaryAdmin = user.email.toLowerCase() === "selcuk@genericmusic.net";
    if (isPrimaryAdmin) return; // lock primary admin role
    if (user.role === newRole) return;

    try {
      const oldRole = user.role;
      updateUser(user.id, { 
        role: newRole,
        // Clear venue assignments if changing from venue to another role
        allowedVenueIds: newRole === "venue" ? (user.allowedVenueIds || []) : undefined
      });
      if (currentUser) {
        logRoleChange(
          currentUser.email,
          user.email,
          oldRole,
          newRole
        );
      }
      loadUsers();
    } catch (err: any) {
      setError(err.message || "Failed to update user role");
    }
  };

  const handleUpdateVenueAssignments = (user: AppUser, venueIds: string[]) => {
    try {
      updateUser(user.id, { allowedVenueIds: venueIds });
      loadUsers();
    } catch (err: any) {
      setError(err.message || "Failed to update venue assignments");
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleString();
  };

  // Redirect if not manager
  if (role !== "manager") {
    return null;
  }

  return (
    <AppShell title="Admin - Users">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-1 sm:px-2">
        {error && (
          <div className="rounded-lg border border-red-800/50 bg-red-900/20 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-100">User Management</h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-200"
          >
            <Plus className="h-4 w-4" />
            Add User
          </button>
        </div>

        <div className="rounded-xl border border-slate-800/70 bg-slate-900/60">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-800/70 bg-slate-900/80">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Assigned Venues
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Last Login
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {users.map((user) => {
                  const isPrimaryAdmin = user.email.toLowerCase() === "selcuk@genericmusic.net";
                  return (
                  <tr key={user.id} className="hover:bg-slate-900/40">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-200">
                      <div className="flex items-center gap-2">
                        <span>{user.name}</span>
                        {isPrimaryAdmin && (
                          <span className="rounded-full bg-blue-900/40 px-2 py-0.5 text-[11px] font-semibold text-blue-200">
                            Primary admin
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                      {user.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={user.role}
                        disabled={isPrimaryAdmin}
                        onChange={(e) =>
                          handleUpdateRole(user, e.target.value as Role)
                        }
                        className="rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-1.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700 disabled:opacity-60"
                        title={
                          isPrimaryAdmin
                            ? "Primary admin role is locked"
                            : undefined
                        }
                      >
                        <option value="manager">
                          {isPrimaryAdmin
                            ? "Primary admin (locked)"
                            : "Manager"}
                        </option>
                        <option value="ops">Operations</option>
                        <option value="venue">Venue Partner</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {user.role === "venue" ? (
                        <div className="space-y-2">
                          {user.allowedVenueIds && user.allowedVenueIds.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {user.allowedVenueIds.map((venueId) => {
                                const venue = venues.find((v) => v.id === venueId);
                                return venue ? (
                                  <span
                                    key={venueId}
                                    className="inline-flex rounded-full bg-slate-800/50 px-2 py-0.5 text-xs text-slate-300"
                                  >
                                    {venue.name}
                                  </span>
                                ) : null;
                              })}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">No venues assigned</span>
                          )}
                          <button
                            onClick={() => {
                              setEditingUser(user);
                              setFormData({
                                name: user.name,
                                email: user.email,
                                password: "",
                                role: user.role,
                                allowedVenueIds: user.allowedVenueIds || [],
                              });
                              setShowAddModal(true);
                            }}
                            className="text-xs text-blue-400 hover:text-blue-300"
                          >
                            Edit Venues
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          user.status === "active"
                            ? "bg-green-900/30 text-green-300"
                            : "bg-red-900/30 text-red-300"
                        }`}
                      >
                        {user.status === "active" ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                      {formatDate(user.lastLogin)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => handleToggleStatus(user)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            user.status === "active"
                              ? "bg-red-900/20 text-red-300 hover:bg-red-900/30"
                              : "bg-green-900/20 text-green-300 hover:bg-green-900/30"
                          }`}
                        >
                          {user.status === "active" ? "Disable" : "Enable"}
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user)}
                          disabled={isPrimaryAdmin}
                          className="rounded-lg border border-red-800/70 bg-red-900/30 px-3 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-900/40 disabled:cursor-not-allowed disabled:opacity-50"
                          title={isPrimaryAdmin ? "Primary admin cannot be deleted" : "Delete user"}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add User Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-xl border border-slate-800/70 bg-slate-900/90 p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-100">Add New User</h2>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setFormData({ name: "", email: "", password: "", role: "ops", allowedVenueIds: [] });
                    setError("");
                  }}
                  className="text-slate-400 hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleAddUser} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Password
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required={!editingUser}
                    minLength={6}
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                    placeholder={editingUser ? "Leave blank to keep current password" : ""}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value as Role, allowedVenueIds: e.target.value === "venue" ? formData.allowedVenueIds : [] })
                    }
                    className="w-full rounded-lg border border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-sm text-slate-100 focus:border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-700"
                  >
                    <option value="manager">Manager</option>
                    <option value="ops">Operations</option>
                    <option value="venue">Venue Partner</option>
                  </select>
                </div>

                {formData.role === "venue" && (
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Assigned Venues
                    </label>
                    <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-800/70 bg-slate-950/50 p-3">
                      {venues.map((venue) => (
                        <label
                          key={venue.id}
                          className="flex items-center gap-2 text-sm text-slate-200"
                        >
                          <input
                            type="checkbox"
                            checked={formData.allowedVenueIds.includes(venue.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  allowedVenueIds: [...formData.allowedVenueIds, venue.id],
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  allowedVenueIds: formData.allowedVenueIds.filter(
                                    (id) => id !== venue.id
                                  ),
                                });
                              }
                            }}
                            className="rounded border-slate-700 bg-slate-900 text-slate-100 focus:ring-slate-700"
                          />
                          <span>
                            {venue.name} ({venue.city})
                          </span>
                        </label>
                      ))}
                    </div>
                    {formData.allowedVenueIds.length === 0 && (
                      <p className="mt-1 text-xs text-amber-400">
                        Select at least one venue for Venue Partner access
                      </p>
                    )}
                  </div>
                )}

                {error && (
                  <div className="rounded-lg border border-red-800/50 bg-red-900/20 px-4 py-3 text-sm text-red-300">
                    {error}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingUser(null);
                      setFormData({ name: "", email: "", password: "", role: "ops", allowedVenueIds: [] });
                      setError("");
                    }}
                    className="flex-1 rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-200"
                  >
                    {editingUser ? "Update User" : "Create User"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {showDeleteModal && userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-800/70 bg-slate-900/90 p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-100">Delete user</h3>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to delete <span className="font-semibold text-slate-100">{userToDelete.name}</span>? This cannot be undone.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setUserToDelete(null);
                }}
                className="rounded-lg border border-slate-800/70 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteUser}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                Delete user
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
