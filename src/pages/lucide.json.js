import { lucide } from '../lib/lucide.js';
export const GET = () => new Response(JSON.stringify(lucide()), { headers: { 'Content-Type': 'application/json' } });
