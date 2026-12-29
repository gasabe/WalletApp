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
  ["/recurrents", "↻", "Recurrentes"],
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
  const registerRecurring = (recurringId) =>
    navigate("/transactions", { state: { create: true, recurringId } });
  const shareSummary = async () => {
    const now = new Date();
    const monthTx = wallet.transactions.filter((transaction) => {
      const date = new Date(`${transaction.date}T12:00:00`);
      return date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear() &&
        wallet.accounts.find((account) => account.id === transaction.accountId)?.currency !== "USD";
    });
    const income = monthTx.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
    const expenses = monthTx.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
    const byCategory = wallet.categories
      .filter((category) => category.type === "expense")
      .map((category) => ({
        name: category.name,
        amount: monthTx.filter((item) => item.type === "expense" && item.categoryId === category.id).reduce((sum, item) => sum + item.amount, 0),
      }))
      .filter((category) => category.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    const lines = [
      `📊 RESUMEN DE ${monthLabel(now).toLocaleUpperCase("es-AR")}`,
      "",
      `💰 Ingresos: ${formatMoney(income)}`,
      `🧾 Gastos: ${formatMoney(expenses)}`,
      `✨ Disponible del mes: ${formatMoney(income - expenses)}`,
    ];
    if (byCategory.length) {
      lines.push("", "Gastos por categoría:", ...byCategory.map((item) => `• ${item.name}: ${formatMoney(item.amount)}`));
    }
    lines.push("", "WalletApp · Resumen mensual");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(lines.join("\n"));
      } else {
        const field = document.createElement("textarea");
        field.value = lines.join("\n");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.append(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      notify("Resumen copiado. Ya podés pegarlo en WhatsApp.");
    } catch {
      notify("No se pudo copiar el resumen. Probá desde una conexión segura.");
    }
  };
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
              element={<Dashboard wallet={wallet} onCreate={addTransaction} onShare={shareSummary} onRegister={registerRecurring} />}
            />
            <Route
              path="/transactions"
              element={<Transactions wallet={wallet} notify={notify} />}
            />
            <Route
              path="/recurrents"
              element={<RecurringItems wallet={wallet} notify={notify} onRegister={registerRecurring} />}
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
              element={<Dashboard wallet={wallet} onCreate={addTransaction} onShare={shareSummary} onRegister={registerRecurring} />}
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
function Dashboard({ wallet, onCreate, onShare, onRegister }) {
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
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const hasActivity = wallet.transactions.length > 0;
  const setupSteps = [
    { label: "Crear una cuenta", done: wallet.accounts.length > 0, to: "/accounts", hint: "Banco, efectivo o billetera" },
    { label: "Elegir categorías", done: wallet.categories.length > 0, to: "/categories", hint: "Para ordenar ingresos y gastos" },
    { label: "Configurar recurrentes", done: wallet.recurringItems.length > 0, to: "/recurrents", hint: "Sueldo, alquiler y más" },
  ];
  return (
    <>
      <PageHeading
        eyebrow="VISTA GENERAL"
        title="Hola, bienvenido 👋"
        description={`Este es el resumen de tus finanzas en ${monthLabel(now)}.`}
        action={
          <div className="dashboard-actions">
            <button className="button outline" onClick={onShare}>
              <span aria-hidden="true">↗</span> Compartir resumen
            </button>
            <button className="button primary" onClick={onCreate}>
              <span className="button-plus" aria-hidden="true">+</span>
              Registrar movimiento
            </button>
          </div>
        }
      />
      {!hasActivity && (
        <section className="start-panel">
          <div className="start-panel-heading">
            <div>
              <span className="eyebrow">PRIMEROS PASOS</span>
              <h2>Prepará WalletApp a tu manera</h2>
              <p>Podés completar esto de a poco. Cada paso te lleva directo a donde empezar.</p>
            </div>
            <span className="setup-count">{setupSteps.filter((step) => step.done).length} de 3</span>
          </div>
          <div className="setup-steps">
            {setupSteps.map((step, index) => (
              <NavLink className={`setup-step ${step.done ? "done" : ""}`} to={step.to} key={step.to}>
                <span className="setup-step-number">{step.done ? "✓" : index + 1}</span>
                <span className="setup-step-copy"><strong>{step.label}</strong><small>{step.done ? "Listo" : step.hint}</small></span>
                <span className="setup-step-arrow">→</span>
              </NavLink>
            ))}
          </div>
          <div className="start-panel-footer">
            <span>También podés registrar un movimiento manualmente.</span>
            <button className="button primary" onClick={onCreate}><span className="button-plus" aria-hidden="true">+</span> Registrar movimiento</button>
          </div>
        </section>
      )}
      {!!wallet.recurringItems.length && (
        <RecurringOverview wallet={wallet} monthKey={monthKey} onRegister={onRegister} />
      )}
      {hasActivity && <>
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
      </>}
    </>
  );
}
function recurringEntryAt(item, monthKey) {
  return [...(item.amountHistory || [])]
    .filter((entry) => entry.effectiveMonth <= monthKey)
    .sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth))
    .at(-1);
}

