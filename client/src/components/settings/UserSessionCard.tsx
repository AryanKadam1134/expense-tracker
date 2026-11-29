import { Check, Clock3, Laptop, LogOut } from "lucide-react";

import CustomButton from "../ui/CustomButton";

import { formatDateInAlphaNumeric } from "../../utils/formatDate";

import { authEndpoints } from "../../services/auth.service";

import useApi from "../../hooks/useApi";

import { useAuth } from "../../context/auth";
import { useNotify } from "../../context/notification";

import type { UserSession } from "../../types/api.types";

type UserSessionCardProps = {
  session: UserSession;
  onRemove: () => void;
};

const UserSessionCard = ({ session, onRemove }: UserSessionCardProps) => {
  const { notify } = useNotify();
  const { deviceId, clearSession } = useAuth();
  const { loading, callApi } = useApi({ removing: false });
  const isCurrentSession = session.deviceId === deviceId;

  const removeSession = () => {
    if (!session.deviceId) return;

    callApi(
      "removing",
      () => authEndpoints.removeSession({ deviceId: session.deviceId! }),
      {
        onSuccess: (response) => {
          if (response.data.isCurrentSession) {
            clearSession();
            return;
          }

          onRemove();
          notify.success(response.message || "Session removed!");
        },
        onError: (error) =>
          notify.error(
            error instanceof Error ? error.message : "Couldn't remove session!",
          ),
      },
    );
  };

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf3ec] text-[#174936]">
            <Laptop size={20} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-light-text-primary">
              {isCurrentSession ? "This device" : "Signed-in device"}
            </p>
            <p className="mt-1 truncate text-xs text-light-text-secondary">
              {session.userAgent || "Unknown browser"}
            </p>
          </div>
        </div>
        {isCurrentSession && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f4ed] px-2.5 py-1 text-[11px] font-semibold text-[#27804f]">
            <Check size={13} /> Current
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 border-y border-light-border-primary py-3 text-xs text-light-text-secondary">
        <Clock3 size={14} /> Signed in{" "}
        {formatDateInAlphaNumeric(session.createdAt)}
        <span className="mx-1">·</span>
        {session.rememberMe ? "Remembered" : "Temporary"}
      </div>

      <CustomButton
        type="button"
        name={loading.removing ? "Removing..." : "Remove session"}
        icon={LogOut}
        variant="red"
        size="small"
        onClick={removeSession}
        disabled={!session.deviceId}
        loading={loading.removing}
      />
    </article>
  );
};

export default UserSessionCard;
