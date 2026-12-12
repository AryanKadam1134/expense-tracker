import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import dayjs from "dayjs";
import { Link } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  ChevronRight,
  Plus,
  WalletCards,
} from "lucide-react";

const DashboardGraphs = lazy(() => import("../../components/DashboardGraphs"))

import FormField from "../../components/ui/FormField";
import CustomButton from "../../components/ui/CustomButton";
import CustomDatePicker from "../../components/ui/CustomDatePicker";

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

const initialDateParams: Required<DashboardParams> = {
  startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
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
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardGraphs dashboard={dashboard} />
        </Suspense>
      )}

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
    </main>
  );
};



export default Dashboard;
