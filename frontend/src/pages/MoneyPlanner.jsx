import React, { useMemo, useState } from "react";
import {
  EXPENSE_CATEGORIES,
  SKILL_WORK_OPTIONS,
  SKILLS,
} from "../data/moneyPlannerData";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const safeNumber = (value) => {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }

  return parsed;
};

const monthlyIncomeFromWage = (amount, wageType, workingDays) => {
  const wage = safeNumber(amount);

  if (wageType === "daily") {
    return wage * workingDays;
  }

  if (wageType === "weekly") {
    return wage * 4.33;
  }

  return wage;
};

const createInitialExpenses = () => {
  const expenses = [];

  EXPENSE_CATEGORIES.forEach((category) => {
    category.items.forEach((item) => {
      expenses.push({
        id: `${category.name}-${item}`,
        category: category.name,
        name: item,
        amount: "",
      });
    });
  });

  return expenses;
};

export default function MoneyPlanner() {
  const [income, setIncome] = useState("");
  const [wageType, setWageType] = useState("monthly");
  const [occupation, setOccupation] = useState("");
  const [workingDays, setWorkingDays] = useState("26");
  const [workingHours, setWorkingHours] = useState("8");

  const [expenses, setExpenses] = useState(createInitialExpenses);

  const [goal, setGoal] = useState("");
  const [selectedSkills, setSelectedSkills] = useState([]);

  const [extraDays, setExtraDays] = useState("0");
  const [extraHours, setExtraHours] = useState("0");

  const monthlyIncome = useMemo(() => {
    return monthlyIncomeFromWage(
      income,
      wageType,
      safeNumber(workingDays)
    );
  }, [income, wageType, workingDays]);

  const totalExpenses = useMemo(() => {
    return expenses.reduce(
      (total, expense) => total + safeNumber(expense.amount),
      0
    );
  }, [expenses]);

  const remainingMoney = monthlyIncome - totalExpenses;

  const dailyIncome =
    safeNumber(workingDays) > 0
      ? monthlyIncome / safeNumber(workingDays)
      : 0;

  const hourlyIncome =
    safeNumber(workingDays) > 0 && safeNumber(workingHours) > 0
      ? dailyIncome / safeNumber(workingHours)
      : 0;

  const additionalIncome =
    safeNumber(extraDays) * dailyIncome +
    safeNumber(extraHours) * hourlyIncome;

  const whatIfIncome = monthlyIncome + additionalIncome;
  const whatIfRemaining = whatIfIncome - totalExpenses;

  const extraMoneyGoal = safeNumber(goal);

  const requiredDays =
    dailyIncome > 0
      ? Math.ceil(extraMoneyGoal / dailyIncome)
      : 0;

  const requiredHours =
    hourlyIncome > 0
      ? Math.ceil(extraMoneyGoal / hourlyIncome)
      : 0;

  const combination = useMemo(() => {
    if (extraMoneyGoal <= 0 || dailyIncome <= 0) {
      return null;
    }

    let best = null;

    const maxDays = Math.min(
      31,
      Math.ceil(extraMoneyGoal / dailyIncome) + 2
    );

    for (let days = 0; days <= maxDays; days++) {
      const earnedFromDays = days * dailyIncome;
      const remainingGoal = Math.max(
        0,
        extraMoneyGoal - earnedFromDays
      );

      const hours =
        hourlyIncome > 0
          ? Math.ceil(remainingGoal / hourlyIncome)
          : 0;

      const total = earnedFromDays + hours * hourlyIncome;

      if (total < extraMoneyGoal) {
        continue;
      }

      const difference = total - extraMoneyGoal;

      const candidate = {
        days,
        hours,
        total,
        difference,
      };

      if (
        !best ||
        candidate.difference < best.difference ||
        (
          candidate.difference === best.difference &&
          candidate.days + candidate.hours <
            best.days + best.hours
        )
      ) {
        best = candidate;
      }
    }

    return best;
  }, [extraMoneyGoal, dailyIncome, hourlyIncome]);

  const updateExpense = (id, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === id
          ? { ...expense, amount: value }
          : expense
      )
    );
  };

  const addCustomExpense = () => {
    const id = `custom-${Date.now()}`;

    setExpenses((current) => [
      ...current,
      {
        id,
        category: "OTHER",
        name: "Custom expense",
        amount: "",
        custom: true,
      },
    ]);
  };

  const updateCustomExpenseName = (id, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === id
          ? { ...expense, name: value }
          : expense
      )
    );
  };

  const removeExpense = (id) => {
    setExpenses((current) =>
      current.filter((expense) => expense.id !== id)
    );
  };

  const toggleSkill = (skill) => {
    setSelectedSkills((current) =>
      current.includes(skill)
        ? current.filter((item) => item !== skill)
        : [...current, skill]
    );
  };

  const expensePercentage = (amount) => {
    if (totalExpenses <= 0) return 0;

    return Math.min(
      100,
      (safeNumber(amount) / totalExpenses) * 100
    );
  };

  return (
    <div className="min-h-screen bg-[#120d12] text-white">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">

        {/* HEADER */}
        <section className="mb-8">
          <div className="mb-3 inline-flex rounded-full border border-orange-300/20 bg-orange-300/10 px-4 py-2 text-sm text-orange-200">
            MONEY PLANNER
          </div>

          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Make your money
            <span className="text-orange-300"> work for you.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-white/60">
            A simple planning tool to understand your monthly money,
            explore extra-work possibilities, and see what changes
            when you work a little more.
          </p>
        </section>

        {/* INCOME + WORK */}
        <section className="mb-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold">
              Your work & income
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Enter simple numbers. Nothing is stored permanently.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Current income / wage
              </label>

              <input
                type="number"
                min="0"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                placeholder="18000"
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-lg outline-none transition focus:border-orange-300/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Wage type
              </label>

              <select
                value={wageType}
                onChange={(e) => setWageType(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Occupation
              </label>

              <input
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="Construction worker"
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-orange-300/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Working days per month
              </label>

              <input
                type="number"
                min="0"
                value={workingDays}
                onChange={(e) => setWorkingDays(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-orange-300/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Working hours per day
              </label>

              <input
                type="number"
                min="0"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-orange-300/50"
              />
            </div>

          </div>
        </section>

        {/* MONEY SUMMARY */}
        <section className="mb-6">
          <div className="grid gap-4 md:grid-cols-3">

            <div className="rounded-3xl border border-orange-300/20 bg-gradient-to-br from-orange-400/15 to-pink-400/5 p-6">
              <p className="text-sm text-white/50">
                Monthly income
              </p>

              <p className="mt-3 text-4xl font-bold text-orange-200">
                {money.format(monthlyIncome)}
              </p>

              <p className="mt-2 text-xs text-white/40">
                Estimated from your wage type
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
              <p className="text-sm text-white/50">
                Monthly expenses
              </p>

              <p className="mt-3 text-4xl font-bold">
                {money.format(totalExpenses)}
              </p>
            </div>

            <div className="rounded-3xl border border-emerald-300/20 bg-emerald-300/[0.06] p-6">
              <p className="text-sm text-white/50">
                Remaining
              </p>

              <p
                className={`mt-3 text-4xl font-bold ${
                  remainingMoney < 0
                    ? "text-red-300"
                    : "text-emerald-200"
                }`}
              >
                {money.format(remainingMoney)}
              </p>
            </div>

          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-sm text-white/50">
                Estimated daily income
              </p>

              <p className="mt-2 text-2xl font-semibold">
                {money.format(dailyIncome)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-sm text-white/50">
                Estimated hourly income
              </p>

              <p className="mt-2 text-2xl font-semibold">
                {money.format(hourlyIncome)}
              </p>
            </div>

          </div>
        </section>

        {/* EXPENSES */}
        <section className="mb-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">

          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-semibold">
                Monthly expenses
              </h2>

              <p className="mt-1 text-sm text-white/50">
                Add only what you want to include.
              </p>
            </div>

            <button
              onClick={addCustomExpense}
              className="rounded-xl border border-orange-300/30 bg-orange-300/10 px-4 py-2 text-sm text-orange-200 transition hover:bg-orange-300/20"
            >
              + Add expense
            </button>
          </div>

          <div className="space-y-6">

            {EXPENSE_CATEGORIES.map((category) => {
              const categoryExpenses = expenses.filter(
                (expense) =>
                  expense.category === category.name
              );

              if (categoryExpenses.length === 0) {
                return null;
              }

              return (
                <div key={category.name}>
                  <h3 className="mb-3 text-xs font-semibold tracking-[0.2em] text-orange-200/70">
                    {category.name}
                  </h3>

                  <div className="space-y-2">
                    {categoryExpenses.map((expense) => (
                      <div
                        key={expense.id}
                        className="flex flex-col gap-3 rounded-2xl border border-white/5 bg-black/10 p-3 sm:flex-row sm:items-center"
                      >
                        {expense.custom ? (
                          <input
                            value={expense.name}
                            onChange={(e) =>
                              updateCustomExpenseName(
                                expense.id,
                                e.target.value
                              )
                            }
                            placeholder="Expense name"
                            className="flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none"
                          />
                        ) : (
                          <span className="flex-1 text-sm text-white/70">
                            {expense.name}
                          </span>
                        )}

                        <div className="flex items-center gap-2">
                          <span className="text-white/40">
                            ₹
                          </span>

                          <input
                            type="number"
                            min="0"
                            value={expense.amount}
                            onChange={(e) =>
                              updateExpense(
                                expense.id,
                                e.target.value
                              )
                            }
                            placeholder="0"
                            className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none sm:w-36"
                          />

                          {expense.custom && (
                            <button
                              onClick={() =>
                                removeExpense(expense.id)
                              }
                              className="rounded-xl px-3 py-2 text-red-300 hover:bg-red-300/10"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        {safeNumber(expense.amount) > 0 && (
                          <div className="hidden w-24 sm:block">
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-orange-300"
                                style={{
                                  width: `${expensePercentage(
                                    expense.amount
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {expenses
              .filter((expense) => expense.custom)
              .length > 0 && (
              <div>
                <h3 className="mb-3 text-xs font-semibold tracking-[0.2em] text-orange-200/70">
                  OTHER
                </h3>

                <div className="space-y-2">
                  {expenses
                    .filter((expense) => expense.custom)
                    .map((expense) => (
                      <div
                        key={expense.id}
                        className="rounded-2xl border border-white/5 bg-black/10 p-3"
                      >
                        <div className="flex gap-3">
                          <input
                            value={expense.name}
                            onChange={(e) =>
                              updateCustomExpenseName(
                                expense.id,
                                e.target.value
                              )
                            }
                            placeholder="Expense name"
                            className="flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none"
                          />

                          <input
                            type="number"
                            min="0"
                            value={expense.amount}
                            onChange={(e) =>
                              updateExpense(
                                expense.id,
                                e.target.value
                              )
                            }
                            placeholder="Amount"
                            className="w-32 rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none"
                          />

                          <button
                            onClick={() =>
                              removeExpense(expense.id)
                            }
                            className="rounded-xl px-3 text-red-300 hover:bg-red-300/10"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

          </div>
        </section>

        {/* EXTRA MONEY */}
        <section className="mb-6 rounded-3xl border border-orange-300/20 bg-gradient-to-br from-orange-300/[0.08] via-pink-300/[0.04] to-transparent p-5 sm:p-7">

          <div className="mb-7">
            <span className="text-xs font-semibold tracking-[0.2em] text-orange-200">
              PLAN A LITTLE MORE
            </span>

            <h2 className="mt-2 text-3xl font-bold">
              I need extra money
            </h2>

            <p className="mt-2 text-white/50">
              Enter a target and see simple mathematical ways
              to reach it.
            </p>
          </div>

          <div className="mb-6 max-w-md">
            <label className="mb-2 block text-sm text-white/70">
              How much extra do you need?
            </label>

            <div className="flex items-center rounded-2xl border border-white/10 bg-black/20 px-4">
              <span className="text-white/50">₹</span>

              <input
                type="number"
                min="0"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="4000"
                className="w-full bg-transparent px-3 py-4 outline-none"
              />
            </div>
          </div>

          {extraMoneyGoal > 0 &&
          dailyIncome > 0 &&
          hourlyIncome > 0 ? (
            <div className="grid gap-4 md:grid-cols-3">

              <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
                <p className="text-xs tracking-wider text-white/40">
                  OPTION 01
                </p>

                <h3 className="mt-3 text-lg font-semibold">
                  Extra work days
                </h3>

                <p className="mt-4 text-3xl font-bold text-orange-200">
                  {requiredDays} days
                </p>

                <p className="mt-2 text-sm text-white/50">
                  ≈ {money.format(
                    requiredDays * dailyIncome
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
                <p className="text-xs tracking-wider text-white/40">
                  OPTION 02
                </p>

                <h3 className="mt-3 text-lg font-semibold">
                  Extra hours
                </h3>

                <p className="mt-4 text-3xl font-bold text-pink-200">
                  {requiredHours} hours
                </p>

                <p className="mt-2 text-sm text-white/50">
                  ≈ {money.format(
                    requiredHours * hourlyIncome
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-orange-300/20 bg-orange-300/[0.07] p-5">
                <p className="text-xs tracking-wider text-orange-200/60">
                  OPTION 03
                </p>

                <h3 className="mt-3 text-lg font-semibold">
                  Combination
                </h3>

                {combination ? (
                  <>
                    <p className="mt-4 text-2xl font-bold text-orange-200">
                      {combination.days} days
                      {combination.hours > 0 &&
                        ` + ${combination.hours} hours`}
                    </p>

                    <p className="mt-2 text-sm text-white/50">
                      ≈ {money.format(combination.total)}
                    </p>
                  </>
                ) : (
                  <p className="mt-4 text-sm text-white/50">
                    Not enough information yet.
                  </p>
                )}
              </div>

            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5 text-sm text-white/50">
              Enter your income, working days, working hours and
              an extra-money goal to see the calculation.
            </div>
          )}

          <p className="mt-5 text-xs leading-5 text-white/35">
            These are mathematical planning estimates only. They
            do not determine or claim legally permitted overtime
            rates.
          </p>
        </section>

        {/* WHAT IF */}
        <section className="mb-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">

          <div className="mb-6">
            <span className="text-xs font-semibold tracking-[0.2em] text-pink-200/70">
              WHAT IF?
            </span>

            <h2 className="mt-2 text-2xl font-semibold">
              What if I work extra?
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm text-white/60">
                Extra working days
              </label>

              <input
                type="number"
                min="0"
                value={extraDays}
                onChange={(e) =>
                  setExtraDays(e.target.value)
                }
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/60">
                Extra hours
              </label>

              <input
                type="number"
                min="0"
                value={extraHours}
                onChange={(e) =>
                  setExtraHours(e.target.value)
                }
                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none"
              />
            </div>

          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">

            <div className="rounded-2xl bg-black/20 p-5">
              <p className="text-sm text-white/40">
                Additional income
              </p>

              <p className="mt-2 text-2xl font-bold text-orange-200">
                {money.format(additionalIncome)}
              </p>
            </div>

            <div className="rounded-2xl bg-black/20 p-5">
              <p className="text-sm text-white/40">
                New monthly income
              </p>

              <p className="mt-2 text-2xl font-bold">
                {money.format(whatIfIncome)}
              </p>
            </div>

            <div className="rounded-2xl bg-black/20 p-5">
              <p className="text-sm text-white/40">
                New remaining amount
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-200">
                {money.format(whatIfRemaining)}
              </p>
            </div>

          </div>

        </section>

        {/* SKILLS */}
        <section className="mb-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">

          <div className="mb-6">
            <span className="text-xs font-semibold tracking-[0.2em] text-orange-200/70">
              WORK OPTIONS
            </span>

            <h2 className="mt-2 text-2xl font-semibold">
              What skills do you have?
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Choose skills to see predefined related work
              possibilities.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {SKILLS.map((skill) => {
              const selected = selectedSkills.includes(skill);

              return (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill)}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    selected
                      ? "border-orange-300/50 bg-orange-300/15 text-orange-200"
                      : "border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.07]"
                  }`}
                >
                  {skill}
                </button>
              );
            })}
          </div>

          {selectedSkills.length > 0 && (
            <div className="mt-7 grid gap-4 md:grid-cols-2">

              {selectedSkills.map((skill) => (
                <div
                  key={skill}
                  className="rounded-2xl border border-white/10 bg-black/15 p-5"
                >
                  <h3 className="font-semibold text-orange-200">
                    {skill}
                  </h3>

                  <ul className="mt-4 space-y-2">
                    {SKILL_WORK_OPTIONS[skill].map(
                      (work) => (
                        <li
                          key={work}
                          className="flex gap-2 text-sm text-white/60"
                        >
                          <span className="text-orange-300">
                            •
                          </span>

                          {work}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              ))}

            </div>
          )}

          {selectedSkills.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-white/40">
              Select one or more skills to explore related
              work options.
            </div>
          )}

        </section>

        {/* FOOTER NOTE */}
        <div className="pb-8 text-center text-xs leading-5 text-white/30">
          Astitva Money Planner provides simple mathematical
          planning estimates. It does not provide financial,
          employment, or legal advice.
        </div>

      </main>
    </div>
  );
}