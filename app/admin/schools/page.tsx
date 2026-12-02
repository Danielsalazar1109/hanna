"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type SchoolItem = {
  id: string;
  name: string;
  enabled: boolean;
  sortOrder: number;
  dailyCapacity: number;
};

type ErrorResponse = { error: string };

function isErrorResponse(data: unknown): data is ErrorResponse {
  if (!data || typeof data !== "object") return false;
  return (
    "error" in data &&
    typeof (data as { error?: unknown }).error === "string"
  );
}

export default function AdminSchoolsPage() {
  const router = useRouter();

  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminSchoolId, setAdminSchoolId] = useState<string | null>(null);

  const [items, setItems] = useState<SchoolItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newSortOrder, setNewSortOrder] = useState("0");
  const [newDailyCapacity, setNewDailyCapacity] = useState("0");

  async function load() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/schools", { credentials: "include" });
      const data = (await res.json().catch(() => null)) as unknown;
      if (!res.ok) {
        throw new Error(isErrorResponse(data) ? data.error : "Failed to load schools.");
      }

      const loaded = (data as { items?: unknown }).items;
      setItems(Array.isArray(loaded) ? (loaded as SchoolItem[]) : []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function create() {
    setError(null);

    const name = newName.trim();
    const sortOrder = Number(newSortOrder);
    const dailyCapacity = Number(newDailyCapacity);

    if (!name) {
      setError("Name is required.");
      return;
    }

    const res = await fetch("/api/admin/schools", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
        dailyCapacity: Number.isFinite(dailyCapacity) ? dailyCapacity : 0,
      }),
    });

    const data = (await res.json().catch(() => null)) as unknown;

    if (!res.ok) {
      setError(isErrorResponse(data) ? data.error : "Create failed.");
      return;
    }

    setNewName("");
    setNewSortOrder("0");
    setNewDailyCapacity("0");
    await load();
  }

  async function patch(id: string, patchBody: Partial<SchoolItem>) {
    setError(null);

    const res = await fetch(`/api/admin/schools/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      credentials: "include",
      body: JSON.stringify(patchBody),
    });

    const data = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      setError(isErrorResponse(data) ? data.error : "Update failed.");
      return;
    }

    await load();
  }

  async function remove(id: string) {
    setError(null);

    const res = await fetch(`/api/admin/schools/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    const data = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      setError(isErrorResponse(data) ? data.error : "Delete failed.");
      return;
    }

    await load();
  }

  useEffect(() => {
    queueMicrotask(() => {
      fetch("/api/admin/me", { credentials: "include" })
        .then((r) => r.json().catch(() => null))
        .then((data: unknown) => {
          const me = data as { isSuperAdmin?: unknown; schoolId?: unknown } | null;
          const superAdmin = Boolean(me?.isSuperAdmin);
          const schoolId = typeof me?.schoolId === "string" ? me.schoolId : null;

          setIsSuperAdmin(superAdmin);
          setAdminSchoolId(schoolId);

          // If not super admin and not tied to a school, keep old behavior.
          if (!superAdmin && !schoolId) {
            router.replace("/admin/dashboard");
            return;
          }

          void load();
        })
        .catch(() => {
          router.replace("/admin/dashboard");
        });
    });
  }, [router]);

  return (
    <div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Schools
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {isSuperAdmin
            ? "Manage schools shown to students when booking."
            : "Set your school's daily capacity (0 = unlimited)."}
        </p>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        {isSuperAdmin ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New school name"
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <input
            value={newSortOrder}
            onChange={(e) => setNewSortOrder(e.target.value)}
            placeholder="Sort order"
            inputMode="numeric"
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <input
            value={newDailyCapacity}
            onChange={(e) => setNewDailyCapacity(e.target.value)}
            placeholder="Daily capacity (0 = unlimited)"
            inputMode="numeric"
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
          />
          <button
            type="button"
            onClick={create}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Add
          </button>
        </div>
        ) : null}

        <div className="mt-6">
          {/* Mobile: cards */}
          <div className="grid gap-3 sm:hidden">
            {loading ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                Loading…
              </div>
            ) : items.length ? (
              items.map((it) => (
                <div
                  key={it.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <div className="grid gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                        Name
                      </div>
                      <input
                        defaultValue={it.name}
                        disabled={!isSuperAdmin}
                        onBlur={(e) => {
                          if (!isSuperAdmin) return;
                          const v = e.target.value.trim();
                          if (v && v !== it.name) void patch(it.id, { name: v });
                        }}
                        className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Daily cap
                        </div>
                        <input
                          defaultValue={String(it.dailyCapacity ?? 0)}
                          inputMode="numeric"
                          onBlur={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v) && v >= 0 && v !== (it.dailyCapacity ?? 0)) {
                              void patch(it.id, { dailyCapacity: v });
                            }
                          }}
                          className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                        />
                        <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          0 = unlimited
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Sort
                        </div>
                        <input
                          defaultValue={String(it.sortOrder)}
                          inputMode="numeric"
                          disabled={!isSuperAdmin}
                          onBlur={(e) => {
                            if (!isSuperAdmin) return;
                            const v = Number(e.target.value);
                            if (Number.isFinite(v) && v !== it.sortOrder) {
                              void patch(it.id, { sortOrder: v });
                            }
                          }}
                          className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                        />
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Enabled
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSuperAdmin) return;
                            void patch(it.id, { enabled: !it.enabled });
                          }}
                          disabled={!isSuperAdmin}
                          className={`mt-1 inline-flex h-10 w-full items-center justify-center rounded-lg px-3 text-sm font-semibold ${
                            it.enabled
                              ? "bg-emerald-600 text-white hover:bg-emerald-500"
                              : "border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900"
                          }`}
                        >
                          {it.enabled ? "Enabled" : "Disabled"}
                        </button>
                      </div>
                    </div>

                    {isSuperAdmin ? (
                      <button
                        type="button"
                        onClick={() => void remove(it.id)}
                        className="inline-flex h-10 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-800 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200 dark:hover:bg-red-950"
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                No schools yet.
              </div>
            )}
          </div>

          {/* Desktop/tablet: table */}
          <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[900px] border-separate border-spacing-0">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                <th className="border-b border-zinc-200 py-3 pr-3 dark:border-zinc-800">
                  Name
                </th>
                <th className="border-b border-zinc-200 py-3 pr-3 dark:border-zinc-800">
                  Daily cap
                </th>
                <th className="border-b border-zinc-200 py-3 pr-3 dark:border-zinc-800">
                  Sort
                </th>
                <th className="border-b border-zinc-200 py-3 pr-3 dark:border-zinc-800">
                  Enabled
                </th>
                <th className="border-b border-zinc-200 py-3 dark:border-zinc-800">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-sm text-zinc-600 dark:text-zinc-400">
                    Loading…
                  </td>
                </tr>
              ) : items.length ? (
                items.map((it) => (
                  <tr key={it.id} className="text-sm">
                    <td className="border-b border-zinc-100 py-3 pr-3 font-medium text-zinc-950 dark:border-zinc-900 dark:text-zinc-50">
                      <input
                        defaultValue={it.name}
                        disabled={!isSuperAdmin}
                        onBlur={(e) => {
                          if (!isSuperAdmin) return;
                          const v = e.target.value.trim();
                          if (v && v !== it.name) void patch(it.id, { name: v });
                        }}
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                      />
                    </td>
                    <td className="border-b border-zinc-100 py-3 pr-3 dark:border-zinc-900">
                      <input
                        defaultValue={String(it.dailyCapacity ?? 0)}
                        inputMode="numeric"
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v) && v >= 0 && v !== (it.dailyCapacity ?? 0)) {
                            void patch(it.id, { dailyCapacity: v });
                          }
                        }}
                        className="h-9 w-40 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                      />
                    </td>
                    <td className="border-b border-zinc-100 py-3 pr-3 dark:border-zinc-900">
                      <input
                        defaultValue={String(it.sortOrder)}
                        inputMode="numeric"
                        disabled={!isSuperAdmin}
                        onBlur={(e) => {
                          if (!isSuperAdmin) return;
                          const v = Number(e.target.value);
                          if (Number.isFinite(v) && v !== it.sortOrder) {
                            void patch(it.id, { sortOrder: v });
                          }
                        }}
                        className="h-9 w-28 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                      />
                    </td>
                    <td className="border-b border-zinc-100 py-3 pr-3 dark:border-zinc-900">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isSuperAdmin) return;
                          void patch(it.id, { enabled: !it.enabled });
                        }}
                        disabled={!isSuperAdmin}
                        className={`inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-semibold ${
                          it.enabled
                            ? "bg-emerald-600 text-white hover:bg-emerald-500"
                            : "border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900"
                        }`}
                      >
                        {it.enabled ? "Enabled" : "Disabled"}
                      </button>
                    </td>
                    <td className="border-b border-zinc-100 py-3 dark:border-zinc-900">
                      {isSuperAdmin ? (
                        <button
                          type="button"
                          onClick={() => void remove(it.id)}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-800 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200 dark:hover:bg-red-950"
                        >
                          Delete
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-6 text-sm text-zinc-600 dark:text-zinc-400">
                    No schools yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      </section>
    </div>
  );
}
