import { useNavigate } from "react-router-dom";
import { Fingerprint, LockKeyhole } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";

const settings = [
  {
    title: "Change password",
    description: "Update your sign-in password.",
    icon: LockKeyhole,
    path: "password",
  },
  {
    title: "Active sessions",
    description: "Review and remove signed-in devices.",
    icon: Fingerprint,
    path: "sessions",
  },
];

const SettingsPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        heading="Settings"
        subHeading="Manage your password and signed-in devices."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {settings.map(({ title, description, icon: Icon, path }) => (
          <button
            key={path}
            type="button"
            onClick={() => navigate(path)}
            className="group rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-[#eaf3ec] text-[#174936]">
              <Icon size={20} />
            </div>

            <p className="font-semibold text-light-text-primary">{title}</p>

            <p className="mt-1 text-sm text-light-text-secondary">
              {description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SettingsPage;
