"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell, Check, ChevronDown, CircleHelp, ClipboardList, Home, Info, Leaf,
  Menu, Package, Plus, Settings, ShoppingBasket, Sparkles, Users, X,
} from "lucide-react";
import { ApiResponseError, ApiUnavailableError, apiConfigured, apiRequest } from "@/lib/api-client";

export type InventoryItem = {
  id: string; name: string; category: string; quantity: number; unit: string;
  minimumStock: number; purchasePrice: number; expiryDate: string; location: string;
};
export type ShoppingItem = {
  id: string; name: string; quantity: number; unit: string; category: string;
  purchased: boolean; price: number;
};
export type RecipeIngredient = {
  id: string; name: string; quantity: number; unit: string;
};
export type RecipeItem = {
  id: string; name: string; description: string; instructions: string;
  prepTime: number; servings: number; ingredients: RecipeIngredient[];
};
export type HouseholdMemberInfo = {
  id: string; role: string; user: { id: string; name: string; email: string };
};
export type HouseholdInfo = {
  id: string; name: string; members: HouseholdMemberInfo[];
};
export type DashboardSummary = {
  totalItems: number;
  lowStockCount: number;
  expiringSoonCount: number;
  shoppingListCount: number;
  inventoryValue: number;
  recentActivity: { id: string; description: string; createdAt: string }[];
};
type DemoState = {
  inventory: InventoryItem[];
  shopping: ShoppingItem[];
  householdId: string;
  household: string;
  members: HouseholdMemberInfo[];
  recipes: RecipeItem[];
  userName: string;
  userEmail: string;
  theme: string;
  dashboard: DashboardSummary | null;
};

const demoRecipes: RecipeItem[] = [
  {
    id: "creamy-tomato-penne",
    name: "Creamy tomato penne",
    description: "A cozy, weeknight pasta with fresh tomatoes and a silky sauce.",
    instructions: "Boil penne until al dente. Saute tomatoes in olive oil, fold in baby spinach, then toss with pasta and a splash of pasta water.",
    prepTime: 25,
    servings: 2,
    ingredients: [
      { id: "ri1", name: "Penne pasta", quantity: 200, unit: "g" },
      { id: "ri2", name: "Cherry tomatoes", quantity: 1, unit: "box" },
      { id: "ri3", name: "Olive oil", quantity: 1, unit: "tbsp" },
      { id: "ri4", name: "Baby spinach", quantity: 1, unit: "handful" },
    ],
  },
  {
    id: "green-goddess-toast",
    name: "Green goddess toast",
    description: "Crunchy sourdough topped with creamy avocado and greens.",
    instructions: "Toast sourdough. Mash ripe avocado with a squeeze of lemon, season, and layer with baby spinach.",
    prepTime: 10,
    servings: 2,
    ingredients: [
      { id: "ri5", name: "Sourdough bread", quantity: 2, unit: "slices" },
      { id: "ri6", name: "Avocados", quantity: 1, unit: "pcs" },
      { id: "ri7", name: "Baby spinach", quantity: 1, unit: "handful" },
      { id: "ri8", name: "Lemon", quantity: 1, unit: "pcs" },
    ],
  },
  {
    id: "garden-omelette",
    name: "Garden omelette",
    description: "Fluffy eggs packed with fresh greens and cherry tomatoes.",
    instructions: "Whisk eggs with milk. Cook gently in a buttered pan, add spinach and tomatoes, fold and serve warm.",
    prepTime: 15,
    servings: 1,
    ingredients: [
      { id: "ri9", name: "Free-range eggs", quantity: 2, unit: "pcs" },
      { id: "ri10", name: "Baby spinach", quantity: 1, unit: "handful" },
      { id: "ri11", name: "Cherry tomatoes", quantity: 5, unit: "pcs" },
      { id: "ri12", name: "Whole milk", quantity: 2, unit: "tbsp" },
    ],
  },
];

