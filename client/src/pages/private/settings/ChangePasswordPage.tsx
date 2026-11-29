import { useCallback, useEffect, useState } from "react";

import { useForm, type SubmitHandler } from "react-hook-form";
import { LockKeyhole } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";

import FormField from "../../../components/ui/FormField";
import CustomButton from "../../../components/ui/CustomButton";
import CustomInputPassword from "../../../components/ui/CustomInputPassword";

import { passwordValidation } from "../../../utils/formValidations";

import { authEndpoints } from "../../../services/auth.service";

import useApi from "../../../hooks/useApi";
import useFieldErrors from "../../../hooks/useFieldErrors";

import { useNotify } from "../../../context/notification";

import type { ChangePasswordPayload } from "../../../types/api.types";

const ChangePasswordPage = () => {
  const { notify } = useNotify();
  const { loading, callApi } = useApi({ checking: true, saving: false });

  const [hasPassword, setHasPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordPayload>({ mode: "onChange" });
  const { addErrors } = useFieldErrors(setError);
  const newPassword = watch("new_password");

  const fetchPasswordStatus = useCallback(() => {
    callApi("checking", authEndpoints.checkPassword, {
      onSuccess: (response) => setHasPassword(response.data),
      onError: () => notify.error("Couldn't check password status!"),
    });
  }, [callApi, notify]);

  useEffect(() => {
    fetchPasswordStatus();
  }, [fetchPasswordStatus]);

  const onSubmit: SubmitHandler<ChangePasswordPayload> = (payload) => {
    callApi("saving", () => authEndpoints.changePassword(payload), {
      onSuccess: (response) => {
        reset();
        setHasPassword(true);
        notify.success(response.message || "Password changed!");
      },
      onError: (error) => {
        addErrors(error);
        notify.error(
          error instanceof Error ? error.message : "Couldn't change password!",
        );
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        heading="Change password"
        subHeading="Keep your account secure with a strong password."
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid max-w-3xl gap-5 rounded-2xl border border-light-border-primary bg-light-bg-primary p-5 shadow-sm sm:grid-cols-2 sm:p-7"
      >
        {loading.checking ? (
          <p className="col-span-full text-sm text-light-text-secondary">
            Checking password status...
          </p>
        ) : (
          <>
            {hasPassword && (
              <FormField
                id="old_password"
                label="Current password"
                required
                error={errors.old_password?.message}
              >
                <CustomInputPassword
                  id="old_password"
                  icon={LockKeyhole}
                  {...register("old_password", {
                    required: "Current password is required!",
                    ...passwordValidation(),
                  })}
                />
              </FormField>
            )}

            <FormField
              id="new_password"
              label="New password"
              required
              error={errors.new_password?.message}
            >
              <CustomInputPassword
                id="new_password"
                icon={LockKeyhole}
                {...register("new_password", {
                  required: "New password is required!",
                  ...passwordValidation(),
                })}
              />
            </FormField>

            <FormField
              id="confirm_password"
              label="Confirm new password"
              required
              error={errors.confirm_password?.message}
            >
              <CustomInputPassword
                id="confirm_password"
                icon={LockKeyhole}
                {...register("confirm_password", {
                  required: "Please confirm your new password!",
                  ...passwordValidation(),
                  validate: (value) =>
                    value === newPassword || "Passwords do not match!",
                })}
              />
            </FormField>

            <div className="col-span-full flex justify-end">
              <CustomButton
                type="submit"
                name={loading.saving ? "Saving..." : "Save password"}
                loading={loading.saving}
              />
            </div>
          </>
        )}
      </form>
    </div>
  );
};

export default ChangePasswordPage;
