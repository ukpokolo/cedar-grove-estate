import { betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins/admin';
import { adminAc, userAc } from 'better-auth/plugins/admin/access';
import { nextCookies } from 'better-auth/next-js';
import { headers } from 'next/headers';
import { db } from './db';
import { roles, type Role } from './roles';

function createAuth() {
  const publicHost = process.env.ESTATE_HOST || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return betterAuth({
    database: db(),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: {
      allowedHosts: [...new Set([
        'localhost:*', '127.0.0.1:*',
        process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL,
        process.env.ESTATE_HOST
      ].filter((host): host is string => Boolean(host)))],
      fallback: publicHost ? 'https://' + publicHost : 'http://localhost:3000',
      protocol: 'auto'
    },
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
    user: {
      additionalFields: {
        location: {type: 'string', required: false, input: false},
        passwordPending: {type: 'boolean', required: false, defaultValue: false, input: false}
      }
    },
    session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60 },
    rateLimit: { enabled: true, storage: 'database' },
    plugins: [admin({ defaultRole: 'resident', roles: {admin:adminAc,resident:userAc,hotel:userAc,gate:userAc} }), nextCookies()]
  });
}

let auth: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  auth ??= createAuth();
  return auth;
}

export async function currentUser() {
  const session = await getAuth().api.getSession({headers: await headers()});
  const user = session?.user;
  const role = user?.role as Role | undefined;
  if (!user || user.banned || !role || !roles.includes(role)) return null;
  return {id: user.id, name: user.name, email: user.email, role, location: user.location || '', passwordPending: Boolean(user.passwordPending)};
}

export type EstateUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
