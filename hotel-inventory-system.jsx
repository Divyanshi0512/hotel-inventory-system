import { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Package, ArrowLeftRight, Shirt, Truck, ShoppingCart,
  FileBarChart, AlertTriangle, Plus, X, TrendingUp, TrendingDown,
  CheckCircle2, Droplet, UtensilsCrossed, Sparkles, Menu, Trash2, RotateCcw
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

// ---------- Seed data ----------
const CATEGORY_META = {
  Housekeeping: { icon: Sparkles, color: "#B98D4C" },
  Toiletries: { icon: Droplet, color: "#7FA3A8" },
  Kitchen: { icon: UtensilsCrossed, color: "#C1483A" },
};

const seedItems = [
  { id: "I001", name: "Bath Towels", category: "Housekeeping", unit: "pcs", quantity: 25, minStock: 100, supplierId: "S01" },
  { id: "I002", name: "Bedsheets", category: "Housekeeping", unit: "pcs", quantity: 140, minStock: 80, supplierId: "S01" },
  { id: "I003", name: "Pillow Covers", category: "Housekeeping", unit: "pcs", quantity: 60, minStock: 60, supplierId: "S01" },
  { id: "I004", name: "Soap Bars", category: "Toiletries", unit: "pcs", quantity: 15, minStock: 50, supplierId: "S02" },
  { id: "I005", name: "Shampoo Bottles", category: "Toiletries", unit: "pcs", quantity: 80, minStock: 40, supplierId: "S02" },
  { id: "I006", name: "Tissue Boxes", category: "Toiletries", unit: "pcs", quantity: 34, minStock: 30, supplierId: "S02" },
  { id: "I007", name: "Rice", category: "Kitchen", unit: "kg", quantity: 45, minStock: 25, supplierId: "S03" },
  { id: "I008", name: "Cooking Oil", category: "Kitchen", unit: "l", quantity: 8, minStock: 15, supplierId: "S03" },
  { id: "I009", name: "Coffee Beans", category: "Kitchen", unit: "kg", quantity: 6, minStock: 10, supplierId: "S03" },
];

const seedSuppliers = [
  { id: "S01", name: "Linen & Co.", contact: "98450 21100", products: "Towels, Bedsheets, Pillow Covers" },
  { id: "S02", name: "PureStay Supplies", contact: "98221 90045", products: "Toiletries" },
  { id: "S03", name: "FreshKart Wholesale", contact: "97701 33221", products: "Kitchen provisions" },
];

const seedTransactions = [
  { id: "T001", itemId: "I001", type: "OUT", quantity: 20, date: "2026-07-10", department: "Housekeeping" },
  { id: "T002", itemId: "I004", type: "OUT", quantity: 35, date: "2026-07-11", department: "Housekeeping" },
  { id: "T003", itemId: "I007", type: "IN", quantity: 20, date: "2026-07-12", department: "Kitchen" },
  { id: "T004", itemId: "I008", type: "OUT", quantity: 5, date: "2026-07-13", department: "Kitchen" },
  { id: "T005", itemId: "I002", type: "IN", quantity: 40, date: "2026-07-14", department: "Housekeeping" },
  { id: "T006", itemId: "I009", type: "OUT", quantity: 3, date: "2026-07-15", department: "Kitchen" },
];

const seedLaundry = [
  { id: "L001", itemName: "Bath Towels", dirty: 30, washing: 15, ready: 200, damaged: 4 },
  { id: "L002", itemName: "Bedsheets", dirty: 18, washing: 10, ready: 140, damaged: 2 },
  { id: "L003", itemName: "Pillow Covers", dirty: 12, washing: 5, ready: 90, damaged: 1 },
];

const uid = (p) => `${p}${Math.random().toString(36).slice(2, 7)}`;
const todayStr = () => new Date().toISOString().slice(0, 10);

// ---------- Small UI atoms ----------
function Tag({ children, tone = "brass" }) {
  return <span className={`tag tone-${tone}`}>{children}</span>;
}

function KpiTag({ label, value, sub, tone = "brass" }) {
  return (
    <div className={`kpi-tag tone-${tone}`}>
      <div className="kpi-hole" />
      <div className="kpi-value">{value}</div>
      <div className="kpi-label">{label}</div>
      {sub ? <div className="kpi-sub">{sub}</div> : null}
    </div>
  );
}

function Panel({ title, eyebrow, right, children }) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
          <h2>{title}</h2>
        </div>
        {right}
      </div>
      <div className="panel-body">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ---------- Main App ----------
const NAV = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "inventory", label: "Inventory", icon: Package },
  { key: "stock", label: "Stock In / Out", icon: ArrowLeftRight },
  { key: "laundry", label: "Laundry", icon: Shirt },
  { key: "suppliers", label: "Suppliers", icon: Truck },
  { key: "purchase", label: "Purchase Orders", icon: ShoppingCart },
  { key: "reports", label: "Reports", icon: FileBarChart },
];

