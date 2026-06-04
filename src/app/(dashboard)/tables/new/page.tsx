"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewTablePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [columns, setColumns] = useState([{ key: "col_0", name: "" }]);
  const [error, setError] = useState("");

  const addColumn = () => {
    setColumns([...columns, { key: `col_${columns.length}`, name: "" }]);
  };

  const updateColumn = (index: number, name: string) => {
    const updated = [...columns];
    updated[index].name = name;
    setColumns(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, columns }),
    });

    if (res.ok) {
      const table = await res.json();
      router.push(`/tables/${table.id}`);
    } else {
      setError("Failed to create table");
    }
  };

  return (
    <div style={{ maxWidth: "600px" }}>
      <h1 style={{ marginBottom: "2rem" }}>Create New Table</h1>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {error && <p style={{ color: "red" }}>{error}</p>}

        <div>
          <label style={{ display: "block", marginBottom: "0.5rem" }}>Table Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "0.5rem" }}>Columns</label>
          {columns.map((col, index) => (
            <div key={col.key} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <input
                type="text"
                placeholder={`Column ${index + 1} name`}
                value={col.name}
                onChange={(e) => updateColumn(index, e.target.value)}
                required
                style={{ flex: 1, padding: "0.5rem", fontSize: "1rem" }}
              />
            </div>
          ))}
          <button type="button" onClick={addColumn} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>
            + Add Column
          </button>
        </div>

        <button type="submit" style={{ padding: "0.75rem", fontSize: "1rem", cursor: "pointer" }}>
          Create Table
        </button>
      </form>
    </div>
  );
}
