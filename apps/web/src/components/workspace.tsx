"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown, Clock3,
  CookingPot, DollarSign, Leaf, Minus, MoreHorizontal, Package, Pencil, Plus,
  Search, ShoppingBasket, Trash2, Users, X,
} from "lucide-react";
import {
  DashboardSummary, HouseholdInfo, InventoryItem, RecipeItem, ShoppingItem, useDemo,
} from "@/components/app-shell";
import { ApiUnavailableError, apiRequest } from "@/lib/api-client";

type Page = "dashboard" | "inventory" | "shopping-list" | "recipes" | "household" | "settings" | "about";
type ConfirmState = {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
};

const money = (value: number) => `$${value.toFixed(2)}`;
const daysUntil = (date: string) => {
  const today = new Date();
  return Math.ceil((new Date(`${date}T00:00:00`).getTime() - new Date(today.toDateString()).getTime()) / 86400000);
};
const defaultExpiryDate = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const emoji: Record<string, string> = {
  Produce: "🥑",
  Dairy: "🥛",
  Bakery: "🍞",
  Pantry: "🥫",
  Meat: "🍗",
  Frozen: "🧊",
  Household: "🧼",
  "Dairy & alternatives": "🥛",
};
const recipeEmoji: Record<string, string> = {
  "creamy-tomato-penne": "🍝",
  "green-goddess-toast": "🥑",
  "garden-omelette": "🍳",
};

function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function Status({ item }: { item: InventoryItem }) {
  const days = daysUntil(item.expiryDate);
  if (days < 0) return <span className="badge badge-red">Expired</span>;
  if (days <= 3) return <span className="badge badge-yellow">{days === 0 ? "Expires today" : `Expires in ${days}d`}</span>;
  if (item.quantity <= item.minimumStock) return <span className="badge badge-red">Low stock</span>;
  return <span className="badge badge-green">In stock</span>;
}

