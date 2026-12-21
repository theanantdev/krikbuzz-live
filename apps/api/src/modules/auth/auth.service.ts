import argon2, { type HashOptions } from "argon2";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";

import { publicUserSchema, type SignupInput, type LoginInput } from "@krikbuzz/shared";
import { users } from "./user.schema";
import { db } from "../../config/postgresdb.config";

const hashOptions: HashOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

const dummyHash = await argon2.hash(randomBytes(32), hashOptions);

const publicColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
};
export async function hashPassword(password: string) {
  return argon2.hash(password, hashOptions);
}
export async function registerUser(input: SignupInput) {
  const passwordHash = await argon2.hash(input.password, hashOptions);
  const [user] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "fan",
    })
    .onConflictDoNothing({ target: users.email })
    .returning(publicColumns);
  return user ? publicUserSchema.parse(user) : null;
}

export async function loginUser(input: LoginInput) {
  const [user] = await db
    .select({
      ...publicColumns,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  const validPassword = await argon2.verify(user?.passwordHash ?? dummyHash, input.password);

  if (!user || !validPassword) {
    return null;
  }

  return publicUserSchema.parse({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
}

export async function findPublicUser(userId: string) {
  const [user] = await db.select(publicColumns).from(users).where(eq(users.id, userId)).limit(1);

  return user ? publicUserSchema.parse(user) : null;
}
