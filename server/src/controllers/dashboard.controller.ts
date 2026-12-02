import { Types } from "mongoose";

import { Account } from "../models/account.model.ts";
import { Reminder } from "../models/reminder.model.ts";
import { Transaction } from "../models/transaction.model.ts";

import ApiRes from "../utils/ApiRes.ts";
import ApiError from "../utils/ApiError.ts";
import { asynchandler } from "../utils/asynchandler.ts";

const getDateQuery = (value: unknown, field: string) => {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `Enter a valid ${field}!`, {
      [field]: [`Enter a valid ${field}!`],
    });
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `Enter a valid ${field}!`, {
      [field]: [`Enter a valid ${field}!`],
    });
  }

  return date;
};

const getDashboard = asynchandler(async (req, res) => {
  const ownerId = req.user?._id;

  if (!ownerId) {
    throw new ApiError(401, "Authentication required!");
  }

  const now = new Date();
  const defaultStartDate = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const startDate =
    getDateQuery(req.query.startDate, "startDate") ?? defaultStartDate;
  const selectedEndDate = getDateQuery(req.query.endDate, "endDate");
  const endDate = selectedEndDate
    ? new Date(selectedEndDate.getTime() + 24 * 60 * 60 * 1000)
    : defaultEndDate;

  if (startDate >= endDate) {
    throw new ApiError(400, "End date must be after the start date!", {
      endDate: ["End date must be after the start date!"],
    });
  }

  const previousStartDate = new Date(
    startDate.getTime() - (endDate.getTime() - startDate.getTime()),
  );
  const userId = new Types.ObjectId(ownerId);
  const normalTransactionMatch = {
    ownerId: userId,
    transferId: { $exists: false },
  };

  const [
    accountBalances,
    currentCashFlow,
    previousCashFlow,
    cashFlowByDay,
    spendingByCategory,
    reminderSummary,
    upcomingReminders,
    recentTransactions,
  ] = await Promise.all([
    Account.aggregate<{
      _id: Types.ObjectId;
      name: string;
      currentBalance: number;
      bank: { _id: Types.ObjectId; name: string } | null;
    }>([
      { $match: { ownerId: userId } },
      {
        $lookup: {
          from: "banks",
          localField: "bankId",
          foreignField: "_id",
          as: "bank",
        },
      },
      { $unwind: { path: "$bank", preserveNullAndEmptyArrays: true } },
      { $sort: { currentBalance: -1, name: 1 } },
      { $project: { name: 1, currentBalance: 1, bank: { _id: 1, name: 1 } } },
    ]),
    Transaction.aggregate<{ _id: string; total: number }>([
      {
        $match: {
          ...normalTransactionMatch,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    Transaction.aggregate<{ _id: string; total: number }>([
      {
        $match: {
          ...normalTransactionMatch,
          date: { $gte: previousStartDate, $lt: startDate },
        },
      },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    Transaction.aggregate<{ date: string; income: number; expenses: number }>([
      {
        $match: {
          ...normalTransactionMatch,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
      {
        $group: {
          _id: "$_id.date",
          income: {
            $sum: { $cond: [{ $eq: ["$_id.type", "credit"] }, "$total", 0] },
          },
          expenses: {
            $sum: { $cond: [{ $eq: ["$_id.type", "debit"] }, "$total", 0] },
          },
        },
      },
      { $project: { _id: 0, date: "$_id", income: 1, expenses: 1 } },
      { $sort: { date: 1 } },
    ]),
    Transaction.aggregate<{ name: string; amount: number }>([
      {
        $match: {
          ...normalTransactionMatch,
          type: "debit",
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ["$category.name", "Uncategorized"] },
          amount: { $sum: "$amount" },
        },
      },
      { $project: { _id: 0, name: "$_id", amount: 1 } },
      { $sort: { amount: -1, name: 1 } },
    ]),
    Reminder.aggregate<{
      pendingCount: number;
      totalOutstanding: number;
      overdueCount: number;
    }>([
      { $match: { ownerId: userId, isPaid: { $ne: true } } },
      {
        $group: {
          _id: null,
          pendingCount: { $sum: 1 },
          totalOutstanding: { $sum: "$remainingDue" },
          overdueCount: { $sum: { $cond: [{ $lt: ["$dueDate", now] }, 1, 0] } },
        },
      },
      {
        $project: {
          _id: 0,
          pendingCount: 1,
          totalOutstanding: 1,
          overdueCount: 1,
        },
      },
    ]),
    Reminder.find({ ownerId: userId, isPaid: { $ne: true } })
      .sort({ dueDate: 1 })
      .limit(3)
      .select("title remainingDue dueDate")
      .lean(),
    Transaction.aggregate<{
      _id: Types.ObjectId;
      title: string;
      type: string;
      amount: number;
      date: Date;
      account: { name: string } | null;
      category: { name: string } | null;
    }>([
      {
        $match: {
          ...normalTransactionMatch,
          date: { $gte: startDate, $lt: endDate },
        },
      },
      { $sort: { date: -1, createdAt: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: "accounts",
          localField: "accountId",
          foreignField: "_id",
          as: "account",
        },
      },
      { $unwind: { path: "$account", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          title: 1,
          type: 1,
          amount: 1,
          date: 1,
          account: { name: 1 },
          category: { name: 1 },
        },
      },
    ]),
  ]);

  const getTypeTotal = (
    totals: { _id: string; total: number }[],
    type: string,
  ) => totals.find((total) => total._id === type)?.total ?? 0;
  const income = getTypeTotal(currentCashFlow, "credit");
  const expenses = getTypeTotal(currentCashFlow, "debit");
  const previousIncome = getTypeTotal(previousCashFlow, "credit");
  const previousExpenses = getTypeTotal(previousCashFlow, "debit");

  return res.status(200).json(
    new ApiRes(
      200,
      {
        period: {
          start: startDate,
          end: new Date(endDate.getTime() - 24 * 60 * 60 * 1000),
        },
        overview: {
          totalBalance: accountBalances.reduce(
            (total, account) => total + account.currentBalance,
            0,
          ),
          income,
          expenses,
          netCashFlow: income - expenses,
          previousIncome,
          previousExpenses,
          previousNetCashFlow: previousIncome - previousExpenses,
        },
        accountBalances,
        cashFlowByDay,
        spendingByCategory,
        reminders: {
          pendingCount: reminderSummary[0]?.pendingCount ?? 0,
          totalOutstanding: reminderSummary[0]?.totalOutstanding ?? 0,
          overdueCount: reminderSummary[0]?.overdueCount ?? 0,
          upcoming: upcomingReminders,
        },
        recentTransactions,
      },
      "Dashboard fetched!",
    ),
  );
});

export { getDashboard };
