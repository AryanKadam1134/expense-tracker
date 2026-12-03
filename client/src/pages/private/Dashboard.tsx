import { useCallback, useEffect, useState } from "react";

import dayjs from "dayjs";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  ChevronRight,
  CircleAlert,
  Plus,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from "lucide-react";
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

import FormField from "../../components/ui/FormField";
import CustomButton from "../../components/ui/CustomButton";
import CustomDatePicker from "../../components/ui/CustomDatePicker";

import formatCurrency from "../../utils/formatCurrency";
import { formatDateInAlphaNumeric } from "../../utils/formatDate";

import { dashboardEndpoints } from "../../services/dashboard.service";

import useApi from "../../hooks/useApi";

import { useAuth } from "../../context/auth/useAuth";

import type { DashboardData, DashboardParams } from "../../types/api.types";

const shortcuts = [
  ["Accounts", "/accounts", WalletCards],
  ["Transactions", "/transactions", ArrowLeftRight],
  ["Transfers", "/transfers", ArrowUpRight],
  ["Reminders", "/reminders", BellRing],
] as const;

const chartColors = ["#24533d", "#5d8d6e", "#d49a3a", "#a85d51", "#6578ad"];

const initialDateParams: Required<DashboardParams> = {
  startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
};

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

const DashboardSkeleton = () => (
  <div className="animate-pulse space-y-7" aria-label="Loading dashboard">
    <section>
      <div className="mb-4 flex items-end justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-light-bg-secondary" />
          <div className="h-6 w-44 rounded bg-light-bg-secondary" />
        </div>
        <div className="hidden h-4 w-52 rounded bg-light-bg-secondary sm:block" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5"
          >
            <div className="h-3 w-24 rounded bg-light-bg-secondary" />
            <div className="mt-4 h-8 w-36 rounded bg-light-bg-secondary" />
            <div className="mt-4 h-3 w-28 rounded bg-light-bg-secondary" />
          </div>
        ))}
      </div>
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <SkeletonPanel className="h-80" />
      <SkeletonPanel className="h-80" />
    </section>

    <section className="grid gap-5 xl:grid-cols-3">
      {Array.from({ length: 3 }, (_, index) => (
        <SkeletonPanel key={index} className="h-56" />
      ))}
    </section>
  </div>
);