const initialState: DemoState = {
  userName: "Vinod Kuwar",
  userEmail: "demo@gather.app",
  householdId: "demo-household",
  household: "The Morgan Home",
  members: [
    { id: "m1", role: "ADMIN", user: { id: "u1", name: "Vinod Kuwar", email: "demo@gather.app" } },
    { id: "m2", role: "MEMBER", user: { id: "u2", name: "Sam Morgan", email: "sam@gather.app" } },
  ],
  recipes: demoRecipes,
  theme: "Light",
  dashboard: null,
  inventory: [
    { id: "i1", name: "Avocados", category: "Produce", quantity: 2, unit: "pcs", minimumStock: 3, purchasePrice: 1.25, expiryDate: "2026-12-09", location: "Fruit bowl" },
    { id: "i2", name: "Whole milk", category: "Dairy", quantity: 1, unit: "L", minimumStock: 1, purchasePrice: 2.49, expiryDate: "2026-12-08", location: "Fridge" },
    { id: "i3", name: "Sourdough bread", category: "Bakery", quantity: 1, unit: "loaf", minimumStock: 1, purchasePrice: 4.5, expiryDate: "2026-12-07", location: "Counter" },
    { id: "i4", name: "Free-range eggs", category: "Dairy", quantity: 8, unit: "pcs", minimumStock: 4, purchasePrice: 4.25, expiryDate: "2026-12-18", location: "Fridge" },
    { id: "i5", name: "Baby spinach", category: "Produce", quantity: 1, unit: "bag", minimumStock: 1, purchasePrice: 3.49, expiryDate: "2026-12-11", location: "Fridge" },
    { id: "i6", name: "Penne pasta", category: "Pantry", quantity: 3, unit: "packs", minimumStock: 1, purchasePrice: 2.1, expiryDate: "2027-06-30", location: "Pantry" },
    { id: "i7", name: "Cherry tomatoes", category: "Produce", quantity: 1, unit: "box", minimumStock: 2, purchasePrice: 3.2, expiryDate: "2026-12-12", location: "Fridge" },
    { id: "i8", name: "Olive oil", category: "Pantry", quantity: 1, unit: "bottle", minimumStock: 1, purchasePrice: 8.75, expiryDate: "2027-08-01", location: "Pantry" },
  ],
  shopping: [
    { id: "s1", name: "Oat milk", quantity: 2, unit: "cartons", category: "Dairy & alternatives", purchased: false, price: 3.4 },
    { id: "s2", name: "Avocados", quantity: 3, unit: "pcs", category: "Produce", purchased: false, price: 1.25 },
    { id: "s3", name: "Lemons", quantity: 4, unit: "pcs", category: "Produce", purchased: false, price: 0.6 },
    { id: "s4", name: "Dish soap", quantity: 1, unit: "bottle", category: "Household", purchased: true, price: 3.99 },
  ],
};

type DemoContextValue = {
  data: DemoState;
  setData: React.Dispatch<React.SetStateAction<DemoState>>;
  notify: (message: string) => void;
  dataMode: "demo" | "api" | "fallback" | "error";
  setDataMode: React.Dispatch<React.SetStateAction<DemoContextValue["dataMode"]>>;
  apiMessage: string;
  quickAddVersion: number;
  quickAddTarget: "inventory" | "shopping-list";
  completeQuickAdd: () => void;
  refreshData: () => Promise<void>;
  signOut: () => void;
};
const DemoContext = createContext<DemoContextValue | null>(null);
export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside AppShell");
  return context;
}

