import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY não configuradas."
  );
}

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);

export type LeadStatus =
  | "new"
  | "contacted"
  | "converted"
  | "closed";

export type LeadPriority =
  | "low"
  | "medium"
  | "high"
  | "urgent";

export interface Lead {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  source: string | null;
  need: string | null;
  net_salary: number | null;
  profession: string | null;
  employer: string | null;
  profile_tag: string | null;
  priority: LeadPriority | string;
  status: LeadStatus | string;
  notes: string | null;
  promoter_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminNote {
  id: string;
  lead_id: string;
  user_id: string;
  note: string;
  created_at: string;
}

export interface CaseStudy {
  id: string;
  title: string;
  description: string;
  published?: boolean;
  created_at?: string;
}

export interface Study {
  id: string;
  title: string;
  content: string;
  published?: boolean;
  created_at?: string;
}