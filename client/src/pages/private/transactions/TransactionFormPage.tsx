import { useCallback, useEffect, useState } from "react";

import dayjs from "dayjs";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftRight,
  BellRing,
  CalendarDays,
  IndianRupee,
  SquareUserRound,
  Tag,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";

import FormField from "../../../components/ui/FormField";
import CustomInput from "../../../components/ui/CustomInput";
import CustomButton from "../../../components/ui/CustomButton";
import CustomSelect from "../../../components/ui/CustomSelect";
import CustomTextArea from "../../../components/ui/CustomTextArea";
import CustomCheckbox from "../../../components/ui/CustomCheckbox";
import CustomDatePicker from "../../../components/ui/CustomDatePicker";

import { formatDateInISO } from "../../../utils/formatDate";
import { getUpdatedFields } from "../../../utils/getUpdatedFields";

import { transactionEndpoints } from "../../../services/transaction.service";

import useApi from "../../../hooks/useApi";
import useFieldErrors from "../../../hooks/useFieldErrors";
import useAccountOptions from "../../../hooks/useAccountOptions";
import useCategoryOptions from "../../../hooks/useCategoryOptions";
import useReminderOptions from "../../../hooks/useReminderOptions";
import useTransactionTypes from "../../../hooks/useTransactionTypes";

import { useNotify } from "../../../context/notification";

import type { TransactionPayload } from "../../../types/api.types";

