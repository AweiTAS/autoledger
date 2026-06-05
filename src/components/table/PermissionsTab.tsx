"use client";

import { useState, useEffect, useCallback } from "react";
import { PermissionModal } from "@/components/permissions/PermissionModal";

interface User { id: string; name: string; email: string; }
interface Permission { id: string; userId: string; rowIndex: number; colIndex: number; canView: boolean; canEdit: boolean; }
interface TableRow { userId: string; user: { id: string; name: string }; rowIndex: number; data: Record<string, string>; }

interface Props {
  tableId: string;
  columns: Array<{ key: string; name: string }>;
  managerId: string;
  managerName: string;
}

const COLORS = {
  full: { bg: "#1b5e20", text: "#a5d6a7" },
  edit: { bg: "#f9a825", text: "#000000" },
  view: { bg: "#1565c0", text: "#90caf9" },
  hidden: { bg: "#1a1a1a", text: "#444444" },
};

export function PermissionsTab({ tableId, columns, managerId, managerName }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [rows, setRows] = useState<TableRow[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ rowIndex: number; colIndex: number } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/permissions?tableId=${tableId}`)
      .then((r) => r.json())
      .then((data) => {
        setUsers(data.users);
        setRows(data.rows);
        setPermissions(data.permissions);
      });
  }, [tableId]);

  const getPermissionStatus = useCallback(
    (rowIndex: number, colIndex: number, userId: string) => {
      if (userId === managerId) return "full";
      const p = permissions.find(
        (x) => x.rowIndex === rowIndex && x.colIndex === colIndex && x.userId === userId
      );
      if (!p) return "hidden";
      if (p.canEdit) return "edit";
      if (p.canView) return "view";
      return "hidden";
    },
    [permissions, managerId]
  );

  const handleCellClick = (rowIndex: number, colIndex: number, userId: string) => {
    if (userId === managerId) return;
    setSelectedCell({ rowIndex, colIndex });
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedCell(null);
  };

  const handlePermissionChange = () => {
    fetch(`/api/permissions?tableId=${tableId}`)
      .then((r) => r.json())
      .then((data) => setPermissions(data.permissions));
  };

  if (rows.length === 0) return <p>No employee rows yet.</p>;

  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "13px" }}>
          <thead>
            <tr style={{ background: "#2a2a2a" }}>
              <th style={thStyle}>Employee</th>
              {columns.map((col) => (
                <th key={col.key} style={thStyle}>{col.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Manager row */}
            <tr style={{ background: "#1a1a1a" }}>
              <td style={{ ...tdStyle, color: "#ffd700", fontWeight: "bold" }}>{managerName} (You)</td>
              {columns.map((col) => (
                <td key={col.key} style={{ ...tdStyle, background: COLORS.full.bg, color: COLORS.full.text }}>
                  Full
                </td>
              ))}
            </tr>
            {/* Employee rows */}
            {rows.map((row) => (
              <tr key={row.userId} style={{ background: "#252525" }}>
                <td style={{ ...tdStyle, color: "#e0e0e0" }}>{row.user.name}</td>
                {columns.map((col, colIdx) => {
                  const status = getPermissionStatus(row.rowIndex, colIdx, row.userId);
                  const color = COLORS[status as keyof typeof COLORS];
                  return (
                    <td
                      key={col.key}
                      style={{
                        ...tdStyle,
                        background: color.bg,
                        color: color.text,
                        cursor: row.userId === managerId ? "default" : "pointer",
                      }}
                      onClick={() => handleCellClick(row.rowIndex, colIdx, row.userId)}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: "1rem", marginTop: "8px", fontSize: "11px", color: "#e0e0e0" }}>
        <span><span style={{ background: COLORS.full.bg, color: COLORS.full.text, padding: "2px 6px" }}>Full</span> = all permissions</span>
        <span><span style={{ background: COLORS.edit.bg, color: COLORS.edit.text, padding: "2px 6px" }}>Edit</span> = can edit</span>
        <span><span style={{ background: COLORS.view.bg, color: COLORS.view.text, padding: "2px 6px" }}>View</span> = view only</span>
        <span><span style={{ background: COLORS.hidden.bg, color: COLORS.hidden.text, padding: "2px 6px", border: "1px solid #333" }}>Hidden</span> = hidden</span>
      </div>
      {selectedCell && (
        <PermissionModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          tableId={tableId}
          rowIndex={selectedCell.rowIndex}
          colIndex={selectedCell.colIndex}
          onSave={handlePermissionChange}
        />
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  border: "1px solid #444",
  padding: "6px",
  textAlign: "left",
  color: "#e0e0e0",
};

const tdStyle: React.CSSProperties = {
  border: "1px solid #444",
  padding: "6px",
};