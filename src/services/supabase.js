import { createBurmeseStudy } from './technical-study.mjs';
let instance;
export function study() {
  if (!instance) instance=createBurmeseStudy({
    createClient: (...args)=>window.supabase.createClient(...args),
    storage: window.localStorage
  });
  return instance;
}
