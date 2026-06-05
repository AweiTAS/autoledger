"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Permission {
  id: string;
  userId: string;
  rowIndex: number;
  colIndex: number;
  canView: boolean;
  canEdit: boolean;
}

interface PermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: string;
  rowIndex: number;
  colIndex: number;
  onSave?: () => void;
}

export function PermissionModal({
  isOpen,
  onClose,
  tableId,
  rowIndex,
  colIndex,
  onSave,
}: PermissionModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [permissions, setPermissions] = useState<Record<string, { canView: boolean; canEdit: boolean }>>({});
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  useEffect(() => {
    if (isOpen) {
      fetchPermissions();
    }
  }, [isOpen, tableId, rowIndex, colIndex]);

  const fetchPermissions = async () => {
    setLoading(true);
    const res = await fetch(`/api/permissions?tableId=${tableId}`);
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);

      // Build permissions map for current cell
      const permMap: Record<string, { canView: boolean; canEdit: boolean }> = {};
      data.permissions
        .filter((p: Permission) => p.rowIndex === rowIndex && p.colIndex === colIndex)
        .forEach((p: Permission) => {
          permMap[p.userId] = { canView: p.canView, canEdit: p.canEdit };
        });
      setPermissions(permMap);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    for (const [userId, perm] of Object.entries(permissions)) {
      await fetch("/api/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId,
          rowIndex,
          colIndex,
          userId,
          canView: perm.canView,
          canEdit: perm.canEdit,
        }),
      });
    }
    onSave?.();
    onClose();
  };

  const updatePermission = (userId: string, field: "canView" | "canEdit", value: boolean) => {
    setPermissions((prev) => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        canView: field === "canView" ? value : (prev[userId]?.canView ?? true),
        canEdit: field === "canEdit" ? value : (prev[userId]?.canEdit ?? false),
      },
    }));
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div style={{ background: "white", padding: "2rem", borderRadius: "8px", width: "400px", maxHeight: "80vh", overflow: "auto" }}>
        <h2 style={{ marginBottom: "1rem" }}>
          Permissions for Cell ({rowIndex}, {colIndex})
        </h2>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
            {users.filter((user) => user.id !== session?.user?.id).map((user) => (
              <div key={user.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ flex: 1 }}>{user.name}</span>
                <label style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <input
                    type="checkbox"
                    checked={permissions[user.id]?.canView ?? true}
                    onChange={(e) => updatePermission(user.id, "canView", e.target.checked)}
                  />
                  View
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <input
                    type="checkbox"
                    checked={permissions[user.id]?.canEdit ?? false}
                    onChange={(e) => updatePermission(user.id, "canEdit", e.target.checked)}
                  />
                  Edit
                </label>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "0.5rem 1rem" }}>
            Cancel
          </button>
          <button onClick={handleSave} style={{ padding: "0.5rem 1rem", background: "#0070f3", color: "white", border: "none", borderRadius: "4px" }}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}