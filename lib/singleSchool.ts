import bcrypt from "bcryptjs";
import { AdminModel } from "@/lib/models/Admin";
import { SchoolModel, type SchoolDoc } from "@/lib/models/School";

export const SINGLE_SCHOOL_NAME = "UCLM";
export const DEFAULT_ADMIN_USERNAME = "admin";

export async function ensureSingleSchoolUclm(): Promise<SchoolDoc> {
  const school = await SchoolModel.findOneAndUpdate(
    { name: SINGLE_SCHOOL_NAME },
    {
      $set: { name: SINGLE_SCHOOL_NAME, enabled: true, sortOrder: 0 },
      $setOnInsert: { dailyCapacity: 0 },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  if (!school) {
    throw new Error("Failed to upsert UCLM school");
  }

  // "Solo UCLM" means every other school should be disabled so it never shows up.
  await SchoolModel.updateMany(
    { _id: { $ne: school._id } },
    { $set: { enabled: false } }
  );

  return school;
}

function adminBootstrapConfig():
  | { username: string; password?: string; passwordHash?: string }
  | null {
  const username = String(
    process.env.ADMIN_BOOTSTRAP_USERNAME ?? DEFAULT_ADMIN_USERNAME
  ).trim();
  const password =
    typeof process.env.ADMIN_BOOTSTRAP_PASSWORD === "string"
      ? process.env.ADMIN_BOOTSTRAP_PASSWORD
      : undefined;
  const passwordHash =
    typeof process.env.ADMIN_BOOTSTRAP_PASSWORD_HASH === "string"
      ? process.env.ADMIN_BOOTSTRAP_PASSWORD_HASH
      : undefined;

  // If nothing is configured, don't try to manage admin credentials automatically.
  if (!password && !passwordHash) return null;

  return { username, password, passwordHash };
}

export async function ensureBootstrapAdmin(args: {
  schoolId: SchoolDoc["_id"];
}): Promise<void> {
  const cfg = adminBootstrapConfig();
  if (!cfg) return;

  const existing = await AdminModel.findOne({ username: cfg.username });

  const desiredHash = cfg.passwordHash ?? (await bcrypt.hash(cfg.password ?? "", 12));

  if (!existing) {
    await AdminModel.create({
      username: cfg.username,
      passwordHash: desiredHash,
      schoolId: args.schoolId,
      isSuperAdmin: true,
    });
    return;
  }

  let changed = false;

  if (cfg.passwordHash) {
    if (existing.passwordHash !== cfg.passwordHash) {
      existing.passwordHash = cfg.passwordHash;
      changed = true;
    }
  } else if (cfg.password) {
    if (!(await bcrypt.compare(cfg.password, existing.passwordHash))) {
      existing.passwordHash = desiredHash;
      changed = true;
    }
  }

  if (!existing.schoolId || String(existing.schoolId) !== String(args.schoolId)) {
    existing.schoolId = args.schoolId;
    changed = true;
  }

  if (!existing.isSuperAdmin) {
    existing.isSuperAdmin = true;
    changed = true;
  }

  if (changed) {
    await existing.save();
  }
}