const TransactionFormPage = () => {
  const today = dayjs().format("YYYY-MM-DD");

  const { notify } = useNotify();

  const { transactionId } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(transactionId);

  const { loading, callApi } = useApi({
    transactionLoading: true,
    saving: false,
  });
  const { loadingAccountOptions, accountOptions } = useAccountOptions();
  const { loadingCategoryOptions, categoryOptions } = useCategoryOptions();
  const { loadingReminderOptions, reminderOptions } = useReminderOptions();
  const { loadingTransactionTypes, transactionTypes } = useTransactionTypes();

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    setError,
    formState: { errors, dirtyFields },
  } = useForm<TransactionPayload>({
    mode: "onChange",
    defaultValues: {
      date: today,
      reminderId: null,
    },
  });
  const { addErrors } = useFieldErrors(setError);

  const selectedType = watch("type");
  const selectedReminderId = watch("reminderId");
  const isCredit = selectedType === "credit";
  const isReminderSelected = Boolean(selectedReminderId);

  const [customCategory, setCustomCategory] = useState<boolean>(false);

  const fetchTransaction = useCallback(() => {
    if (!transactionId) return;

    callApi(
      "transactionLoading",
      () => transactionEndpoints.getTransaction(transactionId),
      {
        onSuccess: (res) => {
          const data = res.data;
          reset({ ...data, date: formatDateInISO(data.date) });
        },
      },
    );
  }, [callApi, transactionId, reset]);

  const onSubmit: SubmitHandler<TransactionPayload> = (payload) => {
    const requestPayload = {
      ...payload,
      reminderId: payload.type === "debit" ? payload.reminderId || null : null,
    };
    const updatePayload = getUpdatedFields(
      {
        title: payload.title,
        date: payload.date,
        categoryId: payload.categoryId,
        note: payload.note,
      },
      {
        title: dirtyFields.title,
        date: dirtyFields.date,
        categoryId: dirtyFields.categoryId,
        note: dirtyFields.note,
      },
    );

    if (isEditing && Object.keys(updatePayload).length === 0) {
      notify.info("No changes to save.");
      return;
    }

    callApi(
      "saving",
      () =>
        isEditing && transactionId
          ? transactionEndpoints.updateTransaction(transactionId, updatePayload)
          : transactionEndpoints.addTransaction(requestPayload),
      {
        onSuccess: (res) => {
          notify.success(
            res?.message ||
            (isEditing ? "Transaction updated!" : "Transaction created!"),
          );

          navigate("/transactions");
        },
        onError: (error) => {
          addErrors(error);
          const errorMessage =
            error instanceof Error
              ? error?.message
              : isEditing
                ? "Couldn't update transaction!"
                : "Couldn't create transaction!";
          notify.error(errorMessage);
        },
      },
    );
  };

  useEffect(() => {
    fetchTransaction();
  }, [fetchTransaction]);



  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        heading={isEditing ? "Edit transaction" : "Add a transaction"}
        subHeading="Record money moving into or out of one of your accounts."
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full grid grid-cols-1 gap-5 rounded-3xl border border-light-border-primary bg-light-bg-primary p-5 shadow-[0_10px_38px_rgba(23,43,36,0.05)] sm:grid-cols-2 sm:p-8"
      >
        {/* Transaction Account */}
        <FormField
          id="accountId"
          label="Transaction Account"
          required
          error={errors?.accountId?.message}
        >
          <Controller
            name="accountId"
            control={control}
            rules={{ required: "Account is required!" }}
            render={({ field }) => (
              <CustomSelect
                id="accountId"
                icon={SquareUserRound}
                placeholder="Select"
                options={accountOptions}
                value={field?.value}
                onChange={field?.onChange}
                disabled={isEditing || loadingAccountOptions}
              />
            )}
          />
        </FormField>

        {/* Transaction Title */}
        <FormField
          id="title"
          label="Transaction Title"
          required
          error={errors?.title?.message}
        >
          <CustomInput
            id="title"
            icon={ArrowLeftRight}
            type="text"
            placeholder=""
            {...register("title", {
              required: "Transaction title is required!",
            })}
          />
        </FormField>

        {/* Transaction Date */}
        <FormField
          id="date"
          label="Transaction Date"
          required
          error={errors?.date?.message}
        >
          <CustomDatePicker
            id="date"
            icon={CalendarDays}
            placeholder="Select"
            max={today}
            {...register("date", {
              required: "Transaction date is required!",
            })}
          />
        </FormField>

        {/* Transaction Type */}
        <FormField
          id="type"
          label="Transaction Type"
          required
          error={errors?.type?.message}
        >
          <Controller
            name="type"
            control={control}
            rules={{ required: "Transaction type is required!" }}
            render={({ field }) => (
              <CustomSelect
                id="type"
                placeholder="Select"
                options={transactionTypes}
                value={field?.value}
                onChange={(value) => {
                  field.onChange(value);
                  if (value === "credit") setValue("reminderId", null);
                }}
                disabled={isEditing || loadingTransactionTypes}
              />
            )}
          />
        </FormField>

        {/* Reminder payment (debit only) */}
        <FormField
          id="reminderId"
          label="Pay reminder"
          error={errors?.reminderId?.message}
        >
          <Controller
            name="reminderId"
            control={control}
            render={({ field }) => (
              <CustomSelect
                id="reminderId"
                icon={BellRing}
                placeholder="No reminder"
                options={reminderOptions}
                value={field.value}
                onChange={(value) => {
                  field.onChange(value || null);

                  if (value) {
                    const selectedReminder = reminderOptions.find(
                      (reminder) => reminder.value === value,
                    );

                    if (selectedReminder) {
                      setValue("amount", selectedReminder.remainingDue, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }
                  }
                }}
                disabled={isEditing || isCredit || loadingReminderOptions}
              />
            )}
          />
        </FormField>

        {/* Custom Category Checkbox */}
        <FormField id="checkbox" label="Enter a new category" type="checkbox">
          <CustomCheckbox
            id="checkbox"
            checked={customCategory}
            onChange={(event) => {
              setValue("categoryId", null);
              setCustomCategory(event.target.checked);
            }}
          />
        </FormField>

        {/* Transaction Category */}
        <FormField
          id="categoryId"
          label={customCategory ? "New category" : "Category"}
          error={errors?.categoryId?.message}
        >
          {customCategory ? (
            <CustomInput
              id="categoryId"
              icon={Tag}
              type="text"
              placeholder=""
              {...register("categoryId")}
            />
          ) : (
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <CustomSelect
                  id="categoryId"
                  icon={Tag}
                  placeholder="Select"
                  options={categoryOptions}
                  value={field?.value}
                  onChange={field?.onChange}
                  disabled={loadingCategoryOptions}
                />
              )}
            />
          )}
        </FormField>

        {/* Amount */}
        <FormField
          id="amount"
          label={isReminderSelected ? "Amount (fixed by reminder)" : "Amount"}
          required
          error={errors?.amount?.message}
        >
          <CustomInput
            id="amount"
            icon={IndianRupee}
            type="number"
            min="0.01"
            step="0.01"
            placeholder="3000"
            {...register("amount", {
              required: "Amount is required!",
              valueAsNumber: true,
              validate: (value) =>
                (Number.isFinite(value) && value > 0) ||
                "Amount must be greater than 0!",
            })}
            disabled={isEditing}
            readOnly={isReminderSelected}
            className={
              isReminderSelected
                ? "cursor-not-allowed bg-light-input-bgDisabled"
                : ""
            }
          />
        </FormField>

        {/* Note */}
        <FormField id="note" label="Note" error={errors?.note?.message}>
          <CustomTextArea
            id="note"
            rows={4}
            placeholder=""
            {...register("note")}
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

export default TransactionFormPage;
