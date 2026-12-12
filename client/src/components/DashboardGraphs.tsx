import dayjs from "dayjs";
import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, CircleAlert, TrendingDown, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import formatCurrency from "../utils/formatCurrency";
import { formatDateInAlphaNumeric } from "../utils/formatDate";

import type { DashboardData } from "../types/api.types";

const chartColors = ["#24533d", "#5d8d6e", "#d49a3a", "#a85d51", "#6578ad"];

const Header = ({ title, path }: { title: string; path: string }) => (
  <div className="flex items-center justify-between">
    <h2 className="font-semibold text-light-text-primary">{title}</h2>

    <Link to={path} className="text-xs font-semibold text-[#24533d]">
      View all
    </Link>
  </div>
);

const Empty = ({ text }: { text: string }) => (
  <p className="py-6 text-center text-sm text-light-text-tertiary">{text}</p>
);

const change = (value: number, previous: number) =>
  previous ? ((value - previous) / Math.abs(previous)) * 100 : null;

const Metric = ({
  label,
  value,
  previous,
  color = "text-light-text-primary",
}: {
  label: string;
  value: number;
  previous?: number;
  color?: string;
}) => {
  const percentage = previous === undefined ? null : change(value, previous);

  return (
    <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[.13em] text-light-text-tertiary">
        {label}
      </p>

      <p className={`mt-3 text-2xl font-semibold tracking-tight ${color}`}>
        {formatCurrency(value)}
      </p>

      {percentage !== null && (
        <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-light-text-secondary">
          {percentage >= 0 ? (
            <TrendingUp size={14} className="text-[#27804f]" />
          ) : (
            <TrendingDown size={14} className="text-[#b85040]" />
          )}
          {Math.abs(percentage).toFixed(1)}% from previous period
        </p>
      )}
    </article>
  );
};


