'use server';

import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { currentUser, getAuth } from '@/lib/auth';
import { db } from '@/lib/db';
import { initialize } from '@/lib/schema';
import { EstateError, gate, issue, revoke, type GatePass } from '@/lib/data';
import { roles, validHours, visitPurposes, type Role } from '@/lib/roles';

export type Result = {ok?:boolean;message?:string;pass?:GatePass;admissionId?:string;code?:string;temporaryPassword?:string;nextId?:string};

const identity=z.object({name:z.string().trim().min(2).max(80),email:z.email().trim().toLowerCase()});
const password=z.string().min(12).max(128);
const uuid=z.uuid();
const entryCode=z.string().trim().regex(/^\d{3}\s?\d{3}$/).transform(value=>value.replace(/\s/g,''));

function fail(error: unknown, message: string): Result {
  if (error instanceof EstateError) return {message:error.message};
  if (error instanceof z.ZodError) return {message:'Check the fields and try again.'};
  const known = error as {body?:{code?:string}};
  if (known?.body?.code==='USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') return {message:'An account already uses this email address.'};
  console.error('Estate action failed', error instanceof Error ? error.name : 'UnknownError', known?.body?.code ?? '');
  return {message};
}

async function permitted(choices: Role[]) {
  const user=await currentUser();
  if (!user || user.passwordPending || !choices.includes(user.role)) throw new EstateError('Your account cannot perform this action.');
  return user;
}

export async function setup(_state: Result, form: FormData): Promise<Result> {
  const secret=process.env.ESTATE_SETUP_KEY;
  const key=form.get('key');
  if (!secret || secret.length<24 || typeof key!=='string' ||
      Buffer.byteLength(key)!==Buffer.byteLength(secret) || !timingSafeEqual(Buffer.from(key),Buffer.from(secret))) {
    return {message:'The setup key is incorrect or missing.'};
  }
  try {
    const person=identity.parse(Object.fromEntries(form));
    const firstPassword=password.parse(form.get('password'));
    const done=await initialize(async ()=>{
      const existing=await db().query('SELECT email FROM "user" WHERE role=\'admin\' LIMIT 1');
      if (existing.rows[0]?.email===person.email) return;
      if (existing.rowCount) throw new EstateError('Use the original admin email to complete setup.');
      return getAuth().api.createUser({body:{...person,password:firstPassword,role:'admin',data:{location:'Estate office'}}});
    });
    if (!done) return {message:'Estate setup is already complete.'};
    revalidatePath('/sign-in');
    return {ok:true,message:'Estate setup complete. Sign in with the admin account.'};
  } catch (error) {
    return fail(error,'Setup could not be completed. Check your database configuration.');
  }
}

export async function createPass(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await permitted(['resident','hotel']);
    const input=z.object({
      id:uuid,visitor:z.string().trim().min(2).max(80),purpose:z.enum(visitPurposes),
      hours:z.coerce.number().refine(number=>validHours.some(hour=>hour===number))
    }).parse(Object.fromEntries(form));
    await issue(user,input);
    revalidatePath('/dashboard');
    return {ok:true,message:'Pass generated.',nextId:randomUUID()};
  } catch(error) { return fail(error,'Could not generate a pass.'); }
}

export async function revokePass(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await permitted(['resident','hotel','admin']);
    await revoke(user,uuid.parse(form.get('id')));
    revalidatePath('/dashboard');
    return {ok:true,message:'Pass revoked.'};
  } catch(error) { return fail(error,'Could not revoke the pass.'); }
}

export async function checkCode(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await permitted(['gate']);
    const code=entryCode.parse(form.get('code'));
    const result=await gate(user,code);
    revalidatePath('/dashboard');
    if (result.pass) return {ok:true,pass:result.pass,code,admissionId:randomUUID()};
    return {message:'Entry denied. Ask the visitor to get a valid code from their host.'};
  } catch(error) { return fail(error,'Could not check the code.'); }
}

export async function recordEntry(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await permitted(['gate']);
    const result=await gate(user,entryCode.parse(form.get('code')),uuid.parse(form.get('id')));
    revalidatePath('/dashboard');
    if (result.admitted) return {ok:true,message:'Admission recorded.'};
    return {message:'Entry denied. This pass is no longer valid.'};
  } catch(error) { return fail(error,'Could not record admission.'); }
}

export async function createAccount(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await permitted(['admin']);
    const person=identity.extend({location:z.string().trim().min(2).max(80),role:z.enum(roles)}).parse(Object.fromEntries(form));
    const temporaryPassword=randomBytes(18).toString('base64url');
    const {user:created}=await getAuth().api.createUser({headers:await headers(),body:{
      name:person.name,email:person.email,role:person.role,password:temporaryPassword,
      data:{location:person.location,passwordPending:true}
    }});
    await logAccount(user.id,created.id,'Created');
    revalidatePath('/dashboard');
    return {ok:true,message:'Account created. Share the temporary password with this user.',temporaryPassword};
  } catch(error) { return fail(error,'Could not create the account.'); }
}

export async function manageAccount(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await permitted(['admin']);
    const id=z.string().min(1).max(128).parse(form.get('id'));
    const operation=z.enum(['pause','restore','reset']).parse(form.get('operation'));
    if (id===user.id) throw new EstateError('Use another admin account to manage this account.');
    const auth=getAuth();
    const requestHeaders=await headers();
    if(operation==='reset'){
      const temporaryPassword=randomBytes(18).toString('base64url');
      await db().query('UPDATE "user" SET "passwordPending"=true WHERE id=$1',[id]);
      await auth.api.setUserPassword({headers:requestHeaders,body:{userId:id,newPassword:temporaryPassword}});
      await auth.api.revokeUserSessions({headers:requestHeaders,body:{userId:id}});
      await logAccount(user.id,id,'Password reset');
      return {ok:true,message:'Temporary password created.',temporaryPassword};
    }
    if(operation==='pause') await auth.api.banUser({headers:requestHeaders,body:{userId:id}});
    else await auth.api.unbanUser({headers:requestHeaders,body:{userId:id}});
    await logAccount(user.id,id,operation==='pause'?'Paused':'Restored');
    revalidatePath('/dashboard');
    return {ok:true,message:operation==='pause'?'Account paused.':'Account restored.'};
  } catch(error) { return fail(error,'Could not update the account.'); }
}

async function logAccount(admin: string, target: string, action: string) {
  await db().query('INSERT INTO estate_account_events(admin_id,target_id,action) VALUES ($1,$2,$3)',[admin,target,action]);
}

export async function changePassword(_state: Result, form: FormData): Promise<Result> {
  try {
    const user=await currentUser();
    if(!user) throw new EstateError('Sign in to change your password.');
    const values=z.object({currentPassword:password,newPassword:password}).parse(Object.fromEntries(form));
    if(values.currentPassword===values.newPassword) throw new EstateError('Choose a different password.');
    await getAuth().api.changePassword({headers:await headers(),body:{...values,revokeOtherSessions:true}});
    await db().query('UPDATE "user" SET "passwordPending"=false WHERE id=$1',[user.id]);
    revalidatePath('/dashboard');
    return {ok:true,message:'Password updated.'};
  } catch(error) { return fail(error,'Could not change the password. Check your current password.'); }
}