const ROLES = ["Admin", "Store Manager", "Housekeeping Manager", "Kitchen Manager"];
const STORAGE_KEY = "hims-data-v1";

export default function App() {
  const [role, setRole] = useState(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("dashboard");
  const [navOpen, setNavOpen] = useState(false);
  const [data, setData] = useState({
    items: seedItems, suppliers: seedSuppliers, transactions: seedTransactions, laundry: seedLaundry,
  });
  const [saveState, setSaveState] = useState("idle");

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        if (res && res.value) setData(JSON.parse(res.value));
      } catch (e) {
        // no saved data yet — keep seed data
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        await window.storage.set(STORAGE_KEY, JSON.stringify(data), false);
        setSaveState("saved");
      } catch (e) {
        setSaveState("error");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [data, ready]);

  const lowStockItems = useMemo(
    () => data.items.filter((i) => i.quantity < i.minStock),
    [data.items]
  );

  async function resetData() {
    const fresh = { items: seedItems, suppliers: seedSuppliers, transactions: seedTransactions, laundry: seedLaundry };
    setData(fresh);
  }

  if (!role) {
    return <LoginGate onLogin={setRole} />;
  }

  return (
    <div className="hims-root">
      <style>{CSS}</style>

      <aside className={`sidebar ${navOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">HK</div>
          <div>
            <div className="brand-title">Harbor &amp; Key</div>
            <div className="brand-sub">Inventory Ledger</div>
          </div>
        </div>

        <nav>
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = view === n.key;
            const count = n.key === "inventory" && lowStockItems.length > 0 ? lowStockItems.length : null;
            return (
              <button
                key={n.key}
                className={`nav-item ${active ? "active" : ""}`}
                onClick={() => { setView(n.key); setNavOpen(false); }}
              >
                <Icon size={17} />
                <span>{n.label}</span>
                {count ? <span className="nav-badge">{count}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="role-chip">
            <div className="role-dot" />
            <div>
              <div className="role-name">{role}</div>
              <button className="link-btn" onClick={() => setRole(null)}>Switch role</button>
            </div>
          </div>
          <div className="save-state">
            {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : saveState === "error" ? "Save failed" : ""}
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setNavOpen((v) => !v)}>
            <Menu size={20} />
          </button>
          <div className="topbar-title">{NAV.find((n) => n.key === view)?.label}</div>
          <button className="ghost-btn" onClick={resetData} title="Reset demo data">
            <RotateCcw size={14} /> Reset demo data
          </button>
        </header>

        <main className="content">
          {view === "dashboard" && <Dashboard data={data} lowStockItems={lowStockItems} />}
          {view === "inventory" && <Inventory data={data} setData={setData} />}
          {view === "stock" && <StockMovements data={data} setData={setData} />}
          {view === "laundry" && <Laundry data={data} setData={setData} />}
          {view === "suppliers" && <Suppliers data={data} setData={setData} />}
          {view === "purchase" && <PurchaseOrders data={data} />}
          {view === "reports" && <Reports data={data} />}
        </main>
      </div>
    </div>
  );
}

function LoginGate({ onLogin }) {
  const [selected, setSelected] = useState(ROLES[0]);
  return (
    <div className="login-root">
      <style>{CSS}</style>
      <div className="login-card">
        <div className="login-mark">HK</div>
        <div className="eyebrow">Harbor &amp; Key Hotel</div>
        <h1>Inventory Ledger</h1>
        <p className="login-copy">Sign in to manage stock, laundry and purchasing across the property.</p>
        <Field label="Sign in as">
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <button className="primary-btn full" onClick={() => onLogin(selected)}>Enter the ledger</button>
        <div className="login-note">Prototype — no password required. Data is saved to your browser session.</div>
      </div>
    </div>
  );
}

// ---------- Dashboard ----------
function Dashboard({ data, lowStockItems }) {
  const totalInventory = data.items.reduce((s, i) => s + i.quantity, 0);
  const pendingLaundry = data.laundry.reduce((s, l) => s + l.dirty + l.washing, 0);
  const damagedLaundry = data.laundry.reduce((s, l) => s + l.damaged, 0);

  const usageByDept = useMemo(() => {
    const map = {};
    data.transactions.filter((t) => t.type === "OUT").forEach((t) => {
      map[t.department] = (map[t.department] || 0) + t.quantity;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data.transactions]);

  const usageByDate = useMemo(() => {
    const map = {};
    data.transactions.forEach((t) => {
      if (!map[t.date]) map[t.date] = { date: t.date, IN: 0, OUT: 0 };
      map[t.date][t.type] += t.quantity;
    });
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  }, [data.transactions]);

  const PIE_COLORS = ["#B98D4C", "#7FA3A8", "#C1483A", "#8B7FC7"];

  return (
    <div className="stack">
      <div className="kpi-row">
        <KpiTag label="Total inventory" value={totalInventory} sub="units on hand" tone="brass" />
        <KpiTag label="Low stock items" value={lowStockItems.length} sub="below minimum" tone="danger" />
        <KpiTag label="Pending laundry" value={pendingLaundry} sub="dirty + washing" tone="teal" />
        <KpiTag label="Damaged items" value={damagedLaundry} sub="written off" tone="danger" />
      </div>

      <div className="grid-2">
        <Panel eyebrow="Movement" title="Stock in / out by day">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={usageByDate}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(217,183,123,0.15)" />
              <XAxis dataKey="date" tick={{ fill: "#8B93A7", fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fill: "#8B93A7", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#1C2B4E", border: "1px solid rgba(217,183,123,0.3)", borderRadius: 8, color: "#F6F1E7" }} />
              <Bar dataKey="IN" fill="#4C8064" radius={[3, 3, 0, 0]} />
              <Bar dataKey="OUT" fill="#C1483A" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel eyebrow="Consumption" title="Usage by department">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={usageByDept} dataKey="value" nameKey="name" outerRadius={90} label>
                {usageByDept.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
              </Pie>
              <Legend wrapperStyle={{ color: "#8B93A7", fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#1C2B4E", border: "1px solid rgba(217,183,123,0.3)", borderRadius: 8, color: "#F6F1E7" }} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel eyebrow="Attention needed" title="Low stock register" right={<Tag tone="danger"><AlertTriangle size={12} /> {lowStockItems.length} flagged</Tag>}>
        {lowStockItems.length === 0 ? (
          <div className="empty">Every item is above its minimum. Nothing to flag today.</div>
        ) : (
          <table className="ledger-table">
            <thead><tr><th>Item</th><th>Category</th><th>On hand</th><th>Minimum</th><th>Status</th></tr></thead>
            <tbody>
              {lowStockItems.map((i) => (
                <tr key={i.id}>
                  <td>{i.name}</td>
                  <td><Tag>{i.category}</Tag></td>
                  <td>{i.quantity} {i.unit}</td>
                  <td>{i.minStock} {i.unit}</td>
                  <td><Tag tone="danger">LOW STOCK</Tag></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

// ---------- Inventory ----------
function Inventory({ data, setData }) {
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState({ name: "", category: "Housekeeping", unit: "pcs", quantity: 0, minStock: 10, supplierId: data.suppliers[0]?.id || "" });

  const items = filter === "All" ? data.items : data.items.filter((i) => i.category === filter);

  function addItem() {
    if (!form.name.trim()) return;
    const item = { id: uid("I"), ...form, quantity: Number(form.quantity), minStock: Number(form.minStock) };
    setData((d) => ({ ...d, items: [...d.items, item] }));
    setForm({ name: "", category: "Housekeeping", unit: "pcs", quantity: 0, minStock: 10, supplierId: data.suppliers[0]?.id || "" });
    setShowAdd(false);
  }

  function removeItem(id) {
    setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }));
  }

  return (
    <div className="stack">
      <Panel
        eyebrow="Stock register"
        title="All inventory items"
        right={
          <div className="row-actions">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option>All</option>
              {Object.keys(CATEGORY_META).map((c) => <option key={c}>{c}</option>)}
            </select>
            <button className="primary-btn" onClick={() => setShowAdd(true)}><Plus size={15} /> Add item</button>
          </div>
        }
      >
        <table className="ledger-table">
          <thead><tr><th>ID</th><th>Item</th><th>Category</th><th>On hand</th><th>Minimum</th><th>Supplier</th><th>Status</th><th /></tr></thead>
          <tbody>
            {items.map((i) => {
              const low = i.quantity < i.minStock;
              const supplier = data.suppliers.find((s) => s.id === i.supplierId);
              const CatIcon = CATEGORY_META[i.category]?.icon || Package;
              return (
                <tr key={i.id}>
                  <td className="mono">{i.id}</td>
                  <td><CatIcon size={14} style={{ marginRight: 6, opacity: 0.7 }} />{i.name}</td>
                  <td><Tag>{i.category}</Tag></td>
                  <td>{i.quantity} {i.unit}</td>
                  <td>{i.minStock} {i.unit}</td>
                  <td>{supplier?.name || "—"}</td>
                  <td>{low ? <Tag tone="danger">LOW STOCK</Tag> : <Tag tone="success">OK</Tag>}</td>
                  <td><button className="icon-btn" onClick={() => removeItem(i.id)}><Trash2 size={15} /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      {showAdd && (
        <Modal title="Add inventory item" onClose={() => setShowAdd(false)}>
          <div className="form-grid">
            <Field label="Item name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Hand Towels" />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {Object.keys(CATEGORY_META).map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Unit">
              <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {["pcs", "kg", "l", "box"].map((u) => <option key={u}>{u}</option>)}
              </select>
            </Field>
            <Field label="Opening quantity">
              <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>
            <Field label="Minimum stock">
              <input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} />
            </Field>
            <Field label="Supplier">
              <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
                {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </div>
          <button className="primary-btn full" onClick={addItem}>Save item</button>
        </Modal>
      )}
    </div>
  );
}

// ---------- Stock In / Out ----------
function StockMovements({ data, setData }) {
  const [type, setType] = useState("OUT");
  const [itemId, setItemId] = useState(data.items[0]?.id || "");
  const [quantity, setQuantity] = useState(1);
  const [department, setDepartment] = useState("Housekeeping");

  function submit() {
    const item = data.items.find((i) => i.id === itemId);
    if (!item || !quantity) return;
    const qty = Number(quantity);
    const delta = type === "IN" ? qty : -qty;
    const newQty = Math.max(0, item.quantity + delta);
    const t = { id: uid("T"), itemId, type, quantity: qty, date: todayStr(), department };
    setData((d) => ({
      ...d,
      items: d.items.map((i) => (i.id === itemId ? { ...i, quantity: newQty } : i)),
      transactions: [t, ...d.transactions],
    }));
    setQuantity(1);
  }

  const recent = data.transactions.slice(0, 12);

  return (
    <div className="stack">
      <Panel eyebrow="Record a movement" title="Stock in / out">
        <div className="form-grid">
          <Field label="Movement type">
            <div className="segmented">
              <button className={type === "IN" ? "active" : ""} onClick={() => setType("IN")}><TrendingUp size={14} /> Stock in</button>
              <button className={type === "OUT" ? "active" : ""} onClick={() => setType("OUT")}><TrendingDown size={14} /> Stock out</button>
            </div>
          </Field>
          <Field label="Item">
            <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
              {data.items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit} on hand)</option>)}
            </select>
          </Field>
          <Field label="Quantity">
            <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
          <Field label="Department">
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              {["Housekeeping", "Kitchen", "Front Office", "Laundry"].map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
        </div>
        <button className="primary-btn full" onClick={submit}>Record {type === "IN" ? "stock in" : "stock out"}</button>
      </Panel>

      <Panel eyebrow="Recent activity" title="Transaction log">
        <table className="ledger-table">
          <thead><tr><th>ID</th><th>Item</th><th>Type</th><th>Qty</th><th>Department</th><th>Date</th></tr></thead>
          <tbody>
            {recent.map((t) => {
              const item = data.items.find((i) => i.id === t.itemId);
              return (
                <tr key={t.id}>
                  <td className="mono">{t.id}</td>
                  <td>{item?.name || "—"}</td>
                  <td>{t.type === "IN" ? <Tag tone="success">IN</Tag> : <Tag tone="danger">OUT</Tag>}</td>
                  <td>{t.quantity} {item?.unit}</td>
                  <td>{t.department}</td>
                  <td className="mono">{t.date}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

// ---------- Laundry ----------
function Laundry({ data, setData }) {
  function adjust(id, field, delta) {
    setData((d) => ({
      ...d,
      laundry: d.laundry.map((l) => (l.id === id ? { ...l, [field]: Math.max(0, l[field] + delta) } : l)),
    }));
  }

  return (
    <div className="stack">
      <Panel eyebrow="Linen cycle" title="Laundry tracking board">
        <table className="ledger-table">
          <thead><tr><th>Item</th><th>Dirty</th><th>Washing</th><th>Ready</th><th>Damaged</th></tr></thead>
          <tbody>
            {data.laundry.map((l) => (
              <tr key={l.id}>
                <td>{l.itemName}</td>
                {["dirty", "washing", "ready", "damaged"].map((field) => (
                  <td key={field}>
                    <div className="stepper">
                      <button onClick={() => adjust(l.id, field, -1)}>–</button>
                      <span className={field === "damaged" ? "danger-text" : ""}>{l[field]}</span>
                      <button onClick={() => adjust(l.id, field, 1)}>+</button>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div className="grid-3">
        {data.laundry.map((l) => (
          <Panel key={l.id} title={l.itemName} eyebrow="Cycle status">
            <div className="cycle-row"><Shirt size={14} /> Dirty <b>{l.dirty}</b></div>
            <div className="cycle-row"><RotateCcw size={14} /> Washing <b>{l.washing}</b></div>
            <div className="cycle-row"><CheckCircle2 size={14} /> Ready <b>{l.ready}</b></div>
            <div className="cycle-row danger-text"><AlertTriangle size={14} /> Damaged <b>{l.damaged}</b></div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

// ---------- Suppliers ----------
function Suppliers({ data, setData }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", contact: "", products: "" });

  function addSupplier() {
    if (!form.name.trim()) return;
    setData((d) => ({ ...d, suppliers: [...d.suppliers, { id: uid("S"), ...form }] }));
    setForm({ name: "", contact: "", products: "" });
    setShowAdd(false);
  }

  return (
    <div className="stack">
      <Panel eyebrow="Vendors" title="Supplier directory" right={<button className="primary-btn" onClick={() => setShowAdd(true)}><Plus size={15} /> Add supplier</button>}>
        <table className="ledger-table">
          <thead><tr><th>ID</th><th>Supplier</th><th>Contact</th><th>Products supplied</th></tr></thead>
          <tbody>
            {data.suppliers.map((s) => (
              <tr key={s.id}>
                <td className="mono">{s.id}</td>
                <td>{s.name}</td>
                <td>{s.contact}</td>
                <td>{s.products}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {showAdd && (
        <Modal title="Add supplier" onClose={() => setShowAdd(false)}>
          <div className="form-grid">
            <Field label="Supplier name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Contact"><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
            <Field label="Products supplied"><input value={form.products} onChange={(e) => setForm({ ...form, products: e.target.value })} /></Field>
          </div>
          <button className="primary-btn full" onClick={addSupplier}>Save supplier</button>
        </Modal>
      )}
    </div>
  );
}

// ---------- Purchase Orders ----------
function PurchaseOrders({ data }) {
  const recs = data.items
    .filter((i) => i.quantity < i.minStock)
    .map((i) => {
      const target = Math.round(i.minStock * 1.5);
      const recommend = Math.max(0, target - i.quantity);
      const supplier = data.suppliers.find((s) => s.id === i.supplierId);
      return { ...i, recommend, supplier };
    });

  return (
    <div className="stack">
      <Panel eyebrow="Auto-generated" title="Purchase recommendations" right={<Tag tone="brass">{recs.length} orders suggested</Tag>}>
        {recs.length === 0 ? (
          <div className="empty">No purchase orders needed right now — all stock is above minimum.</div>
        ) : (
          <table className="ledger-table">
            <thead><tr><th>Item</th><th>Current</th><th>Minimum</th><th>Recommended buy</th><th>Supplier</th></tr></thead>
            <tbody>
              {recs.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.quantity} {r.unit}</td>
                  <td>{r.minStock} {r.unit}</td>
                  <td><Tag tone="brass">Buy {r.recommend} {r.unit}</Tag></td>
                  <td>{r.supplier?.name || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <div className="note-strip">Recommended buy targets 1.5× minimum stock, minus what's currently on hand — enough headroom to avoid re-ordering every few days.</div>
    </div>
  );
}

// ---------- Reports ----------
function Reports({ data }) {
  const byCategory = useMemo(() => {
    const map = {};
    data.items.forEach((i) => { map[i.category] = (map[i.category] || 0) + i.quantity; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data.items]);

  const totalIn = data.transactions.filter((t) => t.type === "IN").reduce((s, t) => s + t.quantity, 0);
  const totalOut = data.transactions.filter((t) => t.type === "OUT").reduce((s, t) => s + t.quantity, 0);

  function downloadCsv() {
    const rows = [["ID", "Item", "Type", "Quantity", "Department", "Date"]];
    data.transactions.forEach((t) => {
      const item = data.items.find((i) => i.id === t.itemId);
      rows.push([t.id, item?.name || "", t.type, t.quantity, t.department, t.date]);
    });
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "stock-transactions.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="stack">
      <div className="kpi-row">
        <KpiTag label="Stock received" value={totalIn} sub="units this log" tone="success" />
        <KpiTag label="Stock issued" value={totalOut} sub="units this log" tone="danger" />
        <KpiTag label="Net change" value={totalIn - totalOut} sub="units" tone="brass" />
      </div>
      <Panel eyebrow="Breakdown" title="Inventory on hand by category" right={<button className="ghost-btn" onClick={downloadCsv}>Export transactions CSV</button>}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={byCategory} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(217,183,123,0.15)" />
            <XAxis type="number" tick={{ fill: "#8B93A7", fontSize: 11 }} />
            <YAxis type="category" dataKey="name" tick={{ fill: "#8B93A7", fontSize: 12 }} width={100} />
            <Tooltip contentStyle={{ background: "#1C2B4E", border: "1px solid rgba(217,183,123,0.3)", borderRadius: 8, color: "#F6F1E7" }} />
            <Bar dataKey="value" fill="#B98D4C" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  );
}

// ---------- Design tokens & CSS ----------
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&display=swap');

:root{
  --ink:#0F1B33; --panel:#16223F; --panel-2:#1C2B4E; --paper:#F6F1E7;
  --paper-2:#EFE8D8; --brass:#B98D4C; --brass-light:#D9B77B; --rule:rgba(217,183,123,0.25);
  --ink-text:#23283A; --muted:#8B93A7; --danger:#C1483A; --success:#4C8064; --warning:#C79A3C; --teal:#4C7A80;
}
*{box-sizing:border-box;}
.hims-root, .login-root{ font-family:'Inter',sans-serif; color:var(--paper); }
h1,h2,h3{ font-family:'Fraunces',serif; margin:0; }
.eyebrow{ font-family:'JetBrains Mono',monospace; font-size:11px; letter-spacing:.12em; text-transform:uppercase; color:var(--brass-light); margin-bottom:4px; }

.hims-root{ display:flex; min-height:100vh; background:var(--ink); }
.sidebar{ width:230px; flex-shrink:0; background:var(--panel); border-right:1px solid var(--rule); padding:20px 14px; display:flex; flex-direction:column; }
.brand{ display:flex; align-items:center; gap:10px; padding:6px 6px 20px; border-bottom:1px solid var(--rule); margin-bottom:16px; }
.brand-mark{ width:34px; height:34px; border-radius:8px; background:linear-gradient(155deg,var(--brass-light),var(--brass)); display:flex; align-items:center; justify-content:center; font-family:'JetBrains Mono',monospace; font-weight:600; color:#1A1408; }
.brand-title{ font-family:'Fraunces',serif; font-size:15px; font-weight:600; }
.brand-sub{ font-size:11px; color:var(--muted); }
nav{ display:flex; flex-direction:column; gap:2px; flex:1; }
.nav-item{ display:flex; align-items:center; gap:10px; padding:10px 10px; border-radius:8px; background:none; border:none; color:var(--muted); font-size:13.5px; cursor:pointer; text-align:left; position:relative; }
.nav-item:hover{ background:rgba(217,183,123,0.08); color:var(--paper); }
.nav-item.active{ background:rgba(217,183,123,0.14); color:var(--brass-light); }
.nav-badge{ margin-left:auto; background:var(--danger); color:#fff; font-size:10px; font-family:'JetBrains Mono',monospace; padding:1px 6px; border-radius:20px; }
.sidebar-foot{ border-top:1px solid var(--rule); padding-top:14px; margin-top:10px; }
.role-chip{ display:flex; align-items:center; gap:8px; margin-bottom:8px; }
.role-dot{ width:8px; height:8px; border-radius:50%; background:var(--success); }
.role-name{ font-size:12.5px; }
.link-btn{ background:none; border:none; color:var(--brass-light); font-size:11px; padding:0; cursor:pointer; text-decoration:underline; }
.save-state{ font-family:'JetBrains Mono',monospace; font-size:10px; color:var(--muted); }

.main{ flex:1; display:flex; flex-direction:column; min-width:0; }
.topbar{ display:flex; align-items:center; gap:12px; padding:16px 26px; border-bottom:1px solid var(--rule); }
.topbar-title{ font-family:'Fraunces',serif; font-size:20px; font-weight:600; }
.only-mobile{ display:none; }
.content{ padding:22px 26px 40px; overflow-y:auto; }

.stack{ display:flex; flex-direction:column; gap:18px; }
.grid-2{ display:grid; grid-template-columns:1fr 1fr; gap:18px; }
.grid-3{ display:grid; grid-template-columns:repeat(3,1fr); gap:14px; }

.kpi-row{ display:grid; grid-template-columns:repeat(4,1fr); gap:14px; }
.kpi-tag{ position:relative; background:var(--panel-2); border:1px solid var(--rule); border-radius:10px; padding:16px 16px 14px 22px; overflow:hidden; }
.kpi-tag::before{ content:''; position:absolute; left:0; top:0; bottom:0; width:5px; background:var(--brass); }
.kpi-tag.tone-danger::before{ background:var(--danger); }
.kpi-tag.tone-success::before{ background:var(--success); }
.kpi-tag.tone-teal::before{ background:var(--teal); }
.kpi-hole{ position:absolute; top:12px; right:12px; width:8px; height:8px; border-radius:50%; background:var(--ink); border:1px solid var(--rule); }
.kpi-value{ font-family:'JetBrains Mono',monospace; font-size:28px; font-weight:600; color:var(--paper); }
.kpi-label{ font-size:12px; color:var(--muted); margin-top:2px; text-transform:uppercase; letter-spacing:.05em; }
.kpi-sub{ font-size:11px; color:var(--brass-light); margin-top:4px; }

.panel{ background:var(--paper); color:var(--ink-text); border-radius:12px; border:1px solid var(--paper-2); }
.panel-head{ display:flex; justify-content:space-between; align-items:flex-end; padding:18px 20px 12px; border-bottom:1px solid var(--paper-2); }
.panel-body{ padding:16px 20px 20px; }
.panel h2{ font-size:18px; }

.ledger-table{ width:100%; border-collapse:collapse; font-size:13px; }
.ledger-table th{ text-align:left; font-family:'JetBrains Mono',monospace; font-size:10.5px; text-transform:uppercase; letter-spacing:.06em; color:#8A7F63; padding:8px 10px; border-bottom:1px solid var(--paper-2); }
.ledger-table td{ padding:9px 10px; border-bottom:1px solid #EAE1CC; vertical-align:middle; }
.ledger-table tr:last-child td{ border-bottom:none; }
.mono{ font-family:'JetBrains Mono',monospace; font-size:11.5px; color:#7A6E52; }

.tag{ display:inline-flex; align-items:center; gap:4px; font-size:11px; padding:3px 9px; border-radius:20px; background:#EFE4CB; color:#7A5A24; font-weight:600; }
.tag.tone-danger{ background:#F5DAD5; color:#8C2E22; }
.tag.tone-success{ background:#DCEBE1; color:#2E5C42; }

.row-actions{ display:flex; gap:10px; align-items:center; }
select, input{ background:#fff; border:1px solid #DCD2B8; border-radius:7px; padding:8px 10px; font-size:13px; color:var(--ink-text); font-family:'Inter',sans-serif; }
.field{ display:flex; flex-direction:column; gap:5px; font-size:12px; color:#6B6248; font-weight:600; }
.form-grid{ display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:16px; }

.primary-btn{ display:inline-flex; align-items:center; gap:6px; background:var(--brass); color:#1A1408; border:none; border-radius:8px; padding:9px 16px; font-weight:600; font-size:13px; cursor:pointer; }
.primary-btn:hover{ background:var(--brass-light); }
.primary-btn.full{ width:100%; justify-content:center; }
.ghost-btn{ display:inline-flex; align-items:center; gap:6px; background:none; border:1px solid var(--rule); color:var(--paper); border-radius:8px; padding:8px 14px; font-size:12.5px; cursor:pointer; }
.ghost-btn:hover{ border-color:var(--brass-light); color:var(--brass-light); }
.icon-btn{ background:none; border:none; color:inherit; cursor:pointer; opacity:.6; padding:4px; }
.icon-btn:hover{ opacity:1; }

.modal-backdrop{ position:fixed; inset:0; background:rgba(10,15,28,0.6); display:flex; align-items:center; justify-content:center; z-index:50; }
.modal{ background:var(--paper); color:var(--ink-text); width:440px; max-width:90vw; border-radius:12px; padding:20px 22px; }
.modal-head{ display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; }

.segmented{ display:flex; border:1px solid #DCD2B8; border-radius:7px; overflow:hidden; }
.segmented button{ flex:1; padding:8px; background:#fff; border:none; font-size:12.5px; display:flex; align-items:center; justify-content:center; gap:5px; cursor:pointer; color:#6B6248; }
.segmented button.active{ background:var(--brass); color:#1A1408; font-weight:600; }

.stepper{ display:flex; align-items:center; gap:8px; font-family:'JetBrains Mono',monospace; }
.stepper button{ width:20px; height:20px; border-radius:5px; border:1px solid #DCD2B8; background:#fff; cursor:pointer; line-height:1; }
.danger-text{ color:#8C2E22; }

.cycle-row{ display:flex; align-items:center; gap:8px; padding:6px 0; font-size:13px; border-bottom:1px solid #EAE1CC; }
.cycle-row:last-child{ border-bottom:none; }
.cycle-row b{ margin-left:auto; font-family:'JetBrains Mono',monospace; }

.empty{ color:#8A7F63; font-size:13px; padding:14px 0; }
.note-strip{ font-size:12px; color:var(--muted); border-top:1px solid var(--rule); padding-top:12px; }

.login-root{ min-height:100vh; background:radial-gradient(circle at 30% 20%, #1C2B4E, var(--ink) 60%); display:flex; align-items:center; justify-content:center; padding:20px; }
.login-card{ background:var(--paper); color:var(--ink-text); width:380px; max-width:100%; border-radius:16px; padding:32px 30px; text-align:left; box-shadow:0 30px 60px rgba(0,0,0,0.4); }
.login-mark{ width:44px; height:44px; border-radius:10px; background:linear-gradient(155deg,var(--brass-light),var(--brass)); display:flex; align-items:center; justify-content:center; font-family:'JetBrains Mono',monospace; font-weight:600; color:#1A1408; margin-bottom:16px; }
.login-card h1{ font-size:26px; margin-bottom:8px; }
.login-copy{ font-size:13px; color:#6B6248; margin-bottom:18px; line-height:1.5; }
.login-note{ font-size:11px; color:#9A8F72; margin-top:12px; text-align:center; }

@media (max-width: 860px){
  .grid-2, .grid-3{ grid-template-columns:1fr; }
  .kpi-row{ grid-template-columns:1fr 1fr; }
  .sidebar{ position:fixed; z-index:40; height:100vh; transform:translateX(-100%); transition:transform .2s ease; }
  .sidebar.open{ transform:translateX(0); }
  .only-mobile{ display:inline-flex; }
  .form-grid{ grid-template-columns:1fr; }
}
`;