const nav = [
  { section: "OVERVIEW", items: [{ href: "/dashboard", label: "Dashboard", Icon: Home }] },
  { section: "YOUR KITCHEN", items: [
    { href: "/inventory", label: "Inventory", Icon: Package },
    { href: "/shopping-list", label: "Shopping list", Icon: ShoppingBasket },
    { href: "/recipes", label: "Recipes", Icon: ClipboardList },
  ] },
  { section: "HOUSEHOLD", items: [
    { href: "/household", label: "Household", Icon: Users },
    { href: "/settings", label: "Settings", Icon: Settings },
  ] },
  { section: "ABOUT", items: [{ href: "/about", label: "About Gather", Icon: Info }] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [data, setData] = useState(initialState);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [dataMode, setDataMode] = useState<DemoContextValue["dataMode"]>("demo");
  const [apiMessage, setApiMessage] = useState("");
  const [quickAddVersion, setQuickAddVersion] = useState(0);
  const [quickAddTarget, setQuickAddTarget] = useState<DemoContextValue["quickAddTarget"]>("inventory");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("gather-demo-state");
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DemoState>;
        const stored: DemoState = {
          ...initialState,
          ...parsed,
          members: Array.isArray(parsed.members) && parsed.members.length ? parsed.members : initialState.members,
          recipes: Array.isArray(parsed.recipes) && parsed.recipes.length ? parsed.recipes : initialState.recipes,
        };
        if (stored.userName === "Alex Morgan") stored.userName = "Vinod Kuwar";
        setData(stored);
      }
    } catch (error) {
      console.error("Could not load local demo data:", error);
    }
  }, []);

  const loadApiData = useCallback(async () => {
    if (!apiConfigured() || !window.localStorage.getItem("gather-api-token")) {
      setDataMode("demo");
      return;
    }
    try {
      const [profile, inventory, shopping, dashboard, households, recipes] = await Promise.all([
        apiRequest<{ id: string; name: string; email: string; members: { household: { id: string; name: string } }[] }>("/auth/profile"),
        apiRequest<(InventoryItem & { expiryDate: string })[]>("/inventory"),
        apiRequest<(ShoppingItem & { price?: number })[]>("/shopping-list"),
        apiRequest<DashboardSummary>("/dashboard"),
        apiRequest<HouseholdInfo[]>("/households"),
        apiRequest<RecipeItem[]>("/recipes"),
      ]);
      if (!profile && !inventory && !shopping && !dashboard) return;
      const primaryHousehold = households?.[0];
      setData((current) => ({
        ...current,
        ...(profile ? {
          userName: profile.name,
          userEmail: profile.email,
          household: primaryHousehold?.name || profile.members[0]?.household.name || current.household,
          householdId: primaryHousehold?.id || profile.members[0]?.household.id || current.householdId,
        } : {}),
        ...(primaryHousehold?.members ? { members: primaryHousehold.members } : {}),
        ...(inventory ? { inventory: inventory.map((item) => ({ ...item, expiryDate: item.expiryDate.slice(0, 10) })) } : {}),
        ...(shopping ? {
          shopping: shopping.map((item) => ({
            ...item,
            price: item.price && item.price > 0 ? item.price : (current.shopping.find((saved) => saved.name === item.name)?.price ?? 0),
          })),
        } : {}),
        ...(dashboard ? { dashboard } : {}),
        ...(recipes?.length ? { recipes } : {}),
      }));
      setDataMode("api");
      setApiMessage("");
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        setDataMode("fallback");
        setToast("API unavailable. Using browser demo data.");
      } else if (error instanceof ApiResponseError && error.status === 401) {
        window.localStorage.removeItem("gather-api-token");
        window.localStorage.removeItem("gather-demo-user");
        setDataMode("demo");
        setApiMessage("");
        setToast("Session expired. Please sign in again.");
        router.push("/login");
      } else {
        const message = error instanceof Error ? error.message : "Unknown API error.";
        setDataMode("error");
        setApiMessage(message);
        setToast(`API request failed: ${message}`);
      }
    }
  }, [router]);

  useEffect(() => {
    setSidebarOpen(false);
    setProfileMenuOpen(false);
    setNotificationsOpen(false);
    void loadApiData();
  }, [pathname, loadApiData]);

  useEffect(() => {
    window.localStorage.setItem("gather-demo-state", JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
      const isDark = data.theme === "Dark" || (data.theme === "System" && prefersDark);
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
    };
    applyTheme();
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    media?.addEventListener?.("change", applyTheme);
    return () => media?.removeEventListener?.("change", applyTheme);
  }, [data.theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (profileMenuOpen && profileRef.current && !profileRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (notificationsOpen && notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        setProfileMenuOpen(false);
        setNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileMenuOpen, notificationsOpen]);

  const signOut = useCallback(() => {
    window.localStorage.removeItem("gather-api-token");
    window.localStorage.removeItem("gather-demo-user");
    setData(initialState);
    setDataMode("demo");
    setApiMessage("");
    setProfileMenuOpen(false);
    setSidebarOpen(false);
    setToast("You have been signed out");
    router.push("/login");
  }, [router]);

  const contextValue = useMemo(() => ({
    data,
    setData,
    notify: setToast,
    dataMode,
    setDataMode,
    apiMessage,
    quickAddVersion,
    quickAddTarget,
    completeQuickAdd: () => setQuickAddVersion(0),
    refreshData: loadApiData,
    signOut,
  }), [data, dataMode, apiMessage, quickAddVersion, quickAddTarget, loadApiData, signOut]);

  const isAuth = pathname === "/login" || pathname === "/register";
  const pageName = pathname.split("/")[1]?.replace("-", " ") || "Dashboard";
  const title = pageName.charAt(0).toUpperCase() + pageName.slice(1);
  const requestQuickAdd = () => {
    const target = pathname === "/shopping-list" ? "shopping-list" : "inventory";
    setSidebarOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
    setQuickAddTarget(target);
    setQuickAddVersion((version) => version + 1);
    if (pathname !== (target === "shopping-list" ? "/shopping-list" : "/inventory")) {
      router.push(target === "shopping-list" ? "/shopping-list" : "/inventory");
    }
  };

  if (isAuth) return <DemoContext.Provider value={contextValue}>{children}</DemoContext.Provider>;

  const expiringAlerts = data.inventory.filter((item) => {
    const days = Math.ceil((new Date(`${item.expiryDate}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
    return days <= 3;
  });

  return (
    <DemoContext.Provider value={contextValue}>
      <div className="app-layout">
        {sidebarOpen && <button type="button" aria-label="Close menu overlay" onClick={() => setSidebarOpen(false)} className="mobile-overlay" />}
        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="brand" style={{ justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <div className="brand-mark"><Leaf size={19} /></div>
              <span>gather<span style={{ color: "#7d9584" }}>.</span></span>
            </div>
            <button type="button" className="btn btn-ghost mobile-menu" aria-label="Close menu" onClick={() => setSidebarOpen(false)} style={{ padding: 6 }}><X size={17} /></button>
          </div>
          {nav.map((group) => <div key={group.section} style={{ marginBottom: 25 }}>
            <div className="nav-label">{group.section}</div>
            {group.items.map(({ href, label, Icon }) => <Link key={href} href={href} onClick={() => setSidebarOpen(false)} className={`nav-link ${pathname === href ? "active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} />{label}
              {href === "/shopping-list" && data.shopping.filter((item) => !item.purchased).length > 0 && <span style={{ marginLeft: "auto", fontSize: 10, background: pathname === href ? "#d7ebdd" : "#f0f3f0", color: "#237a57", borderRadius: 20, padding: "3px 7px" }}>{data.shopping.filter((item) => !item.purchased).length}</span>}
            </Link>)}
          </div>)}
          <div className="sidebar-bottom">
            <Link href="/settings" onClick={() => setSidebarOpen(false)} className={`nav-link ${pathname === "/settings" ? "active" : ""}`}><CircleHelp size={17} />Help & support</Link>
            <div style={{ position: "relative" }} ref={profileRef}>
              <button type="button" className="household-card" aria-label="Open profile menu" aria-expanded={profileMenuOpen} onClick={() => { setNotificationsOpen(false); setProfileMenuOpen((open) => !open); }} style={{ width: "100%", border: 0, textAlign: "left" }}>
                <div className="avatar">{(data.userName || "G").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}</div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{data.userName}</div>
                  <div style={{ fontSize: 10, color: "#819087", marginTop: 4 }}>{dataMode === "api" ? "Connected account" : "Demo profile"}</div>
                </div>
                <ChevronDown size={14} color="#849087" style={{ marginLeft: "auto" }} />
              </button>
              {profileMenuOpen && <div role="menu" className="popover" style={{ position: "absolute", bottom: "calc(100% + 8px)", left: 0, right: 0, padding: 6, zIndex: 30 }}>
                <Link role="menuitem" href="/settings" className="nav-link" onClick={() => { setProfileMenuOpen(false); setSidebarOpen(false); }}><Settings size={15} />Profile settings</Link>
                <button role="menuitem" type="button" className="nav-link" onClick={signOut} style={{ border: 0, background: "transparent", textAlign: "left" }}><X size={15} />Sign out</button>
              </div>}
            </div>
            <div style={{ fontSize: 9, color: "#a2aaa4", padding: "13px 10px 0" }}>
              GATHER HOME · {dataMode === "api" ? "API CONNECTED" : dataMode === "fallback" ? "OFFLINE DEMO" : "DEMO MODE"}
            </div>
          </div>
        </aside>
        <main className="app-main">
          <header className="topbar">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button type="button" className="btn btn-ghost mobile-menu" aria-label="Open menu" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>
              <div className="hide-mobile" style={{ fontSize: 12, color: "#87938b" }}>Your home <span style={{ margin: "0 6px" }}>/</span><strong style={{ color: "var(--ink)", fontWeight: 650 }}>{title}</strong></div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
              <span className="hide-mobile" style={{ display: "flex", alignItems: "center", gap: 6, color: "#87938b", fontSize: 11 }}><Sparkles size={14} color="#b88e44" /> Your pantry, in sync</span>
              <div style={{ position: "relative" }} ref={notificationsRef}>
                <button type="button" aria-label="Notifications" aria-expanded={notificationsOpen} className="btn" style={{ padding: 8, position: "relative" }} onClick={() => { setProfileMenuOpen(false); setNotificationsOpen((open) => !open); }}>
                  <Bell size={16} />
                  {expiringAlerts.length > 0 && <span style={{ position: "absolute", right: 7, top: 6, width: 5, height: 5, borderRadius: "50%", background: "#df845f" }} />}
                </button>
                {notificationsOpen && <div role="dialog" aria-label="Notifications" className="popover" style={{ position: "absolute", right: 0, top: "calc(100% + 10px)", zIndex: 40, width: 280, padding: 15 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <strong style={{ fontSize: 12 }}>Notifications</strong>
                    <button type="button" className="btn btn-ghost" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)} style={{ padding: 4 }}><X size={13} /></button>
                  </div>
                  {expiringAlerts.slice(0, 4).map((item) => {
                    const days = Math.ceil((new Date(`${item.expiryDate}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
                    return <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--row-line)", fontSize: 11 }}>
                      <strong>{item.name} {days < 0 ? "has expired" : "expires soon"}</strong>
                      <div style={{ color: "#829087", marginTop: 4 }}>Check your inventory and plan to use it.</div>
                    </div>;
                  })}
                  {!expiringAlerts.length && <p style={{ color: "#829087", fontSize: 11 }}>You&apos;re all caught up.</p>}
                  <Link href="/inventory" className="nav-link" onClick={() => setNotificationsOpen(false)} style={{ color: "var(--green)", paddingLeft: 0 }}>Review inventory</Link>
                </div>}
              </div>
              <button type="button" className="btn btn-primary" style={{ padding: "9px 12px" }} onClick={requestQuickAdd}><Plus size={15} /> <span className="hide-mobile">Quick add</span></button>
            </div>
          </header>
          {children}
          <footer className="app-footer">Developed by Vinod Kuwar <span>·</span> © 2026 Vinod Kuwar</footer>
        </main>
      </div>
      {toast && <div role="status" className="toast"><Check size={15} style={{ display: "inline", marginRight: 7, verticalAlign: "middle" }} />{toast}</div>}
    </DemoContext.Provider>
  );
}
