import { createClient } from '@supabase/supabase-js';

// 给它加一个后备方案 (|| 'https://placeholder.supabase.co')
// 这样在 Vercel 打包的瞬间，即使还没读到环境变量，也不会报错崩溃
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';

export const supabase = createClient(supabaseUrl, supabaseKey);