function recurringAmountAt(item, monthKey) {
  return recurringEntryAt(item, monthKey)?.amount ?? 0;
}

function RecurringOverview({ wallet, monthKey, onRegister }) {
  const plans = wallet.recurringItems.filter((item) => item.active !== false);
  if (!plans.length) return null;
  return (
    <section className="panel recurring-overview">
      <div className="panel-heading">
        <div><h2>Este mes</h2><p>Ingresos y gastos que suelen repetirse</p></div>
        <NavLink to="/recurrents" className="text-link">Ver recurrentes →</NavLink>
      </div>
      <div className="recurring-overview-list">
        {plans.slice(0, 4).map((item) => {
          const registered = wallet.transactions.some((transaction) => transaction.recurringItemId === item.id && transaction.date.slice(0, 7) === monthKey);
          const category = wallet.categories.find((entry) => entry.id === item.categoryId);
          const startsLater = Boolean(item.amountHistory?.length) && !recurringEntryAt(item, monthKey);
          const firstEntry = [...(item.amountHistory || [])].sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth))[0];
          return (
            <div className="recurring-overview-row" key={item.id}>
              <span className={`recurring-type-icon ${item.type}`}>{item.type === "income" ? "↗" : "↙"}</span>
              <div className="recurring-overview-name"><strong>{item.name}</strong><small>{category?.name || "Sin categoría"}</small></div>
              <strong className="recurring-overview-amount">{startsLater ? `Desde ${monthLabel(new Date(`${firstEntry.effectiveMonth}-01T12:00:00`))}` : formatMoney(recurringAmountAt(item, monthKey))}</strong>
              {registered ? <span className="registered-pill">✓ Registrado</span> : startsLater ? <span className="scheduled-pill">Programado</span> : <button className="button outline recurring-register" onClick={() => onRegister(item.id)}>Registrar</button>}
            </div>
          );
        })}
      </div>
    </section>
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
  const [editing, setEditing] = useState(() => location.state?.create
    ? { prefill: location.state.recurringId || null }
    : null);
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
          prefill={editing.prefill ? wallet.recurringItems.find((item) => item.id === editing.prefill) : null}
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

function TransactionModal({ initial, prefill, wallet, onClose, onSaved }) {
  const [form, setForm] = useState(
    initial
      ? { ...initial, amount: (initial.amount / 100).toFixed(2) }
      : {
          type: prefill?.type || "expense",
          description: prefill?.name || "",
          amount: prefill ? (recurringAmountAt(prefill, today().slice(0, 7)) / 100).toFixed(2) : "",
          categoryId: prefill?.categoryId || "",
          accountId: prefill?.accountId || wallet.accounts[0]?.id || "",
          date: today(),
          recurringItemId: prefill?.id || "",
        },
  );
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const categories = wallet.categories.filter((c) => c.type === form.type);
  const set = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "type" ? { categoryId: "", recurringItemId: "" } : {}),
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
      recurringItemId: form.recurringItemId || undefined,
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