function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <div><h2>{title}</h2><p>{subtitle}</p></div>
          <button type="button" className="btn btn-ghost" aria-label="Close" onClick={onClose}><X size={17} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Workspace({ page }: { page: Page }) {
  const {
    data, setData, notify, dataMode, setDataMode, apiMessage,
    quickAddVersion, quickAddTarget, completeQuickAdd, signOut,
  } = useDemo();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [filter, setFilter] = useState("All items");
  const [modal, setModal] = useState<"inventory" | "shopping" | "edit-household" | "invite-member" | null>(null);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [openRecipe, setOpenRecipe] = useState("");
  const [detailRecipe, setDetailRecipe] = useState<RecipeItem | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const lowStock = data.inventory.filter((item) => item.quantity <= item.minimumStock);
  const expiring = data.inventory.filter((item) => daysUntil(item.expiryDate) >= 0 && daysUntil(item.expiryDate) <= 3);
  const activeShopping = data.shopping.filter((item) => !item.purchased);
  const inventoryValue = data.inventory.reduce((sum, item) => sum + item.quantity * item.purchasePrice, 0);
  const dashboard = data.dashboard;

  const inventoryCategories = useMemo(() => {
    const base = ["Produce", "Dairy", "Bakery", "Pantry", "Meat", "Frozen", "Household"];
    return Array.from(new Set([...base, ...data.inventory.map((item) => item.category)]));
  }, [data.inventory]);

  const filteredInventory = useMemo(() => data.inventory.filter((item) => {
    const query = search.trim().toLowerCase();
    const queryMatch = !query || item.name.toLowerCase().includes(query) || item.category.toLowerCase().includes(query) || item.location.toLowerCase().includes(query);
    const categoryMatch = category === "All categories" || item.category === category;
    const days = daysUntil(item.expiryDate);
    const statusMatch =
      filter === "All items"
      || (filter === "Low stock" && item.quantity <= item.minimumStock)
      || (filter === "Expiring soon" && days >= 0 && days <= 3)
      || (filter === "Expired" && days < 0);
    return queryMatch && categoryMatch && statusMatch;
  }), [data.inventory, search, category, filter]);

  const hasActiveFilters = Boolean(search.trim()) || category !== "All categories" || filter !== "All items";

  useEffect(() => {
    const targetPage = quickAddTarget === "shopping-list" ? "shopping-list" : "inventory";
    if (!quickAddVersion || page !== targetPage) return;
    setEditing(null);
    setModal(quickAddTarget === "shopping-list" ? "shopping" : "inventory");
    completeQuickAdd();
  }, [page, quickAddVersion, quickAddTarget, completeQuickAdd]);

  const syncDashboard = async () => {
    if (dataMode !== "api") return;
    try {
      const fresh = await apiRequest<DashboardSummary>("/dashboard");
      if (fresh) setData((current) => ({ ...current, dashboard: fresh }));
    } catch {
      // Non-fatal background dashboard refresh
    }
  };

  const saveInventory = async (item: Omit<InventoryItem, "id">): Promise<string | void> => {
    let savedRecord: InventoryItem = { ...item, id: editing?.id || `i${Date.now()}` };
    let syncFailed = false;
    try {
      const saved = editing
        ? await apiRequest<InventoryItem & { expiryDate: string }>(`/inventory/${editing.id}`, { method: "PATCH", body: JSON.stringify(item) })
        : await apiRequest<InventoryItem & { expiryDate: string }>("/inventory", { method: "POST", body: JSON.stringify(item) });
      if (saved) {
        savedRecord = {
          ...saved,
          expiryDate: saved.expiryDate ? saved.expiryDate.slice(0, 10) : item.expiryDate,
        };
      }
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        syncFailed = true;
        setDataMode("fallback");
      } else {
        const message = error instanceof Error ? error.message : "Could not save this inventory item.";
        notify(message);
        return message;
      }
    }

    setData((current) => ({
      ...current,
      inventory: editing
        ? current.inventory.map((row) => (row.id === editing.id ? savedRecord : row))
        : [savedRecord, ...current.inventory],
    }));

    if (!editing && hasActiveFilters) {
      setSearch("");
      setCategory("All categories");
      setFilter("All items");
    }

    setModal(null);
    setEditing(null);
    notify(syncFailed ? "Saved in this browser; API sync failed" : editing ? "Inventory item updated" : "Item added to your inventory");
    void syncDashboard();
  };

  const requestDeleteInventory = (item: InventoryItem) => {
    setConfirmState({
      title: "Remove inventory item",
      message: `Remove ${item.name} from your inventory?`,
      confirmLabel: "Remove item",
      danger: true,
      onConfirm: async () => {
        let syncFailed = false;
        try {
          await apiRequest(`/inventory/${item.id}`, { method: "DELETE" });
        } catch (error) {
          if (error instanceof ApiUnavailableError) {
            syncFailed = true;
            setDataMode("fallback");
          } else {
            notify(error instanceof Error ? error.message : "Could not delete this inventory item.");
            return;
          }
        }
        setData((current) => ({ ...current, inventory: current.inventory.filter((row) => row.id !== item.id) }));
        notify(syncFailed ? "Removed locally; API sync failed" : "Item removed from inventory");
        void syncDashboard();
      },
    });
  };

  const addShopping = async (item: Omit<ShoppingItem, "id" | "purchased">): Promise<string | void> => {
    let savedRecord: ShoppingItem = { ...item, id: `s${Date.now()}`, purchased: false };
    let syncFailed = false;
    try {
      const saved = await apiRequest<ShoppingItem>("/shopping-list", { method: "POST", body: JSON.stringify(item) });
      if (saved) {
        savedRecord = { ...saved, price: saved.price ?? item.price };
      }
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        syncFailed = true;
        setDataMode("fallback");
      } else {
        const message = error instanceof Error ? error.message : "Could not add this shopping item.";
        notify(message);
        return message;
      }
    }
    setData((current) => ({ ...current, shopping: [savedRecord, ...current.shopping] }));
    setModal(null);
    notify(syncFailed ? "Added locally; API sync failed" : `Added ${item.name} to your shopping list`);
    void syncDashboard();
  };

  const toggleShopping = async (id: string) => {
    const item = data.shopping.find((row) => row.id === id);
    if (!item) return;
    let syncFailed = false;
    try {
      await apiRequest(`/shopping-list/${id}`, { method: "PATCH", body: JSON.stringify({ purchased: !item.purchased }) });
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        syncFailed = true;
        setDataMode("fallback");
      } else {
        notify(error instanceof Error ? error.message : "Could not update this shopping item.");
        return;
      }
    }
    setData((current) => ({
      ...current,
      shopping: current.shopping.map((row) => (row.id === id ? { ...row, purchased: !row.purchased } : row)),
    }));
    notify(syncFailed ? "Updated locally; API sync failed" : item.purchased ? `Marked ${item.name} as needed` : `Marked ${item.name} as purchased`);
    void syncDashboard();
  };

  const updateShoppingQuantity = async (id: string, delta: number) => {
    const item = data.shopping.find((row) => row.id === id);
    if (!item) return;
    const nextQty = Math.max(1, Number((item.quantity + delta).toFixed(2)));
    if (nextQty === item.quantity) return;
    let syncFailed = false;
    try {
      await apiRequest(`/shopping-list/${id}`, { method: "PATCH", body: JSON.stringify({ quantity: nextQty }) });
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        syncFailed = true;
        setDataMode("fallback");
      } else {
        notify(error instanceof Error ? error.message : "Could not update quantity.");
        return;
      }
    }
    setData((current) => ({
      ...current,
      shopping: current.shopping.map((row) => (row.id === id ? { ...row, quantity: nextQty } : row)),
    }));
    if (syncFailed) notify("Quantity updated locally; API sync failed");
    void syncDashboard();
  };

  const removeShopping = async (id: string) => {
    let syncFailed = false;
    try {
      await apiRequest(`/shopping-list/${id}`, { method: "DELETE" });
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        syncFailed = true;
        setDataMode("fallback");
      } else {
        notify(error instanceof Error ? error.message : "Could not remove this shopping item.");
        return;
      }
    }
    setData((current) => ({ ...current, shopping: current.shopping.filter((item) => item.id !== id) }));
    notify(syncFailed ? "Removed locally; API sync failed" : "Item removed from shopping list");
    void syncDashboard();
  };

  const requestClearPurchased = () => {
    const purchasedItems = data.shopping.filter((row) => row.purchased);
    if (!purchasedItems.length) {
      notify("There are no checked items to clear.");
      return;
    }
    setConfirmState({
      title: "Clear checked items",
      message: `Remove ${purchasedItems.length} checked item${purchasedItems.length > 1 ? "s" : ""} from your shopping list?`,
      confirmLabel: "Clear checked",
      danger: true,
      onConfirm: async () => {
        for (const item of purchasedItems) {
          await removeShopping(item.id);
        }
        notify("Purchased items cleared");
      },
    });
  };

  const requestCompleteTrip = () => {
    if (!activeShopping.length) {
      notify("All items are already marked as purchased.");
      return;
    }
    setConfirmState({
      title: "Complete shopping trip",
      message: `Mark all ${activeShopping.length} remaining item${activeShopping.length > 1 ? "s" : ""} as purchased?`,
      confirmLabel: "Mark all purchased",
      onConfirm: async () => {
        for (const item of activeShopping) {
          await toggleShopping(item.id);
        }
        notify("Shopping trip complete!");
      },
    });
  };

  const addRecipeIngredients = async (ingredients: { name: string; quantity: number; unit: string }[]) => {
    let added = 0;
    for (const ingredient of ingredients) {
      const error = await addShopping({
        name: ingredient.name,
        quantity: Math.max(1, ingredient.quantity || 1),
        unit: ingredient.unit || "pcs",
        category: "Produce",
        price: 1,
      });
      if (!error) added += 1;
    }
    if (added > 0) {
      notify(`${added} missing ingredient${added > 1 ? "s" : ""} added to your list`);
    }
  };

  const renderConfirmModal = () =>
    confirmState && (
      <Modal title={confirmState.title} subtitle="Please confirm this action." onClose={() => !confirmBusy && setConfirmState(null)}>
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{confirmState.message}</p>
        <div className="modal-actions">
          <button type="button" className="btn" disabled={confirmBusy} onClick={() => setConfirmState(null)}>Cancel</button>
          <button
            type="button"
            className={`btn ${confirmState.danger ? "btn-danger" : "btn-primary"}`}
            disabled={confirmBusy}
            onClick={async () => {
              setConfirmBusy(true);
              try {
                await confirmState.onConfirm();
                setConfirmState(null);
              } finally {
                setConfirmBusy(false);
              }
            }}
          >
            {confirmBusy ? "Working..." : confirmState.confirmLabel}
          </button>
        </div>
      </Modal>
    );

  if (dataMode === "error") {
    return (
      <div className="page-wrap">
        <PageHeader title="Could not load your account" subtitle="The API returned an error. Your saved demo data was not used as a substitute." />
        <section className="card section-card">
          <p role="alert" style={{ color: "#b95742", fontSize: 12 }}>{apiMessage}</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Retry API connection</button>
        </section>
      </div>
    );
  }

  if (page === "dashboard") {
    return (
      <div className="page-wrap">
        <PageHeader
          title={`Good morning, ${data.userName.split(" ")[0]}`}
          subtitle="Here's what's happening in your kitchen today."
          action={<button type="button" className="btn btn-primary" onClick={() => setModal("shopping")}><Plus size={15} /> Add to list</button>}
        />
        <div className="stat-grid">
          <Stat title="Pantry items" value={`${dashboard?.totalItems ?? data.inventory.length}`} note="Across your kitchen" Icon={Package} tint="green" />
          <Stat title="Running low" value={`${dashboard?.lowStockCount ?? lowStock.length}`} note={(dashboard?.lowStockCount ?? lowStock.length) ? "A few things need a restock" : "You're fully stocked"} Icon={ArrowDown} tint="yellow" />
          <Stat title="Expiring soon" value={`${dashboard?.expiringSoonCount ?? expiring.length}`} note="Within the next 3 days" Icon={CalendarDays} tint="red" />
          <Stat title="Shopping list" value={`${dashboard?.shoppingListCount ?? activeShopping.length}`} note={`${data.shopping.filter((item) => item.purchased).length} items already picked up`} Icon={ShoppingBasket} tint="green" />
        </div>
        <div className="dashboard-grid">
          <section className="card section-card">
            <div className="section-title">
              <h2>Pantry snapshot</h2>
              <Link href="/inventory">View inventory <ArrowRight size={12} style={{ display: "inline", verticalAlign: "middle" }} /></Link>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Item</th><th>Quantity</th><th>Best before</th><th>Status</th></tr></thead>
                <tbody>
                  {data.inventory.slice(0, 5).map((item) => (
                    <tr key={item.id}>
                      <td><div className="item-name"><span className="food-dot">{emoji[item.category] || "🥬"}</span>{item.name}</div></td>
                      <td>{item.quantity} {item.unit}</td>
                      <td>{new Date(`${item.expiryDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
                      <td><Status item={item} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="card section-card">
            <div className="section-title"><h2>Needs your attention</h2><span className="badge badge-yellow">{lowStock.length + expiring.length} alerts</span></div>
            {lowStock.slice(0, 3).map((item) => (
              <Alert
                key={`low-${item.id}`}
                icon={<ShoppingBasket size={15} />}
                color="#fff4dd"
                title={`${item.name} is running low`}
                detail={`${item.quantity} ${item.unit} left · ${item.category}`}
                action="Add to list"
                onClick={() => {
                  void addShopping({
                    name: item.name,
                    quantity: Math.max(1, Math.ceil(item.minimumStock - item.quantity) || 1),
                    unit: item.unit,
                    category: item.category,
                    price: item.purchasePrice,
                  });
                }}
              />
            ))}
            {expiring.slice(0, 3).map((item) => (
              <Alert
                key={`exp-${item.id}`}
                icon={<Clock3 size={15} />}
                color="#fff0eb"
                title={`${item.name} expires soon`}
                detail={`Best before ${new Date(`${item.expiryDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
              />
            ))}
            {!lowStock.length && !expiring.length && <div className="empty-state">Everything looks good in your kitchen.</div>}
          </section>
        </div>
        <div className="dashboard-grid">
          <section className="card section-card">
            <div className="section-title"><h2>Your shopping list</h2><Link href="/shopping-list">See full list <ArrowRight size={12} style={{ display: "inline", verticalAlign: "middle" }} /></Link></div>
            {activeShopping.slice(0, 3).map((item) => (
              <div className="shopping-row" key={item.id}>
                <input className="check" type="checkbox" aria-label={`Mark ${item.name} purchased`} checked={item.purchased} onChange={() => { void toggleShopping(item.id); }} />
                <span style={{ fontSize: 17 }}>{emoji[item.category] || "🛍️"}</span>
                <div style={{ flex: 1, fontSize: 12, fontWeight: 650 }}>
                  {item.name}
                  <div style={{ color: "#87938b", fontSize: 10, marginTop: 4 }}>{item.quantity} {item.unit}</div>
                </div>
                <span style={{ fontSize: 11, color: "#78857d" }}>{money(item.quantity * item.price)}</span>
              </div>
            ))}
            {!activeShopping.length && <div className="empty-state">Your shopping list is clear. Nice work!</div>}
          </section>
          <section className="card section-card">
            <div className="section-title"><h2>Kitchen at a glance</h2><MoreHorizontal size={17} color="#8c9890" /></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--row-line)" }}>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Estimated pantry value</span>
              <strong style={{ fontSize: 15 }}>{money(dashboard?.inventoryValue ?? inventoryValue)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--row-line)" }}>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Shopping estimate</span>
              <strong style={{ fontSize: 15 }}>{money(activeShopping.reduce((sum, item) => sum + item.price * item.quantity, 0))}</strong>
            </div>
            <div style={{ marginTop: 16, fontSize: 11, fontWeight: 700 }}>Recent activity</div>
            {dashboard?.recentActivity.length ? dashboard.recentActivity.slice(0, 3).map((activity) => (
              <div key={activity.id} style={{ display: "flex", gap: 9, paddingTop: 13, alignItems: "flex-start" }}>
                <span className="alert-icon" style={{ background: "#edf6f0", color: "#4b8a61" }}><Check size={14} /></span>
                <div style={{ fontSize: 10, lineHeight: 1.6, color: "var(--muted)" }}>
                  <strong style={{ color: "var(--ink)" }}>{activity.description}</strong><br />
                  {new Date(activity.createdAt).toLocaleString()}
                </div>
              </div>
            )) : (
              <>
                <div style={{ display: "flex", gap: 9, paddingTop: 13, alignItems: "flex-start" }}>
                  <span className="alert-icon" style={{ background: "#edf6f0", color: "#4b8a61" }}><Check size={14} /></span>
                  <div style={{ fontSize: 10, lineHeight: 1.6, color: "var(--muted)" }}>
                    <strong style={{ color: "var(--ink)" }}>Your kitchen is ready</strong><br />
                    {data.inventory.length} items are in your shared pantry.
                  </div>
                </div>
                <div style={{ display: "flex", gap: 9, paddingTop: 10, alignItems: "flex-start" }}>
                  <span className="alert-icon" style={{ background: "#fff4df", color: "#aa7e26" }}><ShoppingBasket size={14} /></span>
                  <div style={{ fontSize: 10, lineHeight: 1.6, color: "var(--muted)" }}>
                    <strong style={{ color: "var(--ink)" }}>{activeShopping.length} items on your list</strong><br />
                    Estimated trip total {money(activeShopping.reduce((sum, item) => sum + item.price * item.quantity, 0))}.
                  </div>
                </div>
              </>
            )}
            <button type="button" className="btn" style={{ width: "100%", marginTop: 15 }} onClick={() => router.push("/recipes")}><CookingPot size={15} /> Find something to cook</button>
          </section>
        </div>
        {modal === "shopping" && <ShoppingModal onClose={() => setModal(null)} onSave={addShopping} />}
      </div>
    );
  }

  if (page === "inventory") {
    return (
      <div className="page-wrap">
        <PageHeader
          title="Your inventory"
          subtitle="Keep track of what's in your kitchen and when it needs a refresh."
          action={<button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setModal("inventory"); }}><Plus size={15} /> Add item</button>}
        />
        <div className="stat-grid" style={{ marginBottom: 18 }}>
          <Stat title="Total items" value={`${data.inventory.length}`} note="Unique pantry items" Icon={Package} tint="green" />
          <Stat title="Low stock" value={`${lowStock.length}`} note="At or below minimum" Icon={ArrowDown} tint="yellow" />
          <Stat title="Expiring soon" value={`${expiring.length}`} note="Within 3 days" Icon={CalendarDays} tint="red" />
          <Stat title="Total value" value={money(inventoryValue)} note="Based on purchase price" Icon={DollarSign} tint="green" />
        </div>
        <div className="toolbar">
          <div className="search-box">
            <Search size={15} color="#839087" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your inventory..." aria-label="Search inventory" />
            {search && <button type="button" className="btn btn-ghost" aria-label="Clear search" onClick={() => setSearch("")} style={{ padding: 4 }}><X size={13} /></button>}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select className="select" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
              <option>All categories</option>
              {inventoryCategories.map((value) => <option key={value}>{value}</option>)}
            </select>
            <select className="select" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter status">
              <option>All items</option>
              <option>Low stock</option>
              <option>Expiring soon</option>
              <option>Expired</option>
            </select>
            {hasActiveFilters && (
              <button type="button" className="btn" onClick={() => { setSearch(""); setCategory("All categories"); setFilter("All items"); }}>Reset filters</button>
            )}
          </div>
        </div>
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th>Category</th><th>Quantity</th><th>Location</th><th>Best before</th><th>Unit price</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {filteredInventory.map((item) => (
                  <tr key={item.id}>
                    <td><div className="item-name"><span className="food-dot">{emoji[item.category] || "🥬"}</span>{item.name}</div></td>
                    <td>{item.category}</td>
                    <td>{item.quantity} {item.unit}</td>
                    <td>{item.location}</td>
                    <td>{new Date(`${item.expiryDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                    <td>{money(item.purchasePrice)}</td>
                    <td><Status item={item} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 2 }}>
                        <button type="button" aria-label={`Edit ${item.name}`} className="btn btn-ghost" style={{ padding: 6 }} onClick={() => { setEditing(item); setModal("inventory"); }}><Pencil size={14} /></button>
                        <button type="button" aria-label={`Delete ${item.name}`} className="btn btn-ghost" style={{ padding: 6, color: "#b86b5c" }} onClick={() => requestDeleteInventory(item)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredInventory.length && <div className="empty-state">No items match your search. Try another filter or add an item.</div>}
          </div>
        </section>
        {modal === "inventory" && (
          <InventoryModal
            initial={editing}
            categories={inventoryCategories}
            onClose={() => { setModal(null); setEditing(null); }}
            onSave={saveInventory}
          />
        )}
        {renderConfirmModal()}
      </div>
    );
  }

  if (page === "shopping-list") {
    const groups = Array.from(new Set(data.shopping.map((item) => item.category)));
    const total = activeShopping.reduce((sum, item) => sum + item.quantity * item.price, 0);
    const purchasedCount = data.shopping.filter((item) => item.purchased).length;

    return (
      <div className="page-wrap">
        <PageHeader
          title="Shopping list"
          subtitle="Everything you need for your next trip, all in one place."
          action={<button type="button" className="btn btn-primary" onClick={() => setModal("shopping")}><Plus size={15} /> Add item</button>}
        />
        <div className="dashboard-grid" style={{ gridTemplateColumns: "minmax(0,1.5fr) minmax(250px,.8fr)", alignItems: "start" }}>
          <section className="card section-card">
            <div className="section-title">
              <h2>To pick up <span style={{ color: "#8a968e", fontWeight: 400 }}>({activeShopping.length})</span></h2>
              <button type="button" className="btn" style={{ padding: "7px 10px" }} disabled={!purchasedCount} onClick={requestClearPurchased}>Clear checked</button>
            </div>
            {groups.map((group) => (
              <div key={group}>
                <div style={{ fontSize: 10, color: "#87938b", fontWeight: 700, letterSpacing: ".7px", margin: "17px 0 2px" }}>{group.toUpperCase()}</div>
                {data.shopping.filter((item) => item.category === group).map((item) => (
                  <div className="shopping-row" key={item.id}>
                    <input className="check" type="checkbox" aria-label={`Mark ${item.name} purchased`} checked={item.purchased} onChange={() => { void toggleShopping(item.id); }} />
                    <span style={{ fontSize: 17, opacity: item.purchased ? 0.45 : 1 }}>{emoji[item.category] || "🛍️"}</span>
                    <div style={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: 650, textDecoration: item.purchased ? "line-through" : "none", color: item.purchased ? "#9aa39d" : undefined }}>
                      {item.name}
                      <div style={{ color: "#87938b", fontSize: 10, fontWeight: 400, marginTop: 4 }}>{item.quantity} {item.unit}</div>
                    </div>
                    <div className="qty-stepper" aria-label={`Quantity for ${item.name}`}>
                      <button type="button" aria-label={`Decrease quantity for ${item.name}`} disabled={item.quantity <= 1} onClick={() => { void updateShoppingQuantity(item.id, -1); }}><Minus size={11} /></button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label={`Increase quantity for ${item.name}`} onClick={() => { void updateShoppingQuantity(item.id, 1); }}><Plus size={11} /></button>
                    </div>
                    <span style={{ fontSize: 11, color: "#78857d", minWidth: 50, textAlign: "right" }}>{money(item.quantity * item.price)}</span>
                    <button type="button" aria-label={`Remove ${item.name}`} className="btn btn-ghost" style={{ padding: 5, color: "#9b827a" }} onClick={() => { void removeShopping(item.id); }}><X size={14} /></button>
                  </div>
                ))}
              </div>
            ))}
            {!data.shopping.length && <div className="empty-state">Your shopping list is empty. Add your first item to get started.</div>}
          </section>
          <div style={{ display: "grid", gap: 15 }}>
            <section className="card section-card">
              <div className="section-title"><h2>Trip summary</h2><ShoppingBasket size={16} color="#7d9183" /></div>
              <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 13, borderBottom: "1px solid var(--row-line)", fontSize: 12, color: "var(--muted)" }}>
                <span>Items to buy</span><strong style={{ color: "var(--ink)" }}>{activeShopping.length}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", fontSize: 12, color: "var(--muted)" }}>
                <span>Estimated total</span><strong style={{ color: "var(--ink)", fontSize: 19 }}>{money(total)}</strong>
              </div>
              <p style={{ color: "#8a968e", fontSize: 10, margin: "0 0 14px" }}>Estimate based on the prices you&apos;ve entered.</p>
              <button type="button" className="btn btn-primary" style={{ width: "100%" }} disabled={!activeShopping.length} onClick={requestCompleteTrip}><Check size={15} /> Mark trip complete</button>
            </section>
            <section className="card section-card" style={{ background: "#f0f6f0", color: "#1d2b24" }}>
              <div style={{ display: "flex", gap: 10 }}>
                <Leaf size={17} color="#3e805b" />
                <div>
                  <strong style={{ fontSize: 12 }}>A little less food waste</strong>
                  <p style={{ fontSize: 10, color: "#526359", lineHeight: 1.6, margin: "7px 0 0" }}>Some items on your list are already in your pantry. Check inventory before you shop.</p>
                  <Link href="/inventory" style={{ display: "inline-block", color: "#32764f", fontWeight: 700, fontSize: 10, marginTop: 11, textDecoration: "none" }}>Review pantry →</Link>
                </div>
              </div>
            </section>
          </div>
        </div>
        {modal === "shopping" && <ShoppingModal onClose={() => setModal(null)} onSave={addShopping} />}
        {renderConfirmModal()}
      </div>
    );
  }

  if (page === "recipes") {
    const available = new Set(data.inventory.map((item) => item.name.toLowerCase()));
    return (
      <div className="page-wrap">
        <PageHeader title="What's cooking?" subtitle="A little inspiration from what's already in your kitchen." />
        <div className="card section-card" style={{ marginBottom: 18, display: "flex", alignItems: "center", gap: 12, background: "#f0f6f0", color: "#1d2b24" }}>
          <CookingPot color="#3e805b" size={19} />
          <div>
            <strong style={{ fontSize: 12 }}>Made for your pantry</strong>
            <div style={{ color: "#526359", fontSize: 10, marginTop: 3 }}>Recipes are matched against your current inventory.</div>
          </div>
          <span className="badge badge-green" style={{ marginLeft: "auto" }}>{data.inventory.length} ingredients available</span>
        </div>
        <div className="recipe-grid">
          {data.recipes.map((recipe) => {
            const missing = recipe.ingredients.filter((ingredient) => !available.has(ingredient.name.toLowerCase()));
            const isExpanded = openRecipe === recipe.id;
            return (
              <article className="card recipe-card" key={recipe.id}>
                <div className="recipe-art">{recipeEmoji[recipe.id] || "🍽️"}</div>
                <div className="recipe-body">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <h3>{recipe.name}</h3>
                    <span className={`badge ${missing.length ? "badge-yellow" : "badge-green"}`}>{missing.length ? `${missing.length} missing` : "Ready to make"}</span>
                  </div>
                  <p>{recipe.description}</p>
                  <div style={{ display: "flex", gap: 12, color: "var(--muted)", fontSize: 10, marginBottom: 12 }}>
                    <span><Clock3 size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />{recipe.prepTime} min</span>
                    <span><Users size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />{recipe.servings} servings</span>
                  </div>
                  <div>
                    {recipe.ingredients.map((ingredient) => {
                      const inStock = available.has(ingredient.name.toLowerCase());
                      return (
                        <span
                          className="ingredient-chip"
                          key={ingredient.id || ingredient.name}
                          style={{ background: inStock ? "#edf5ee" : "#fff3e5", color: inStock ? "#4c795a" : "#a67639" }}
                        >
                          {inStock ? "✓ " : "+ "}{ingredient.name}
                        </span>
                      );
                    })}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 15 }}>
                    <button type="button" className="btn" onClick={() => setOpenRecipe(isExpanded ? "" : recipe.id)}>
                      {isExpanded ? "Hide steps" : "View steps"} <ChevronDown size={13} />
                    </button>
                    <button type="button" className="btn" onClick={() => setDetailRecipe(recipe)}>
                      Recipe details
                    </button>
                  </div>
                  {isExpanded && <p style={{ minHeight: 0, margin: "12px 0 0", padding: 11, background: "var(--surface-soft)", borderRadius: 8 }}>{recipe.instructions}</p>}
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: "100%", marginTop: 8 }}
                    onClick={() => {
                      if (missing.length) {
                        void addRecipeIngredients(missing);
                      } else {
                        setDetailRecipe(recipe);
                        notify("Enjoy your meal!");
                      }
                    }}
                  >
                    {missing.length ? "Add missing ingredients" : "Let's cook"} <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        {detailRecipe && (
          <Modal
            title={detailRecipe.name}
            subtitle={`${detailRecipe.prepTime} min · ${detailRecipe.servings} servings`}
            onClose={() => setDetailRecipe(null)}
          >
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>{detailRecipe.description}</p>
            <div style={{ marginBottom: 16 }}>
              <strong style={{ fontSize: 12, display: "block", marginBottom: 8 }}>Ingredients</strong>
              {detailRecipe.ingredients.map((ing) => {
                const inStock = available.has(ing.name.toLowerCase());
                return (
                  <div key={ing.id || ing.name} className="shopping-row" style={{ padding: "8px 0" }}>
                    <span className={`badge ${inStock ? "badge-green" : "badge-yellow"}`}>{inStock ? "In pantry" : "Missing"}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, flex: 1 }}>{ing.name}</span>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>{ing.quantity} {ing.unit}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: "var(--surface-soft)", fontSize: 12, lineHeight: 1.7 }}>
              <strong style={{ display: "block", marginBottom: 4 }}>Instructions</strong>
              {detailRecipe.instructions}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setDetailRecipe(null)}>Close</button>
              {detailRecipe.ingredients.some((ing) => !available.has(ing.name.toLowerCase())) && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={async () => {
                    const missing = detailRecipe.ingredients.filter((ing) => !available.has(ing.name.toLowerCase()));
                    await addRecipeIngredients(missing);
                    setDetailRecipe(null);
                  }}
                >
                  Add missing ingredients
                </button>
              )}
            </div>
          </Modal>
        )}
      </div>
    );
  }

  if (page === "household") {
    return (
      <div className="page-wrap">
        <PageHeader title="Your household" subtitle="A shared space for the people and groceries you care about." />
        <section className="card section-card" style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 15, flexWrap: "wrap" }}>
            <div className="avatar" style={{ width: 52, height: 52, borderRadius: 15 }}><HomeIcon /></div>
            <div>
              <h2 style={{ margin: 0, fontSize: 17 }}>{data.household}</h2>
              <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 11 }}>Shared pantry · Created for your home</p>
            </div>
            <button type="button" className="btn" style={{ marginLeft: "auto" }} onClick={() => setModal("edit-household")}><Pencil size={13} /> Edit home</button>
          </div>
        </section>
        <div className="dashboard-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <section className="card section-card">
            <div className="section-title">
              <h2>Household members</h2>
              <button type="button" className="btn" style={{ padding: "7px 10px" }} onClick={() => setModal("invite-member")}><Plus size={13} /> Invite member</button>
            </div>
            {data.members.map((member) => {
              const initials = member.user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
              const isYou = member.user.email.toLowerCase() === data.userEmail.toLowerCase();
              return (
                <div className="shopping-row" key={member.id}>
                  <div className="avatar">{initials}</div>
                  <div style={{ flex: 1, fontSize: 12, fontWeight: 650 }}>
                    {member.user.name}
                    <div style={{ color: "var(--muted)", fontSize: 10, fontWeight: 400, marginTop: 4 }}>
                      {member.role === "ADMIN" ? "Admin" : "Member"}{isYou ? " · You" : ` · ${member.user.email}`}
                    </div>
                  </div>
                  <span className="badge badge-green">Active</span>
                </div>
              );
            })}
          </section>
          <section className="card section-card">
            <div className="section-title"><h2>Shared kitchen</h2><Users size={16} color="#849087" /></div>
            <div style={{ display: "flex", gap: 10, padding: "12px 0", borderBottom: "1px solid var(--row-line)" }}>
              <Package size={17} color="#4d8963" />
              <div style={{ flex: 1 }}><strong style={{ fontSize: 12 }}>Shared inventory</strong><div style={{ color: "var(--muted)", fontSize: 10, marginTop: 4 }}>Everyone can view and update pantry items.</div></div>
              <CheckCircle2 size={16} color="#4d8963" />
            </div>
            <div style={{ display: "flex", gap: 10, padding: "12px 0" }}>
              <ShoppingBasket size={17} color="#4d8963" />
              <div style={{ flex: 1 }}><strong style={{ fontSize: 12 }}>Shared shopping list</strong><div style={{ color: "var(--muted)", fontSize: 10, marginTop: 4 }}>Keep your next grocery trip in sync.</div></div>
              <CheckCircle2 size={16} color="#4d8963" />
            </div>
          </section>
        </div>
        <section className="card section-card" style={{ marginTop: 18 }}>
          <div className="section-title"><h2>Household overview</h2><Link href="/shopping-list">Open shared shopping list →</Link></div>
          <div className="stat-grid">
            <Stat title="Pantry items" value={`${data.inventory.length}`} note="Shared across household" Icon={Package} tint="green" />
            <Stat title="Items to shop" value={`${activeShopping.length}`} note="On your shared list" Icon={ShoppingBasket} tint="yellow" />
            <Stat title="Pantry value" value={money(inventoryValue)} note="Estimated total" Icon={DollarSign} tint="green" />
            <Stat title="Members" value={`${data.members.length}`} note="Everyone is up to date" Icon={Users} tint="green" />
          </div>
        </section>
        {modal === "edit-household" && (
          <HouseholdModal
            initialName={data.household}
            onClose={() => setModal(null)}
            onSave={async (newName) => {
              let syncFailed = false;
              if (dataMode === "api" && data.householdId && data.householdId !== "demo-household") {
                try {
                  const updated = await apiRequest<HouseholdInfo>(`/households/${data.householdId}`, {
                    method: "PATCH",
                    body: JSON.stringify({ name: newName }),
                  });
                  if (updated) {
                    setData((current) => ({ ...current, household: updated.name, members: updated.members || current.members }));
                  }
                } catch (error) {
                  if (error instanceof ApiUnavailableError) {
                    syncFailed = true;
                    setDataMode("fallback");
                  } else {
                    return error instanceof Error ? error.message : "Could not update household.";
                  }
                }
              }
              setData((current) => ({ ...current, household: newName }));
              setModal(null);
              notify(syncFailed ? "Updated locally; API sync failed" : "Household name updated");
            }}
          />
        )}
        {modal === "invite-member" && (
          <InviteMemberModal
            onClose={() => setModal(null)}
            onInvite={async (email) => {
              if (dataMode !== "api" || !data.householdId || data.householdId === "demo-household") {
                return "Sign in with an API-connected account to add registered household members.";
              }
              try {
                const updated = await apiRequest<HouseholdInfo>(`/households/${data.householdId}/members`, {
                  method: "POST",
                  body: JSON.stringify({ email }),
                });
                if (updated?.members) {
                  setData((current) => ({ ...current, members: updated.members }));
                }
                setModal(null);
                notify(`Added ${email} to ${data.household}`);
              } catch (error) {
                return error instanceof Error ? error.message : "Could not add member.";
              }
            }}
          />
        )}
      </div>
    );
  }

  if (page === "about") return <AboutPage />;

  return <SettingsPage onConfirmSignOut={() => setConfirmState({
    title: "Sign out of Gather",
    message: dataMode === "api" ? "Sign out of your account on this device?" : "Sign out? Your local demo pantry data will reset to defaults.",
    confirmLabel: "Sign out",
    onConfirm: signOut,
  })} confirmModal={renderConfirmModal()} />;
}

