import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const SUPABASE_URL = 'https://zjeaekdydytcabvzhwdz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpqZWFla2R5ZHl0Y2Fidnpod2R6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0MTA1NzEsImV4cCI6MjA4OTk4NjU3MX0.Mc-lFxm8yS8BNiekN7ADnjtnN4iurjs51GSJGCufdiE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