function RecurringItems({ wallet, notify, onRegister }) {
  const location = useLocation();
  const navigate = useNavigate();
  const categoryFilter = new URLSearchParams(location.search).get("category");
  const createFromCategory = new URLSearchParams(location.search).has("create");
  const [editing, setEditing] = useState(() => createFromCategory
    ? { categoryId: categoryFilter || "", type: wallet.categories.find((category) => category.id === categoryFilter)?.type || "expense" }
    : null);
  useEffect(() => {
    if (createFromCategory) navigate(`/recurrents${categoryFilter ? `?category=${categoryFilter}` : ""}`, { replace: true, state: null });
  }, [categoryFilter, createFromCategory, navigate]);
  const [amountTarget, setAmountTarget] = useState(null);
  const currentMonth = today().slice(0, 7);
  const sorted = [...wallet.recurringItems]
    .filter((item) => !categoryFilter || item.categoryId === categoryFilter)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  const remove = async (item) => {
    if (wallet.transactions.some((transaction) => transaction.recurringItemId === item.id)) {
      notify("Este recurrente ya tiene movimientos. Podés editarlo para conservar el historial.");
      return;
    }
    if (window.confirm(`¿Eliminar “${item.name}” y su historial de importes?`) && await wallet.remove("recurringItems", item.id)) {
      notify("Recurrente eliminado");
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="MES A MES"
        title="Recurrentes"
        description={categoryFilter ? `Conceptos recurrentes de ${wallet.categories.find((category) => category.id === categoryFilter)?.name || "esta categoría"}.` : "Seguí cómo cambian tus ingresos y gastos habituales, y registralos cuando ocurran."}
        action={<button className="button primary" onClick={() => setEditing({})}><span className="button-plus" aria-hidden="true">+</span> Nuevo recurrente</button>}
      />
      <div className="recurring-intro"><span className="recurring-intro-icon">↻</span><p>El importe de referencia no crea movimientos por sí solo. Cuando cobres o pagues, registralo desde acá; así queda en tu historial real.</p></div>
      {sorted.length ? (
        <div className="recurring-card-list">
          {sorted.map((item) => {
            const history = [...(item.amountHistory || [])].sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth));
            const latest = history.at(-1);
            const previous = history.at(-2);
            const change = previous?.amount > 0 ? ((latest.amount - previous.amount) / previous.amount) * 100 : null;
            const registered = wallet.transactions.some((transaction) => transaction.recurringItemId === item.id && transaction.date.slice(0, 7) === currentMonth);
            const startsLater = Boolean(history.length) && !recurringEntryAt(item, currentMonth);
            const category = wallet.categories.find((entry) => entry.id === item.categoryId);
            return (
              <article className="panel recurring-card" key={item.id}>
                <div className="recurring-card-main">
                  <span className={`recurring-type-icon ${item.type}`}>{item.type === "income" ? "↗" : "↙"}</span>
                  <div className="recurring-card-title"><div><h2>{item.name}</h2><span className="recurring-category">{category?.name || "Categoría eliminada"}</span></div><span className={`recurring-kind ${item.type}`}>{item.type === "income" ? "Ingreso mensual" : "Gasto mensual"}</span></div>
                  <div className="recurring-card-amount"><strong>{formatMoney(latest?.amount || 0)}</strong><small>{startsLater ? `Empieza en ${monthLabel(new Date(`${latest.effectiveMonth}-01T12:00:00`))}` : "Referencia actual"}</small></div>
                </div>
                <div className="recurring-card-bottom">
                  <div className="recurring-change">{previous ? <><span className={change === 0 ? "change-same" : change > 0 ? "change-up" : "change-down"}>{change === 0 ? "Sin cambios" : `${change > 0 ? "↗" : "↘"} ${Math.abs(change).toFixed(1)}%`}</span><span>vs. {formatMoney(previous.amount)} en {monthLabel(new Date(`${previous.effectiveMonth}-01T12:00:00`))}</span></> : <span>Primer importe guardado{latest ? ` · desde ${monthLabel(new Date(`${latest.effectiveMonth}-01T12:00:00`))}` : ""}</span>}</div>
                  <div className="recurring-card-actions">
                    <button className="button ghost" onClick={() => setAmountTarget(item)}>Actualizar importe</button>
                    {registered ? <span className="registered-pill">✓ Registrado este mes</span> : startsLater ? <span className="scheduled-pill">Programado para más adelante</span> : <button className="button primary" onClick={() => onRegister(item.id)}>Registrar este mes</button>}
                    <div className="row-actions"><button title="Editar recurrente" onClick={() => setEditing(item)}>✎</button><button title="Eliminar recurrente" onClick={() => remove(item)}>×</button></div>
                  </div>
                </div>
                {history.length > 1 && <details className="recurring-history"><summary>Ver evolución de importes ({history.length})</summary><div className="history-list">{history.map((entry, index) => { const prior = history[index - 1]; const percent = prior?.amount ? ((entry.amount - prior.amount) / prior.amount) * 100 : null; return <div className="history-row" key={entry.id || entry.effectiveMonth}><span>{monthLabel(new Date(`${entry.effectiveMonth}-01T12:00:00`))}</span><strong>{formatMoney(entry.amount)}</strong><small>{percent === null ? "Inicio" : `${percent >= 0 ? "+" : "−"}${Math.abs(percent).toFixed(1)}%`}</small></div>; })}</div></details>}
              </article>
            );
          })}
        </div>
      ) : (
        <section className="panel"><EmptyState icon="↻" title="Todavía no guardaste recurrentes" text="Agregá un ingreso o gasto mensual para empezar a seguir su evolución." action={<button className="button outline" onClick={() => setEditing({})}><span className="button-plus" aria-hidden="true">+</span> Crear recurrente</button>} /></section>
      )}
      {editing && <RecurringModal initial={editing.id ? editing : null} defaults={editing.id ? null : editing} wallet={wallet} onClose={() => setEditing(null)} onSaved={(message) => { setEditing(null); notify(message); }} />}
      {amountTarget && <RecurringAmountModal item={amountTarget} wallet={wallet} onClose={() => setAmountTarget(null)} onSaved={(message) => { setAmountTarget(null); notify(message); }} />}
    </>
  );
}