const DashboardGraphs = ({ dashboard }: { dashboard: DashboardData }) => {
  const {
    period,
    overview,
    cashFlowByDay,
    spendingByCategory,
    accountBalances,
    recentTransactions,
    reminders,
  } = dashboard || {}

  const { start, end } = period || {}

  const {
    totalBalance,
    income,
    previousIncome,
    expenses,
    previousExpenses,
    netCashFlow,
    previousNetCashFlow
  } = overview || {}

  const { pendingCount, totalOutstanding, overdueCount, upcoming } = reminders || {}

  return (
    <>
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#6b8f76]">
              {dayjs(start).format("DD MMM YYYY")} –{" "}
              {dayjs(end).format("DD MMM YYYY")}
            </p>

            <h2 className="mt-1 text-xl font-semibold text-light-text-primary">
              Financial overview
            </h2>
          </div>

          <p className="hidden text-sm text-light-text-tertiary sm:block">
            Transfers are excluded from cash flow.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Total balance"
            value={totalBalance}
          />

          <Metric
            label="Income"
            value={income}
            previous={previousIncome}
            color="text-[#27804f]"
          />

          <Metric
            label="Expenses"
            value={expenses}
            previous={previousExpenses}
            color="text-[#b85040]"
          />

          <Metric
            label="Net cash flow"
            value={netCashFlow}
            previous={previousNetCashFlow}
          />
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 sm:p-6">
          <h2 className="font-semibold text-light-text-primary">
            Cash flow
          </h2>

          <p className="mt-1 text-sm text-light-text-secondary">
            Daily income and expenses for the selected period.
          </p>

          {cashFlowByDay.length ? (
            <div className="mt-6 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={cashFlowByDay}
                  margin={{ top: 8, right: 4, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="incomeGradient"
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#5d9b6e"
                        stopOpacity={0.34}
                      />

                      <stop
                        offset="95%"
                        stopColor="#5d9b6e"
                        stopOpacity={0.02}
                      />
                    </linearGradient>

                    <linearGradient
                      id="expenseGradient"
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#d98271"
                        stopOpacity={0.28}
                      />

                      <stop
                        offset="95%"
                        stopColor="#d98271"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    vertical={false}
                    stroke="#e6ede7"
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="date"
                    tickFormatter={(value: string) =>
                      dayjs(value).format("DD MMM")
                    }
                    tick={{ fill: "#78907e", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={28}
                  />

                  <YAxis
                    tickFormatter={(value: number) => `₹${value}`}
                    tick={{ fill: "#78907e", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />

                  <Tooltip
                    labelFormatter={(value) =>
                      typeof value === "string"
                        ? formatDateInAlphaNumeric(value)
                        : value
                    }
                    formatter={(value) =>
                      typeof value === "number" ? formatCurrency(value) : ""
                    }
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #dfe9e1",
                      boxShadow: "0 8px 24px rgba(23,62,46,.12)",
                    }}
                  />

                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
                  />

                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#3d8a56"
                    strokeWidth={2.5}
                    fill="url(#incomeGradient)"
                  />

                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#c96856"
                    strokeWidth={2.5}
                    fill="url(#expenseGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-light-text-tertiary">
              Add transactions to see your cash flow.
            </p>
          )}
        </article>

        <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 sm:p-6">
          <h2 className="font-semibold text-light-text-primary">
            Spending by category
          </h2>

          <p className="mt-1 text-sm text-light-text-secondary">
            Where the selected period’s expenses went.
          </p>

          {spendingByCategory.length ? (
            <div className="mt-3 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spendingByCategory}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius="58%"
                    outerRadius="82%"
                    paddingAngle={3}
                    stroke="none"
                  >
                    {spendingByCategory.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={chartColors[index % chartColors.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value) =>
                      typeof value === "number" ? formatCurrency(value) : ""
                    }
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #dfe9e1",
                      boxShadow: "0 8px 24px rgba(23,62,46,.12)",
                    }}
                  />

                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 12, paddingTop: 6 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-light-text-tertiary">
              No expenses recorded this month.
            </p>
          )}
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5">
          <Header title="Account balances" path="/accounts" />{" "}
          <div className="mt-4 space-y-3">
            {accountBalances.length ? (
              accountBalances.slice(0, 5).map((account) => {
                const { _id, name, bank, currentBalance } = account || {}

                return (
                  <div
                    key={_id}
                    className="flex justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-light-text-primary">
                        {name}
                      </p>
                      <p className="truncate text-xs text-light-text-tertiary">
                        {bank?.name || "Bank account"}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">
                      {formatCurrency(currentBalance)}
                    </p>
                  </div>
                )
              })
            ) : (
              <Empty text="No accounts yet." />
            )}
          </div>
        </article>

        <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5">
          <Header title="Recent activity" path="/transactions" />{" "}
          <div className="mt-4 divide-y divide-light-border-primary">
            {recentTransactions.length ? (
              recentTransactions.map((transaction) => {
                const { _id, title, category, type, account, date, amount } = transaction || {}
                const credit = type === "credit";
                const Icon = credit ? ArrowDownLeft : ArrowUpRight;

                return (
                  <div
                    key={_id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`grid size-9 place-items-center rounded-xl ${credit ? "bg-[#e8f4ed] text-[#27804f]" : "bg-[#fff0ed] text-[#b85040]"}`}
                      >
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {title}
                        </p>
                        <p className="truncate text-xs text-light-text-tertiary">
                          {category?.name ||
                            account?.name ||
                            "Uncategorized"}{" "}
                          · {formatDateInAlphaNumeric(date)}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`shrink-0 text-sm font-semibold ${credit ? "text-[#27804f]" : "text-light-text-primary"}`}
                    >
                      {credit ? "+" : "-"}
                      {formatCurrency(amount)}
                    </p>
                  </div>
                );
              })
            ) : (
              <Empty text="No transactions yet." />
            )}
          </div>
        </article>

        <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5">
          <Header title="Upcoming reminders" path="/reminders" />
          <p className="mt-1 text-sm text-light-text-secondary">
            {pendingCount} pending ·{" "}
            {formatCurrency(totalOutstanding)} due
          </p>
          {overdueCount > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#fff0ed] px-2 py-1 text-xs font-semibold text-[#b85040]">
              <CircleAlert size={13} /> {overdueCount}{" "}
              overdue
            </p>
          )}
          <div className="mt-4 space-y-3">
            {upcoming.length ? (
              upcoming.map((reminder) => {
                const { _id, title, dueDate, remainingDue } = reminder || {}

                return (
                  <div
                    key={_id}
                    className="flex justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {title}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-light-text-tertiary">
                        <CalendarDays size={12} />
                        {formatDateInAlphaNumeric(dueDate)}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">
                      {formatCurrency(remainingDue)}
                    </p>
                  </div>
                )
              })
            ) : (
              <Empty text="No pending reminders." />
            )}
          </div>
        </article>
      </section>
    </>
  )
}

export default DashboardGraphs