function HomeIcon() { return <Leaf size={20} />; }

function Stat({ title, value, note, Icon, tint }: { title: string; value: string; note: string; Icon: React.ComponentType<{ size?: number }>; tint: string }) {
  const background = tint === "red" ? "#fff0eb" : tint === "yellow" ? "#fff4df" : "#edf6f0";
  const color = tint === "red" ? "#bd654a" : tint === "yellow" ? "#aa7e26" : "#327950";
  return <div className="card stat-card"><div className="stat-top"><span>{title}</span><span className="stat-icon" style={{ background, color }}><Icon size={16} /></span></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>;
}

function Alert({ icon, color, title, detail, action, onClick }: { icon: React.ReactNode; color: string; title: string; detail: string; action?: string; onClick?: () => void }) {
  return <div className="alert-row"><span className="alert-icon" style={{ background: color, color: "#9a7140" }}>{icon}</span><div className="alert-copy"><strong>{title}</strong><small>{detail}</small></div>{action && <button type="button" onClick={onClick} style={{ color: "#32764f", background: "transparent", border: 0, fontSize: 10, fontWeight: 700, whiteSpace: "nowrap" }}>{action}</button>}</div>;
}

function InventoryModal({
  initial, categories, onClose, onSave,
}: {
  initial: InventoryItem | null;
  categories: string[];
  onClose: () => void;
  onSave: (item: Omit<InventoryItem, "id">) => Promise<string | void>;
}) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: initial?.name || "",
    category: initial?.category || "Produce",
    quantity: String(initial?.quantity ?? 1),
    unit: initial?.unit || "pcs",
    minimumStock: String(initial?.minimumStock ?? 1),
    purchasePrice: String(initial?.purchasePrice ?? 0),
    expiryDate: initial?.expiryDate || defaultExpiryDate(),
    location: initial?.location || "Pantry",
  });
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const qty = Number(form.quantity);
    const minStock = Number(form.minimumStock);
    const price = Number(form.purchasePrice);
    if (!form.name.trim() || !form.unit.trim() || !form.expiryDate || Number.isNaN(qty) || qty <= 0 || Number.isNaN(minStock) || minStock < 0 || Number.isNaN(price) || price < 0) {
      setError("Enter an item name, unit, positive quantity, valid minimum stock/price, and expiry date.");
      return;
    }
    setSaving(true);
    try {
      const saveError = await onSave({
        name: form.name.trim(),
        category: form.category,
        quantity: qty,
        unit: form.unit.trim(),
        minimumStock: minStock,
        purchasePrice: price,
        expiryDate: form.expiryDate,
        location: form.location.trim() || "Pantry",
      });
      if (saveError) setError(saveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Edit item" : "Add pantry item"} subtitle="Keep your kitchen inventory up to date." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Item name" wide><input autoFocus required value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Rolled oats" /></Field>
          <Field label="Category"><select value={form.category} onChange={(event) => update("category", event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Storage location"><input value={form.location} onChange={(event) => update("location", event.target.value)} placeholder="Pantry, fridge..." /></Field>
          <Field label="Quantity"><input type="number" step="any" min="0.01" required value={form.quantity} onChange={(event) => update("quantity", event.target.value)} /></Field>
          <Field label="Unit"><input required value={form.unit} onChange={(event) => update("unit", event.target.value)} placeholder="pcs, kg, L" /></Field>
          <Field label="Minimum stock"><input type="number" step="any" min="0" required value={form.minimumStock} onChange={(event) => update("minimumStock", event.target.value)} /></Field>
          <Field label="Purchase price ($)"><input type="number" min="0" step="0.01" required value={form.purchasePrice} onChange={(event) => update("purchasePrice", event.target.value)} /></Field>
          <Field label="Best before"><input type="date" required value={form.expiryDate} onChange={(event) => update("expiryDate", event.target.value)} /></Field>
        </div>
        {error && <p role="alert" style={{ color: "#b95742", fontSize: 11, marginTop: 12 }}>{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Saving..." : (initial ? "Save changes" : "Add to inventory")}</button>
        </div>
      </form>
    </Modal>
  );
}

function ShoppingModal({ onClose, onSave }: { onClose: () => void; onSave: (item: Omit<ShoppingItem, "id" | "purchased">) => Promise<string | void> }) {
  const [form, setForm] = useState({ name: "", category: "Produce", quantity: "1", unit: "pcs", price: "0" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!form.name.trim()) {
      setError("Enter an item name.");
      return;
    }
    setSaving(true);
    try {
      const saveError = await onSave({
        name: form.name.trim(),
        category: form.category,
        quantity: Math.max(1, Number(form.quantity) || 1),
        unit: form.unit.trim() || "pcs",
        price: Math.max(0, Number(form.price) || 0),
      });
      if (saveError) setError(saveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add to shopping list" subtitle="Add an item to your next grocery trip." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Item name" wide><input autoFocus required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Bananas" /></Field>
          <Field label="Category"><select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>{["Produce", "Dairy & alternatives", "Bakery", "Pantry", "Meat", "Household"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Quantity"><input type="number" min="1" step="any" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} /></Field>
          <Field label="Unit"><input value={form.unit} onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))} /></Field>
          <Field label="Estimated price ($)"><input type="number" step="0.01" min="0" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} /></Field>
        </div>
        {error && <p role="alert" style={{ color: "#b95742", fontSize: 11, marginTop: 12 }}>{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" disabled={saving}><Plus size={14} /> {saving ? "Adding..." : "Add item"}</button>
        </div>
      </form>
    </Modal>
  );
}

function HouseholdModal({ initialName, onClose, onSave }: { initialName: string; onClose: () => void; onSave: (name: string) => Promise<string | void> }) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Household name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const err = await onSave(name.trim());
      if (err) setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Rename household" subtitle="Update the shared name for your home." onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Household name"><input autoFocus required minLength={2} value={name} onChange={(event) => setName(event.target.value)} /></Field>
        {error && <p role="alert" style={{ color: "#b95742", fontSize: 11, marginTop: 12 }}>{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save name"}</button>
        </div>
      </form>
    </Modal>
  );
}

function InviteMemberModal({ onClose, onInvite }: { onClose: () => void; onInvite: (email: string) => Promise<string | void> }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError("Enter a valid email address.");
      return;
    }
    setSaving(true);
    try {
      const err = await onInvite(email.trim());
      if (err) setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add household member" subtitle="Add a registered Gather user by their email address." onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Member email"><input type="email" autoFocus required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="member@example.com" /></Field>
        {error && <p role="alert" style={{ color: "#b95742", fontSize: 11, marginTop: 12 }}>{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Adding..." : "Add member"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return <div className="field" style={wide ? { gridColumn: "1 / -1" } : undefined}><label>{label}</label>{children}</div>;
}

function SettingsPage({ onConfirmSignOut, confirmModal }: { onConfirmSignOut: () => void; confirmModal: React.ReactNode }) {
  const { data, setData, notify, dataMode, setDataMode } = useDemo();
  const [name, setName] = useState(data.userName);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(data.userName);
  }, [data.userName]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      notify("Name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    let syncFailed = false;
    try {
      if (dataMode === "api") {
        try {
          await apiRequest("/users/me", { method: "PATCH", body: JSON.stringify({ name: trimmed }) });
        } catch (error) {
          if (error instanceof ApiUnavailableError) {
            syncFailed = true;
            setDataMode("fallback");
          } else {
            notify(error instanceof Error ? error.message : "Could not save profile.");
            return;
          }
        }
      }
      setData((current) => ({
        ...current,
        userName: trimmed,
        members: current.members.map((member) =>
          member.user.email.toLowerCase() === current.userEmail.toLowerCase()
            ? { ...member, user: { ...member.user, name: trimmed } }
            : member,
        ),
      }));
      notify(syncFailed ? "Saved locally; API sync failed" : "Your settings have been saved");
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-wrap">
      <PageHeader title="Settings" subtitle="Make Gather feel like home." />
      <div style={{ maxWidth: 760, display: "grid", gap: 17 }}>
        <form className="card section-card" onSubmit={save}>
          <div className="section-title"><h2>Your profile</h2><Users size={16} color="#869188" /></div>
          <div className="form-grid">
            <Field label="Full name"><input minLength={2} required value={name} onChange={(event) => setName(event.target.value)} /></Field>
            <Field label="Email address"><input type="email" value={data.userEmail} readOnly /></Field>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 18 }} type="submit" disabled={saving}>
            {saved ? <Check size={14} /> : null}{saving ? "Saving..." : saved ? "Saved" : "Save profile"}
          </button>
        </form>
        <section className="card section-card">
          <div className="section-title"><h2>Appearance</h2><Leaf size={16} color="#869188" /></div>
          <p style={{ color: "var(--muted)", fontSize: 11, margin: "0 0 14px" }}>Choose how Gather looks on this device.</p>
          <div style={{ display: "flex", gap: 10 }}>
            {["Light", "Dark", "System"].map((theme) => (
              <button
                type="button"
                key={theme}
                className={`btn ${data.theme === theme ? "btn-primary" : ""}`}
                onClick={() => { setData((current) => ({ ...current, theme })); notify(`${theme} theme selected`); }}
              >
                {theme}
              </button>
            ))}
          </div>
        </section>
        <section className="card section-card">
          <div className="section-title">
            <h2>{dataMode === "api" ? "Connected account" : "Demo account"}</h2>
            <span className={`badge ${dataMode === "api" ? "badge-green" : "badge-yellow"}`}>
              {dataMode === "api" ? "PostgreSQL synced" : "Local demo"}
            </span>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 11, lineHeight: 1.7 }}>
            {dataMode === "api"
              ? "Your pantry inventory, shopping list, household, and profile are synced with PostgreSQL."
              : "Your data is currently saved in this browser only. Sign in on the login page to connect to PostgreSQL."}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {dataMode !== "api" && <Link href="/login" className="btn btn-primary" style={{ textDecoration: "none" }}>Sign in</Link>}
            <button type="button" className="btn" onClick={onConfirmSignOut}>Sign out</button>
          </div>
        </section>
      </div>
      {confirmModal}
    </div>
  );
}

function AboutPage() {
  const technologies = ["Next.js", "React", "Tailwind CSS", "NestJS", "Prisma", "PostgreSQL"];
  return (
    <div className="page-wrap">
      <PageHeader title="About Gather" subtitle="A thoughtful home for your grocery planning and pantry management." />
      <section className="card section-card" style={{ maxWidth: 850, padding: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <div className="brand-mark"><Leaf size={20} /></div>
          <div><div style={{ fontSize: 20, fontWeight: 750, letterSpacing: "-.5px" }}>Gather</div><div style={{ color: "var(--muted)", fontSize: 11, marginTop: 4 }}>Smart Grocery List & Inventory Manager</div></div>
        </div>
        <div style={{ maxWidth: 650 }}>
          <h2 style={{ margin: "0 0 9px", fontSize: 17 }}>A little more ease in your kitchen.</h2>
          <p style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.8, margin: "0 0 22px" }}>
            Gather helps households keep track of pantry inventory, reduce food waste, organize shared shopping and find recipes based on ingredients they already have.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, marginBottom: 22 }}>
            <div style={{ padding: 15, background: "var(--surface-soft)", borderRadius: 10 }}><div style={{ color: "var(--muted)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".7px" }}>Developed by</div><strong style={{ display: "block", marginTop: 7, fontSize: 13 }}>Vinod Kuwar</strong></div>
            <div style={{ padding: 15, background: "var(--surface-soft)", borderRadius: 10 }}><div style={{ color: "var(--muted)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".7px" }}>Application</div><strong style={{ display: "block", marginTop: 7, fontSize: 13 }}>Gather</strong></div>
          </div>
          <div style={{ color: "var(--muted)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".7px", marginBottom: 9 }}>Built with</div>
          <div>{technologies.map((technology) => <span className="ingredient-chip" key={technology} style={{ fontSize: 10, padding: "7px 10px", marginBottom: 6 }}>{technology}</span>)}</div>
        </div>
        <div style={{ borderTop: "1px solid var(--line)", marginTop: 24, paddingTop: 16, color: "var(--muted)", fontSize: 10 }}>Copyright © 2026 Vinod Kuwar</div>
      </section>
    </div>
  );
}