function RecurringModal({ initial, defaults, wallet, onClose, onSaved }) {
  const [form, setForm] = useState(() => initial ? { name: initial.name, type: initial.type, categoryId: initial.categoryId } : { name: "", type: defaults?.type || "expense", categoryId: defaults?.categoryId || "" });
  const [amount, setAmount] = useState(initial ? String((initial.amountHistory?.at(-1)?.amount || 0) / 100) : "");
  const [effectiveMonth, setEffectiveMonth] = useState(today().slice(0, 7));
  const [problem, setProblem] = useState("");
  const categories = wallet.categories.filter((category) => category.type === form.type);
  const submit = async (event) => {
    event.preventDefault();
    setProblem("");
    if (!categories.length) { setProblem(`Primero creá una categoría de ${form.type === "income" ? "ingreso" : "gasto"}.`); return; }
    const amountCents = parseMoney(amount);
    if (amountCents <= 0) { setProblem("Ingresá un importe mayor a cero."); return; }
    if (initial && wallet.transactions.some((transaction) => transaction.recurringItemId === initial.id) && form.type !== initial.type) {
      setProblem("No podés cambiar el tipo de un recurrente que ya tiene movimientos."); return;
    }
    let ok;
    if (initial) {
      ok = await wallet.update("recurringItems", initial.id, { name: form.name.trim(), type: form.type, categoryId: form.categoryId });
    } else {
      ok = await wallet.add("recurringItems", {
        id: id(), name: form.name.trim(), type: form.type, categoryId: form.categoryId, frequency: "monthly", active: true,
        createdAt: new Date().toISOString(), amountHistory: [{ id: id(), amount: amountCents, effectiveMonth, createdAt: new Date().toISOString() }],
      });
    }
    if (ok) onSaved(initial ? "Recurrente actualizado" : "Recurrente creado");
    else setProblem("No se pudo guardar el recurrente.");
  };
  return <Modal title={initial ? "Editar recurrente" : "Nuevo recurrente"} onClose={onClose}><form className="form" onSubmit={submit}>
    <div className="segmented"><button type="button" className={form.type === "expense" ? "selected expense" : ""} onClick={() => setForm({ ...form, type: "expense", categoryId: "" })}>↙ Gasto</button><button type="button" className={form.type === "income" ? "selected income" : ""} onClick={() => setForm({ ...form, type: "income", categoryId: "" })}>↗ Ingreso</button></div>
    <label>Nombre del concepto<input autoFocus required maxLength="60" placeholder={form.type === "income" ? "Ej. Sueldo" : "Ej. Gasto telefónico"} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
    <label>Categoría<select required value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Elegí una categoría</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
    {!initial && <div className="form-row"><label>Importe inicial<input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0,00" /></label><label>Desde el mes<input required type="month" value={effectiveMonth} onChange={(event) => setEffectiveMonth(event.target.value)} /></label></div>}
    {problem && <div className="form-error">{problem}</div>}
    {!categories.length && <div className="form-hint">Necesitás una categoría antes de guardar. <NavLink to="/categories" onClick={onClose}>Crear categoría</NavLink></div>}
    <div className="modal-actions"><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary">{initial ? "Guardar cambios" : "Crear recurrente"}</button></div>
  </form></Modal>;
}

function RecurringAmountModal({ item, wallet, onClose, onSaved }) {
  const [amount, setAmount] = useState("");
  const lastEffectiveMonth = [...(item.amountHistory || [])].sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth)).at(-1)?.effectiveMonth || today().slice(0, 7);
  const [effectiveMonth, setEffectiveMonth] = useState(() => lastEffectiveMonth > today().slice(0, 7) ? lastEffectiveMonth : today().slice(0, 7));
  const [problem, setProblem] = useState("");
  const entries = [...(item.amountHistory || [])].sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth));
  const previous = entries.filter((entry) => entry.effectiveMonth < effectiveMonth).at(-1);
  const nextAmount = parseMoney(amount);
  const change = previous?.amount ? ((nextAmount - previous.amount) / previous.amount) * 100 : null;
  const submit = async (event) => {
    event.preventDefault();
    const cents = parseMoney(amount);
    if (cents <= 0) { setProblem("Ingresá un importe mayor a cero."); return; }
    const history = [...(item.amountHistory || []).filter((entry) => entry.effectiveMonth !== effectiveMonth), { id: id(), amount: cents, effectiveMonth, createdAt: new Date().toISOString() }].sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth));
    if (await wallet.update("recurringItems", item.id, { amountHistory: history })) onSaved("Importe actualizado");
    else setProblem("No se pudo guardar el nuevo importe.");
  };
  return <Modal title={`Actualizar “${item.name}”`} onClose={onClose}><form className="form" onSubmit={submit}>
    <div className="form-row"><label>Nuevo importe<input autoFocus required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0,00" /></label><label>Aplicar desde<input required type="month" min={lastEffectiveMonth} value={effectiveMonth} onChange={(event) => setEffectiveMonth(event.target.value)} /></label></div>
    {change !== null && amount && <div className={`change-preview ${change === 0 ? "same" : change > 0 ? "up" : "down"}`}><strong>{change === 0 ? "Sin cambios" : `${change > 0 ? "Aumenta" : "Disminuye"} ${Math.abs(change).toFixed(1)}%`}</strong><span>{formatMoney(nextAmount - previous.amount)} respecto de {formatMoney(previous.amount)}</span></div>}
    {problem && <div className="form-error">{problem}</div>}
    <div className="modal-actions"><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary">Guardar importe</button></div>
  </form></Modal>;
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
    if (wallet.transactions.some((t) => t.categoryId === c.id) || wallet.recurringItems.some((item) => item.categoryId === c.id)) {
      notify("No podés eliminar una categoría que tiene movimientos o recurrentes asociados");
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
                    <div className="category-row-copy"><strong>{c.name}</strong><NavLink className="category-recurring-link" to={`/recurrents?category=${encodeURIComponent(c.id)}${wallet.recurringItems.some((item) => item.categoryId === c.id) ? "" : "&create=1"}`}>{wallet.recurringItems.some((item) => item.categoryId === c.id) ? `${wallet.recurringItems.filter((item) => item.categoryId === c.id).length} recurrente(s)` : "Agregar recurrente"}</NavLink></div>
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
      (wallet.transactions.some((t) => t.categoryId === initial.id) || wallet.recurringItems.some((item) => item.categoryId === initial.id)) &&
      type !== initial.type
    ) {
      setProblem(
        "No podés cambiar el tipo de una categoría que ya tiene movimientos o recurrentes.",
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
