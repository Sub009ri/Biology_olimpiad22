import { BUILD_ID } from '../lib/build';

export function GET() {
  return new Response(JSON.stringify({ build: BUILD_ID }), {
    headers: { 'Content-Type': 'application/json' },
  });
}
