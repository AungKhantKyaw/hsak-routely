"use client";

import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();
export const { signIn, signUp, signOut, useSession } = authClient;