const SkeletonPanel = ({ className }: { className: string }) => (
  <div
    className={`rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 ${className}`}
  >
    <div className="h-5 w-36 rounded bg-light-bg-secondary" />
    <div className="mt-2 h-3 w-52 rounded bg-light-bg-secondary" />
    <div className="mt-7 h-[calc(100%-76px)] rounded-xl bg-light-bg-secondary/70" />
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();

  const { loading, callApi } = useApi({ dashboardLoading: true });

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dateParams, setDateParams] =
    useState<Required<DashboardParams>>(initialDateParams);

  const fetchDashboard = useCallback(
    (params: DashboardParams) =>
      callApi(
        "dashboardLoading",
        () => dashboardEndpoints.getDashboard(params),
        {
          onSuccess: (response) => setDashboard(response.data),
        },
      ),
    [callApi],
  );

  useEffect(() => {
    fetchDashboard(initialDateParams);
  }, [fetchDashboard]);

  const firstName = user?.firstName || user?.username || "there";

  return (
    <main className="flex flex-col gap-7">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[#173e2e] px-6 py-8 text-white shadow-[0_18px_55px_rgba(23,62,46,.18)] sm:px-10 sm:py-10">
        <div className="absolute -right-20 -top-32 -z-10 size-97.5 rounded-full border border-white/10" />

        <div className="max-w-2xl">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[.16em] text-[#d5e8d8]">
            <span className="size-1.5 rounded-full bg-[#a9d5a7]" /> Finance
            overview
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Good to see you, {firstName}.
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#d4e1d7] sm:text-base">
            {dashboard
              ? `Here is how your money moved from ${dayjs(dashboard.period.start).format("DD MMM")} to ${dayjs(dashboard.period.end).format("DD MMM")}.`
              : "Loading your financial picture for this month."}
          </p>

          <Link
            to="/transactions/add"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d5edda] px-4 py-3 text-sm font-semibold text-[#173e2e] transition hover:bg-white"
          >
            <Plus size={17} /> Add a transaction
          </Link>
        </div>
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          fetchDashboard(dateParams);
        }}
        className="flex flex-col gap-3 rounded-2xl border border-light-border-primary bg-light-bg-primary p-4 shadow-sm sm:flex-row sm:items-end"
      >
        <FormField
          className="w-full"
          id="dashboard-start-date"
          label="Start date"
        >
          <CustomDatePicker
            id="dashboard-start-date"
            icon={CalendarDays}
            value={dateParams.startDate}
            max={dateParams.endDate}
            onChange={(event) =>
              setDateParams((previous) => ({
                ...previous,
                startDate: event.target.value,
              }))
            }
            required
          />
        </FormField>

        <FormField className="w-full" id="dashboard-end-date" label="End date">
          <CustomDatePicker
            id="dashboard-end-date"
            icon={CalendarDays}
            value={dateParams.endDate}
            min={dateParams.startDate}
            max={dayjs().format("YYYY-MM-DD")}
            onChange={(event) =>
              setDateParams((previous) => ({
                ...previous,
                endDate: event.target.value,
              }))
            }
            required
          />
        </FormField>

        <CustomButton
          name="Apply range"
          type="submit"
          loading={loading.dashboardLoading}
          className="shrink-0"
        />
      </form>

      {!dashboard && loading.dashboardLoading ? (
        <DashboardSkeleton />
      ) : !dashboard ? (
        <div className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-10 text-center text-sm text-light-text-tertiary">
          We couldn’t load your dashboard. Please refresh and try again.
        </div>
      ) : (
        <>
          <section>
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#6b8f76]">
                  {dayjs(dashboard.period.start).format("DD MMM YYYY")} –{" "}
                  {dayjs(dashboard.period.end).format("DD MMM YYYY")}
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
                value={dashboard.overview.totalBalance}
              />

              <Metric
                label="Income"
                value={dashboard.overview.income}
                previous={dashboard.overview.previousIncome}
                color="text-[#27804f]"
              />

              <Metric
                label="Expenses"
                value={dashboard.overview.expenses}
                previous={dashboard.overview.previousExpenses}
                color="text-[#b85040]"
              />

              <Metric
                label="Net cash flow"
                value={dashboard.overview.netCashFlow}
                previous={dashboard.overview.previousNetCashFlow}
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

              {dashboard.cashFlowByDay.length ? (
                <div className="mt-6 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={dashboard.cashFlowByDay}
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

              {dashboard.spendingByCategory.length ? (
                <div className="mt-3 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboard.spendingByCategory}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius="58%"
                        outerRadius="82%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {dashboard.spendingByCategory.map((item, index) => (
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
                {dashboard.accountBalances.length ? (
                  dashboard.accountBalances.slice(0, 5).map((account) => (
                    <div
                      key={account._id}
                      className="flex justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-light-text-primary">
                          {account.name}
                        </p>
                        <p className="truncate text-xs text-light-text-tertiary">
                          {account.bank?.name || "Bank account"}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold">
                        {formatCurrency(account.currentBalance)}
                      </p>
                    </div>
                  ))
                ) : (
                  <Empty text="No accounts yet." />
                )}
              </div>
            </article>

            <article className="rounded-2xl border border-light-border-primary bg-light-bg-primary p-5">
              <Header title="Recent activity" path="/transactions" />{" "}
              <div className="mt-4 divide-y divide-light-border-primary">
                {dashboard.recentTransactions.length ? (
                  dashboard.recentTransactions.map((transaction) => {
                    const credit = transaction.type === "credit";
                    const Icon = credit ? ArrowDownLeft : ArrowUpRight;
                    return (
                      <div
                        key={transaction._id}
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
                              {transaction.title}
                            </p>
                            <p className="truncate text-xs text-light-text-tertiary">
                              {transaction.category?.name ||
                                transaction.account?.name ||
                                "Uncategorized"}{" "}
                              · {formatDateInAlphaNumeric(transaction.date)}
                            </p>
                          </div>
                        </div>
                        <p
                          className={`shrink-0 text-sm font-semibold ${credit ? "text-[#27804f]" : "text-light-text-primary"}`}
                        >
                          {credit ? "+" : "-"}
                          {formatCurrency(transaction.amount)}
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
                {dashboard.reminders.pendingCount} pending ·{" "}
                {formatCurrency(dashboard.reminders.totalOutstanding)} due
              </p>
              {dashboard.reminders.overdueCount > 0 && (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#fff0ed] px-2 py-1 text-xs font-semibold text-[#b85040]">
                  <CircleAlert size={13} /> {dashboard.reminders.overdueCount}{" "}
                  overdue
                </p>
              )}
              <div className="mt-4 space-y-3">
                {dashboard.reminders.upcoming.length ? (
                  dashboard.reminders.upcoming.map((reminder) => (
                    <div
                      key={reminder._id}
                      className="flex justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {reminder.title}
                        </p>
                        <p className="inline-flex items-center gap-1 text-xs text-light-text-tertiary">
                          <CalendarDays size={12} />
                          {formatDateInAlphaNumeric(reminder.dueDate)}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold">
                        {formatCurrency(reminder.remainingDue)}
                      </p>
                    </div>
                  ))
                ) : (
                  <Empty text="No pending reminders." />
                )}
              </div>
            </article>
          </section>

          <section>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[.15em] text-[#6b8f76]">
              Quick actions
            </p>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {shortcuts.map(([title, path, Icon]) => (
                <Link
                  key={title}
                  to={path}
                  className="group flex items-center gap-3 rounded-2xl border border-light-border-primary bg-light-bg-primary p-4 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-[#eaf3ec] text-[#24533d]">
                    <Icon size={19} />
                  </span>

                  <span className="flex-1 font-semibold">{title}</span>

                  <ChevronRight
                    size={16}
                    className="text-light-text-tertiary transition group-hover:translate-x-1"
                  />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
};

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

export default Dashboard;
