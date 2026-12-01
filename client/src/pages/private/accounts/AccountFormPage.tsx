import { useCallback, useEffect } from "react";

import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { IndianRupee, Landmark, SquareUserRound } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";

import FormField from "../../../components/ui/FormField";
import CustomInput from "../../../components/ui/CustomInput";
import CustomButton from "../../../components/ui/CustomButton";
import CustomSelect from "../../../components/ui/CustomSelect";

import { getUpdatedFields } from "../../../utils/getUpdatedFields";

import { accountEndpoints } from "../../../services/account.service";

import useApi from "../../../hooks/useApi";
import useFieldErrors from "../../../hooks/useFieldErrors";
import useBankOptions from "../../../hooks/useBankOptions";
import useAccountTypes from "../../../hooks/useAccountTypes";

import { useNotify } from "../../../context/notification";

import type { AccountPayload } from "../../../types/api.types";

const AccountFormPage = () => {
  const { notify } = useNotify();

  const { accountId } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(accountId);

  const { loading, callApi } = useApi({
    accountLoading: true,
    saving: false,
  });
  const { loadingAccountTypes, accountTypes } = useAccountTypes();
  const { loadingBankOptions, bankOptions } = useBankOptions();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, dirtyFields },
  } = useForm<AccountPayload>({
    mode: "onChange",
  });
  const { addErrors } = useFieldErrors(setError);

  const fetchAccount = useCallback(() => {
    if (!accountId) return;

    callApi("accountLoading", () => accountEndpoints.getAccount(accountId), {
      onSuccess: (res) => {
        reset(res.data);
      },
    });
  }, [callApi, accountId, reset]);

  const onSubmit: SubmitHandler<AccountPayload> = (payload) => {
    const updatePayload = getUpdatedFields(payload, dirtyFields);

    if (isEditing && Object.keys(updatePayload).length === 0) {
      notify.info("No changes to save.");
      return;
    }

    callApi(
      "saving",
      () =>
        isEditing && accountId
          ? accountEndpoints.updateAccount(accountId, updatePayload)
          : accountEndpoints.addAccount(payload),
      {
        onSuccess: (res) => {
          notify.success(
            res?.message ||
              (isEditing ? "Account updated!" : "Account created!"),
          );

          navigate("/accounts");
        },
        onError: (error) => {
          addErrors(error);
          const errorMessage =
            error instanceof Error
              ? error?.message
              : isEditing
                ? "Couldn't update account!"
                : "Couldn't create account!";
          notify.error(errorMessage);
        },
      },
    );
  };

  useEffect(() => {
    fetchAccount();
  }, [fetchAccount]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        heading={isEditing ? "Update account details" : "Add an account"}
        subHeading="Organize the accounts you use to manage your money."
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full grid grid-cols-1 gap-5 rounded-3xl border border-light-border-primary bg-light-bg-primary p-5 shadow-[0_10px_38px_rgba(23,43,36,0.05)] sm:grid-cols-2 sm:p-8"
      >
        {/* Bank Name */}
        <FormField
          id="bankId"
          label="Bank Name"
          required
          error={errors?.bankId?.message}
        >
          <Controller
            name="bankId"
            control={control}
            render={({ field }) => (
              <CustomSelect
                id="bankId"
                icon={Landmark}
                placeholder="Select"
                options={bankOptions}
                value={field?.value}
                onChange={field?.onChange}
                disabled={loadingBankOptions}
              />
            )}
          />
        </FormField>

        {/* Account Name */}
        <FormField
          id="name"
          label="Account Name"
          required
          error={errors?.name?.message}
        >
          <CustomInput
            id="name"
            icon={SquareUserRound}
            type="text"
            placeholder="Trading Account"
            {...register("name", {
              required: "Account name is required!",
            })}
          />
        </FormField>

        {/* Account Number */}
        <FormField
          id="accountNumber"
          label="Account Number"
          error={errors?.accountNumber?.message}
        >
          <CustomInput
            id="accountNumber"
            type="number"
            placeholder="*****7887"
            {...register("accountNumber")}
          />
        </FormField>

        {/* Account Type */}
        <FormField
          id="accountType"
          label="Account Type"
          error={errors?.accountType?.message}
        >
          <Controller
            name="accountType"
            control={control}
            render={({ field }) => (
              <CustomSelect
                id="accountType"
                placeholder="Select"
                options={accountTypes}
                value={field?.value}
                onChange={field?.onChange}
                disabled={loadingAccountTypes}
              />
            )}
          />
        </FormField>

        {/* Opening Balance */}
        <FormField
          id="openingBalance"
          label="Opening Balance"
          required
          error={errors?.openingBalance?.message}
        >
          <CustomInput
            id="openingBalance"
            icon={IndianRupee}
            type="number"
            step="0.01"
            placeholder="******"
            {...register("openingBalance", {
              required: "Opening balance is required!",
              valueAsNumber: true,
            })}
            disabled={isEditing}
          />
        </FormField>

        <div className="col-span-full flex justify-end gap-2">
          <CustomButton
            type="button"
            name="Cancel"
            variant="green"
            onClick={() => navigate(-1)}
            disabled={loading.saving}
          />

          <CustomButton
            type="submit"
            name={loading.saving ? "Saving..." : "Save"}
            loading={loading.saving}
          />
        </div>
      </form>
    </div>
  );
};

export default AccountFormPage;
