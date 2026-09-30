import { useEffect, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useWallet } from "./hooks/useWallet";
import { formatMoney, id, monthLabel, parseMoney } from "./utils/money";
import "./App.css";

const nav = [
  ["/", "◫", "Resumen"],
  ["/transactions", "↕", "Movimientos"],
  ["/accounts", "▣", "Cuentas"],
  ["/categories", "◈", "Categorías"],
];
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (date) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
const signed = (t) => (t.type === "income" ? 1 : -1);

function App() {
  const wallet = useWallet();
  const [toast, setToast] = useState("");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("walletapp.theme") || "light";
    } catch {
      return "light";
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("walletapp.theme", theme);
    } catch {
      // The selected theme remains active for this session.
    }
  }, [theme]);
  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };
  return (
    <BrowserRouter>
      <Shell
        wallet={wallet}
        notify={notify}
        toast={toast}
        theme={theme}
        onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
      />
    </BrowserRouter>
  );
}

function Shell({ wallet, notify, toast, theme, onToggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const title =
    nav.find(([path]) => path === location.pathname)?.[2] || "WalletApp";
  const addTransaction = () =>
    navigate("/transactions", { state: { create: true } });
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">w</span>
          <span>
            Wallet<span className="brand-light">App</span>
          </span>
        </div>
        <div className="workspace-label">TU ESPACIO</div>
        <nav>
          {nav.map(([path, icon, label]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-icon">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">A</div>
            <div>
              <strong>Mi billetera</strong>
              <small>Finanzas personales</small>
            </div>
            <span className="dots">···</span>
          </div>
          <small className="local-note">
            <span className="status-dot" /> Guardado en este dispositivo
          </small>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark">w</span> WalletApp
          </div>
          <div className="breadcrumbs">
            Billetera <span>/</span> <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <span className="today-label">
              {new Intl.DateTimeFormat("es-AR", {
                weekday: "short",
                day: "numeric",
                month: "short",
              }).format(new Date())}
            </span>
            <button
              className="theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
              title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
            <button className="button primary compact" onClick={addTransaction}>
              <span className="button-plus" aria-hidden="true">+</span>
              Nuevo movimiento
            </button>
          </div>
        </header>
        <div className="page-wrap">
          {wallet.error && <div className="error-banner">{wallet.error}</div>}
          <Routes>
            <Route
              path="/"
              element={<Dashboard wallet={wallet} onCreate={addTransaction} />}
            />
            <Route
              path="/transactions"
              element={<Transactions wallet={wallet} notify={notify} />}
            />
            <Route
              path="/accounts"
              element={<Accounts wallet={wallet} notify={notify} />}
            />
            <Route
              path="/categories"
              element={<Categories wallet={wallet} notify={notify} />}
            />
            <Route
              path="*"
              element={<Dashboard wallet={wallet} onCreate={addTransaction} />}
            />
          </Routes>
        </div>
      </main>
      {toast && (
        <div className="toast">
          <span>✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function Metric({ label, value, note, tone, icon }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <span className={`metric-icon ${tone}`}>{icon}</span>
      </div>
      <strong className="metric-value">{value}</strong>
      <small>{note}</small>
    </div>
  );
}
function Dashboard({ wallet, onCreate }) {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const monthTx = wallet.transactions.filter((t) => {
    const d = new Date(`${t.date}T12:00:00`);
    return (
      d.getMonth() === month &&
      d.getFullYear() === year &&
      wallet.accounts.find((a) => a.id === t.accountId)?.currency !== "USD"
    );
  });
  const income = monthTx
    .filter((t) => t.type === "income")
    .reduce((a, t) => a + t.amount, 0);
  const expense = monthTx
    .filter((t) => t.type === "expense")
    .reduce((a, t) => a + t.amount, 0);
  const balance = (account) =>
    account.initialBalance +
    wallet.transactions
      .filter((t) => t.accountId === account.id)
      .reduce((sum, t) => sum + signed(t) * t.amount, 0);
  const total = wallet.accounts.reduce(
    (sum, a) => sum + (a.currency === "USD" ? 0 : balance(a)),
    0,
  );
  const sorted = [...wallet.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const expensesByCategory = wallet.categories
    .filter((c) => c.type === "expense")
    .map((c) => ({
      ...c,
      amount: monthTx
        .filter((t) => t.categoryId === c.id && t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const colors = [
    "#7188f5",
    "#4db89a",
    "#f1a45c",
    "#b38be8",
    "#e9788e",
    "#71b8cd",
  ];
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(year, month - 5 + i, 1);
    const set = wallet.transactions.filter((t) => {
      const x = new Date(`${t.date}T12:00:00`);
      return (
        x.getMonth() === d.getMonth() &&
        x.getFullYear() === d.getFullYear() &&
        wallet.accounts.find((a) => a.id === t.accountId)?.currency !== "USD"
      );
    });
    return {
      label: new Intl.DateTimeFormat("es-AR", { month: "short" }).format(d),
      in: set
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
      out: set
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    };
  });
  const chartMax = Math.max(...monthly.flatMap((x) => [x.in, x.out]), 1);
  return (
    <>
      <PageHeading
        eyebrow="VISTA GENERAL"
        title="Hola, bienvenido 👋"
        description={`Este es el resumen de tus finanzas en ${monthLabel(now)}.`}
        action={
          <button className="button primary" onClick={onCreate}>
            <span className="button-plus" aria-hidden="true">+</span>
            Registrar movimiento
          </button>
        }
      />
      {!wallet.accounts.length && (
        <div className="onboarding">
          <div className="onboarding-mark">✦</div>
          <div>
            <strong>Empezá por crear tu primera cuenta</strong>
            <p>
              Agregá efectivo, banco o billetera virtual para organizar tus
              movimientos.
            </p>
          </div>
          <a className="button outline" href="/accounts">
            Crear cuenta <span>→</span>
          </a>
        </div>
      )}
      <section className="metrics-grid">
        <Metric
          label="Saldo total"
          value={formatMoney(total)}
          note={`${wallet.accounts.length} ${wallet.accounts.length === 1 ? "cuenta activa" : "cuentas activas"} · sin incluir USD`}
          tone="violet"
          icon="◈"
        />
        <Metric
          label="Ingresos del mes"
          value={formatMoney(income)}
          note="Ingresos registrados este mes"
          tone="green"
          icon="↗"
        />
        <Metric
          label="Gastos del mes"
          value={formatMoney(expense)}
          note="Gastos registrados este mes"
          tone="orange"
          icon="↙"
        />
        <Metric
          label="Balance del mes"
          value={formatMoney(income - expense)}
          note="Ingresos menos gastos"
          tone="blue"
          icon="＝"
        />
      </section>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Flujo de dinero</h2>
              <p>Ingresos y gastos de los últimos 6 meses</p>
            </div>
            <span className="select-like">Últimos 6 meses⌄</span>
          </div>
          <div className="legend">
            <span>
              <i className="legend-income" />
              Ingresos
            </span>
            <span>
              <i className="legend-expense" />
              Gastos
            </span>
          </div>
          <div className="bar-chart">
            {monthly.map((m, i) => (
              <div className="bar-group" key={i}>
                <div className="bars">
                  <span
                    className="bar income-bar"
                    style={{
                      height: `${Math.max((m.in / chartMax) * 100, m.in ? 5 : 2)}%`,
                    }}
                    title={formatMoney(m.in)}
                  />
                  <span
                    className="bar expense-bar"
                    style={{
                      height: `${Math.max((m.out / chartMax) * 100, m.out ? 5 : 2)}%`,
                    }}
                    title={formatMoney(m.out)}
                  />
                </div>
                <small>{m.label}</small>
              </div>
            ))}
          </div>
          <div className="chart-grid-lines">
            <i />
            <i />
            <i />
          </div>
        </section>
        <section className="panel category-panel">
          <div className="panel-heading">
            <div>
              <h2>Gastos por categoría</h2>
              <p>Distribución de este mes</p>
            </div>
            <NavLink to="/categories" className="text-link">
              Ver todo →
            </NavLink>
          </div>
          {expensesByCategory.length ? (
            <div className="category-list">
              {expensesByCategory.slice(0, 5).map((c, i) => (
                <div className="category-row" key={c.id}>
                  <span
                    className="category-dot"
                    style={{ background: colors[i % colors.length] }}
                  />
                  <span className="category-name">{c.name}</span>
                  <div className="category-track">
                    <i
                      style={{
                        width: `${Math.max((c.amount / expense) * 100, 5)}%`,
                        background: colors[i % colors.length],
                      }}
                    />
                  </div>
                  <strong>{formatMoney(c.amount)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <EmptyMini
              title="Todavía no hay gastos"
              text="Cuando registres gastos, vas a ver acá su distribución."
            />
          )}
        </section>
      </div>
      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>Movimientos recientes</h2>
            <p>Tu actividad más reciente</p>
          </div>
          <NavLink to="/transactions" className="text-link">
            Ver movimientos →
          </NavLink>
        </div>
        {sorted.length ? (
          <TransactionTable transactions={sorted} wallet={wallet} compact />
        ) : (
          <EmptyState
            icon="↕"
            title="Todavía no hay movimientos"
            text="Registrá un ingreso o un gasto para empezar a ver cómo se mueve tu dinero."
            action={
              <button className="button outline" onClick={onCreate}>
                ＋ Agregar movimiento
              </button>
            }
          />
        )}
      </section>
    </>
  );
}
function EmptyMini({ title, text }) {
  return (
    <div className="empty-mini">
      <span className="empty-icon">◈</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}
function EmptyState({ icon, title, text, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">{icon}</span>
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  );
}
function TransactionTable({
  transactions,
  wallet,
  onEdit,
  onDelete,
  compact = false,
}) {
  const category = (id) =>
    wallet.categories.find((x) => x.id === id)?.name || "Sin categoría";
  const account = (id) =>
    wallet.accounts.find((x) => x.id === id)?.name || "Cuenta eliminada";
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>DESCRIPCIÓN</th>
            <th>CATEGORÍA</th>
            <th>CUENTA</th>
            <th>FECHA</th>
            <th className="right">IMPORTE</th>
            {!compact && <th />}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>
                <div className="transaction-description">
                  <span className={`transaction-type ${t.type}`}>
                    {t.type === "income" ? "↗" : "↙"}
                  </span>
                  <div>
                    <strong>{t.description}</strong>
                    <small>{t.type === "income" ? "Ingreso" : "Gasto"}</small>
                  </div>
                </div>
              </td>
              <td>
                <span className="table-category">
                  <i className={`type-dot ${t.type}`} />
                  {category(t.categoryId)}
                </span>
              </td>
              <td>{account(t.accountId)}</td>
              <td>{dateLabel(t.date)}</td>
              <td className={`right amount ${t.type}`}>
                {t.type === "income" ? "+" : "−"}
                {formatMoney(
                  t.amount,
                  wallet.accounts.find((a) => a.id === t.accountId)?.currency ||
                    "ARS",
                )}
              </td>
              {!compact && (
                <td>
                  <div className="row-actions">
                    <button title="Editar" onClick={() => onEdit(t)}>
                      ✎
                    </button>
                    <button title="Eliminar" onClick={() => onDelete(t)}>
                      ×
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Transactions({ wallet, notify }) {
  const [filters, setFilters] = useState({
    type: "all",
    category: "all",
    account: "all",
    from: "",
    to: "",
  });
  const location = useLocation();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(() => (location.state?.create ? {} : null));
  useEffect(() => {
    if (location.state?.create) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, navigate, location.pathname]);
  const rows = [...wallet.transactions]
    .filter(
      (t) =>
        (filters.type === "all" || t.type === filters.type) &&
        (filters.category === "all" || t.categoryId === filters.category) &&
        (filters.account === "all" || t.accountId === filters.account) &&
        (!filters.from || t.date >= filters.from) &&
        (!filters.to || t.date <= filters.to),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const remove = async (t) => {
    if (
      window.confirm(
        `¿Eliminar “${t.description}”? Esta acción no se puede deshacer.`,
      )
    ) {
      if (await wallet.remove("transactions", t.id))
        notify("Movimiento eliminado");
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="ACTIVIDAD"
        title="Movimientos"
        description="Revisá y organizá todos tus ingresos y gastos."
        action={
          <button className="button primary" onClick={() => setEditing({})}>
            ＋ Nuevo movimiento
          </button>
        }
      />
      <div className="filter-bar">
        <select
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        >
          <option value="all">Todos los tipos</option>
          <option value="income">Ingresos</option>
          <option value="expense">Gastos</option>
        </select>
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option value="all">Todas las categorías</option>
          {wallet.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filters.account}
          onChange={(e) => setFilters({ ...filters, account: e.target.value })}
        >
          <option value="all">Todas las cuentas</option>
          {wallet.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <label className="date-filter">
          Desde{" "}
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label className="date-filter">
          Hasta{" "}
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
      </div>
      <section className="panel listing-panel">
        <div className="list-summary">
          <strong>{rows.length} movimientos</strong>
          <span>Ordenados por fecha, más recientes primero</span>
        </div>
        {rows.length ? (
          <TransactionTable
            transactions={rows}
            wallet={wallet}
            onEdit={setEditing}
            onDelete={remove}
          />
        ) : (
          <EmptyState
            icon="↕"
            title={
              wallet.transactions.length
                ? "No encontramos movimientos"
                : "Tu actividad empieza acá"
            }
            text={
              wallet.transactions.length
                ? "Probá cambiar los filtros para ver otros resultados."
                : "Todavía no registraste ingresos ni gastos."
            }
            action={
              !wallet.transactions.length && (
                <button
                  className="button outline"
                  onClick={() => setEditing({})}
                >
                  ＋ Crear movimiento
                </button>
              )
            }
          />
        )}
      </section>
      {editing && (
        <TransactionModal
          initial={editing.id ? editing : null}
          wallet={wallet}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            notify(message);
          }}
        />
      )}
    </>
  );
}

function TransactionModal({ initial, wallet, onClose, onSaved }) {
  const [form, setForm] = useState(
    initial
      ? { ...initial, amount: (initial.amount / 100).toFixed(2) }
      : {
          type: "expense",
          description: "",
          amount: "",
          categoryId: "",
          accountId: wallet.accounts[0]?.id || "",
          date: today(),
        },
  );
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const categories = wallet.categories.filter((c) => c.type === form.type);
  const set = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "type" ? { categoryId: "" } : {}),
    }));
  const submit = async (e) => {
    e.preventDefault();
    setProblem("");
    if (!wallet.accounts.length) {
      setProblem("Primero necesitás crear una cuenta.");
      return;
    }
    if (!categories.length) {
      setProblem(
        `Primero necesitás crear una categoría de ${form.type === "income" ? "ingreso" : "gasto"}.`,
      );
      return;
    }
    const amount = parseMoney(form.amount);
    if (amount <= 0) {
      setProblem("Ingresá un importe mayor a cero.");
      return;
    }
    setSaving(true);
    const record = {
      ...form,
      amount,
      createdAt: initial?.createdAt || new Date().toISOString(),
    };
    const ok = initial
      ? await wallet.update("transactions", initial.id, record)
      : await wallet.add("transactions", { ...record, id: id() });
    setSaving(false);
    if (ok) onSaved(initial ? "Movimiento actualizado" : "Movimiento guardado");
  };
  return (
    <Modal
      title={initial ? "Editar movimiento" : "Nuevo movimiento"}
      onClose={onClose}
    >
      <form className="form" onSubmit={submit}>
        <div className="segmented">
          <button
            type="button"
            className={form.type === "expense" ? "selected expense" : ""}
            onClick={() => set("type", "expense")}
          >
            ↙ Gasto
          </button>
          <button
            type="button"
            className={form.type === "income" ? "selected income" : ""}
            onClick={() => set("type", "income")}
          >
            ↗ Ingreso
          </button>
        </div>
        <label>
          Descripción
          <input
            required
            maxLength="80"
            placeholder="Ej. Supermercado"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </label>
        <div className="form-row">
          <label>
            Importe
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0,00"
              value={form.amount}
              onChange={(e) => set("amount", e.target.value)}
            />
          </label>
          <label>
            Fecha
            <input
              required
              type="date"
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </label>
        </div>
        <div className="form-row">
          <label>
            Categoría
            <select
              value={form.categoryId}
              onChange={(e) => set("categoryId", e.target.value)}
            >
              <option value="">Elegí una categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cuenta
            <select
              value={form.accountId}
              onChange={(e) => set("accountId", e.target.value)}
            >
              <option value="">Elegí una cuenta</option>
              {wallet.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {(!wallet.accounts.length || !categories.length) && (
          <div className="form-error">
            Necesitás{" "}
            <NavLink to="/accounts" onClick={onClose}>
              crear una cuenta
            </NavLink>
            {!categories.length && (
              <>
                {" "}
                y{" "}
                <NavLink to="/categories" onClick={onClose}>
                  una categoría de{" "}
                  {form.type === "income" ? "ingreso" : "gasto"}
                </NavLink>
              </>
            )}{" "}
            antes de guardar.
          </div>
        )}
        {problem && <div className="form-error">{problem}</div>}
        <div className="modal-actions">
          <button type="button" className="button ghost" onClick={onClose}>
            Cancelar
          </button>
          <button disabled={saving} className="button primary">
            {saving
              ? "Guardando…"
              : initial
                ? "Guardar cambios"
                : "Guardar movimiento"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Accounts({ wallet, notify }) {
  const [edit, setEdit] = useState(null);
  const balance = (a) =>
    a.initialBalance +
    wallet.transactions
      .filter((t) => t.accountId === a.id)
      .reduce((sum, t) => sum + signed(t) * t.amount, 0);
  const remove = async (a) => {
    if (wallet.transactions.some((t) => t.accountId === a.id)) {
      notify("No podés eliminar una cuenta con movimientos asociados");
      return;
    }
    if (
      window.confirm(`¿Eliminar la cuenta “${a.name}”?`) &&
      (await wallet.remove("accounts", a.id))
    )
      notify("Cuenta eliminada");
  };
  return (
    <>
      <PageHeading
        eyebrow="ORGANIZACIÓN"
        title="Cuentas"
        description="Administrá dónde está tu dinero y consultá los saldos."
        action={
          <button className="button primary" onClick={() => setEdit({})}>
            ＋ Nueva cuenta
          </button>
        }
      />
      <div className="account-grid">
        {wallet.accounts.map((a) => (
          <article className="account-card" key={a.id}>
            <div className="account-card-top">
              <span className="account-icon">
                {a.type === "cash" ? "◉" : a.type === "digital" ? "⌁" : "▤"}
              </span>
              <div className="row-actions">
                <button title="Editar" onClick={() => setEdit(a)}>
                  ✎
                </button>
                <button title="Eliminar" onClick={() => remove(a)}>
                  ×
                </button>
              </div>
            </div>
            <small>
              {a.type === "cash"
                ? "EFECTIVO"
                : a.type === "digital"
                  ? "BILLETERA DIGITAL"
                  : "BANCO"}
            </small>
            <h2>{a.name}</h2>
            <div className="account-balance">
              {formatMoney(balance(a), a.currency)}
            </div>
            <span className="account-currency">
              Saldo disponible · {a.currency}
            </span>
          </article>
        ))}
        {!wallet.accounts.length && (
          <div className="panel full-width">
            <EmptyState
              icon="▣"
              title="Todavía no hay cuentas"
              text="Creá una cuenta para empezar a registrar tus movimientos."
              action={
                <button className="button outline" onClick={() => setEdit({})}>
                  ＋ Crear cuenta
                </button>
              }
            />
          </div>
        )}
      </div>
      <div className="info-note">
        <span>ⓘ</span>
        <p>
          El saldo se calcula automáticamente a partir del saldo inicial y los
          movimientos asociados a cada cuenta.
        </p>
      </div>
      {edit && (
        <AccountModal
          initial={edit.id ? edit : null}
          wallet={wallet}
          onClose={() => setEdit(null)}
          onSaved={(m) => {
            setEdit(null);
            notify(m);
          }}
        />
      )}
    </>
  );
}
function AccountModal({ initial, wallet, onClose, onSaved }) {
  const [form, setForm] = useState(
    initial
      ? {
          ...initial,
          initialBalance: (initial.initialBalance / 100).toFixed(2),
        }
      : { name: "", type: "bank", currency: "ARS", initialBalance: "0" },
  );
  const [problem, setProblem] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (
      initial &&
      wallet.transactions.some((t) => t.accountId === initial.id) &&
      form.currency !== initial.currency
    ) {
      setProblem(
        "No podés cambiar la moneda de una cuenta que ya tiene movimientos.",
      );
      return;
    }
    const record = { ...form, initialBalance: parseMoney(form.initialBalance) };
    const ok = initial
      ? await wallet.update("accounts", initial.id, record)
      : await wallet.add("accounts", {
          ...record,
          id: id(),
          createdAt: new Date().toISOString(),
        });
    if (ok) onSaved(initial ? "Cuenta actualizada" : "Cuenta creada");
    else setProblem("No se pudo guardar la cuenta");
  };
  return (
    <Modal title={initial ? "Editar cuenta" : "Nueva cuenta"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          Nombre de la cuenta
          <input
            required
            maxLength="40"
            placeholder="Ej. Banco Nación"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <div className="form-row">
          <label>
            Tipo
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="bank">Banco</option>
              <option value="cash">Efectivo</option>
              <option value="digital">Billetera digital</option>
            </select>
          </label>
          <label>
            Moneda
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            >
              <option value="ARS">ARS · Peso argentino</option>
              <option value="USD">USD · Dólar estadounidense</option>
            </select>
          </label>
        </div>
        <label>
          Saldo inicial
          <input
            type="number"
            step="0.01"
            value={form.initialBalance}
            onChange={(e) =>
              setForm({ ...form, initialBalance: e.target.value })
            }
          />
        </label>
        {problem && <div className="form-error">{problem}</div>}
        <div className="modal-actions">
          <button type="button" className="button ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="button primary">
            {initial ? "Guardar cambios" : "Crear cuenta"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Categories({ wallet, notify }) {
  const [edit, setEdit] = useState(null);
  const remove = async (c) => {
    if (wallet.transactions.some((t) => t.categoryId === c.id)) {
      notify("No podés eliminar una categoría con movimientos asociados");
      return;
    }
    if (
      window.confirm(`¿Eliminar la categoría “${c.name}”?`) &&
      (await wallet.remove("categories", c.id))
    )
      notify("Categoría eliminada");
  };
  return (
    <>
      <PageHeading
        eyebrow="ORGANIZACIÓN"
        title="Categorías"
        description="Personalizá cómo clasificás tus ingresos y gastos."
        action={
          <button className="button primary" onClick={() => setEdit({})}>
            ＋ Nueva categoría
          </button>
        }
      />
      <div className="categories-columns">
        {["expense", "income"].map((type) => (
          <section className="panel category-manage" key={type}>
            <div className="manage-heading">
              <span className={`manage-type-icon ${type}`}>
                {type === "expense" ? "↙" : "↗"}
              </span>
              <div>
                <h2>{type === "expense" ? "Gastos" : "Ingresos"}</h2>
                <p>
                  {type === "expense"
                    ? "Organizá en qué gastás"
                    : "Identificá de dónde viene tu dinero"}
                </p>
              </div>
              <span className="count-pill">
                {wallet.categories.filter((c) => c.type === type).length}
              </span>
            </div>
            <div className="manage-list">
              {wallet.categories
                .filter((c) => c.type === type)
                .map((c, i) => (
                  <div className="manage-row" key={c.id}>
                    <span className={`category-avatar color-${i % 6}`}>
                      {c.name.slice(0, 1).toUpperCase()}
                    </span>
                    <strong>{c.name}</strong>
                    <div className="row-actions">
                      <button title="Editar" onClick={() => setEdit(c)}>
                        ✎
                      </button>
                      <button title="Eliminar" onClick={() => remove(c)}>
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              {!wallet.categories.some((c) => c.type === type) && (
                <p className="no-categories">
                  Todavía no agregaste categorías.
                </p>
              )}
            </div>
            <button className="add-category" onClick={() => setEdit({ type })}>
              ＋ Agregar categoría
            </button>
          </section>
        ))}
      </div>
      {edit && (
        <CategoryModal
          initial={edit.id ? edit : null}
          defaultType={edit.type || "expense"}
          wallet={wallet}
          onClose={() => setEdit(null)}
          onSaved={(m) => {
            setEdit(null);
            notify(m);
          }}
        />
      )}
    </>
  );
}
function CategoryModal({ initial, defaultType, wallet, onClose, onSaved }) {
  const [name, setName] = useState(initial?.name || "");
  const [type, setType] = useState(initial?.type || defaultType);
  const [problem, setProblem] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (
      initial &&
      wallet.transactions.some((t) => t.categoryId === initial.id) &&
      type !== initial.type
    ) {
      setProblem(
        "No podés cambiar el tipo de una categoría que ya tiene movimientos.",
      );
      return;
    }
    if (
      wallet.categories.some(
        (c) =>
          c.type === type &&
          c.name.toLowerCase() === name.trim().toLowerCase() &&
          c.id !== initial?.id,
      )
    ) {
      setProblem("Ya existe una categoría con ese nombre.");
      return;
    }
    const record = { name: name.trim(), type };
    const ok = initial
      ? await wallet.update("categories", initial.id, record)
      : await wallet.add("categories", {
          ...record,
          id: id(),
          createdAt: new Date().toISOString(),
        });
    if (ok) onSaved(initial ? "Categoría actualizada" : "Categoría creada");
  };
  return (
    <Modal
      title={initial ? "Editar categoría" : "Nueva categoría"}
      onClose={onClose}
    >
      <form className="form" onSubmit={submit}>
        <label>
          Nombre
          <input
            autoFocus
            required
            maxLength="32"
            placeholder="Ej. Hogar"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Tipo
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="expense">Gasto</option>
            <option value="income">Ingreso</option>
          </select>
        </label>
        {problem && <div className="form-error">{problem}</div>}
        <div className="modal-actions">
          <button type="button" className="button ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="button primary">
            {initial ? "Guardar cambios" : "Crear categoría"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Modal({ title, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-heading">
          <h2 id="modal-title">{title}</h2>
          <button
            className="close-button"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export default App;
