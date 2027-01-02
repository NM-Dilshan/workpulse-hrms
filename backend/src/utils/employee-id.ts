import { Counter } from "../models/Counter";
import { User } from "../models/User";
import { AppError } from "./AppError";

export async function nextEmployeeId() {
  // Include inactive accounts and older imports. Numeric order matters after 9999.
  const [legacy] = await User.aggregate<{ highest: number }>([
    { $match: { employeeId: /^EMP-[0-9]{4,}$/ } },
    {
      $group: {
        _id: null,
        highest: {
          $max: { $toDouble: { $substrBytes: ["$employeeId", 4, -1] } },
        },
      },
    },
  ]);
  const floor = legacy?.highest ?? 0;
  if (!Number.isSafeInteger(floor))
    throw new AppError(409, "Employee ID range exhausted");
  await Counter.updateOne(
    { _id: "employee" },
    { $max: { sequence: floor } },
    { upsert: true },
  );
  const next = await Counter.findOneAndUpdate(
    { _id: "employee", sequence: { $lt: Number.MAX_SAFE_INTEGER } },
    { $inc: { sequence: 1 } },
    { returnDocument: "after" },
  );
  if (!next) throw new AppError(409, "Employee ID range exhausted");
  return "EMP-" + String(next.sequence).padStart(4, "0");
}
