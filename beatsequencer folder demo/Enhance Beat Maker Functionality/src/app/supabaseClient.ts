import { createClient } from '@supabase/supabase-js';

// TEMP: hard-code to get things working.
// Later we can switch back to import.meta.env once everything is stable.
const supabaseUrl = 'https://gbcferyofnggysavcsff.supabase.co';
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiY2ZlcnlvZm5nZ3lzYXZjc2ZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3ODQwMzgsImV4cCI6MjA4OTM2MDAzOH0.WbI2QgG67d1BE3NnfmDfiSF0L3k2JOpVhaLEnBVd_rk';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);


