import { useCallback, useEffect, useState } from "react";

import { Laptop, LoaderCircle } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import UserSessionCard from "../../../components/settings/UserSessionCard";

import { authEndpoints } from "../../../services/auth.service";

import useApi from "../../../hooks/useApi";

import { useNotify } from "../../../context/notification";

import type { UserSession } from "../../../types/api.types";

const SessionsPage = () => {
  const { notify } = useNotify();
  const { loading, callApi } = useApi({ sessionsLoading: true });

  const [sessions, setSessions] = useState<UserSession[]>([]);

  const fetchSessions = useCallback(() => {
    callApi("sessionsLoading", authEndpoints.getUserSessions, {
      onSuccess: (response) => setSessions(response.data),
      onError: (error) =>
        notify.error(
          error instanceof Error ? error.message : "Couldn't load sessions!",
        ),
    });
  }, [callApi, notify]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        heading="Active sessions"
        subHeading="Review where your account is signed in and remove access you no longer recognize."
      />

      {loading.sessionsLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-light-border-primary bg-light-bg-primary py-16 text-sm text-light-text-secondary">
          <LoaderCircle size={18} className="animate-spin" /> Loading
          sessions...
        </div>
      ) : sessions.length ? (
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {sessions.map((session) => (
            <UserSessionCard
              key={session.deviceId}
              session={session}
              onRemove={fetchSessions}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-light-border-primary bg-light-bg-primary px-6 py-16 text-center text-light-text-secondary">
          <Laptop size={24} />

          <p className="font-medium text-light-text-primary">
            No active sessions found
          </p>

          <p className="text-sm">Your signed-in devices will appear here.</p>
        </div>
      )}
    </div>
  );
};

export default SessionsPage;
