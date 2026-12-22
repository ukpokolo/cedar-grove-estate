import { getAuth } from '@/lib/auth';
import { configured } from '@/lib/db';
import { setupStatus } from '@/lib/schema';

export async function GET(request: Request) {
  const route = new URL(request.url).pathname;
  if (route !== '/api/auth/ok') return new Response(null, {status: 404});
  return (await ready()) ? getAuth().handler(request) : unavailable();
}

export async function POST(request: Request) {
  const route = new URL(request.url).pathname;
  if (!['/api/auth/sign-in/email','/api/auth/sign-out'].includes(route)) {
    return new Response(null, {status: 404});
  }
  return (await ready()) ? getAuth().handler(request) : unavailable();
}

async function ready() {
  return configured() && await setupStatus();
}

function unavailable() {
  return Response.json({message: 'Estate setup is required.'}, {status: 503});
}
