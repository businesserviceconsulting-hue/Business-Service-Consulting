import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft, LogOut } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export default function NoAccess() {
  const { user, profile, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-[#070b12] text-white flex items-center justify-center p-6 relative overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-red-500/10 blur-[140px]" />
        <div className="absolute bottom-0 -left-40 w-[450px] h-[450px] rounded-full bg-orange-500/5 blur-[140px]" />
      </div>

      <div className="relative max-w-lg w-full text-center space-y-8">

        <div className="mx-auto w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <ShieldAlert size={36} className="text-red-400" />
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Acesso restrito
          </h1>
          <p className="text-sm text-white/40 leading-relaxed max-w-sm mx-auto">
            {profile
              ? "A sua conta não tem permissão para aceder a esta secção do Portal Executivo."
              : "A sua conta ainda não tem um perfil atribuído. Contacte o administrador do sistema."}
          </p>
        </div>

        {user && (
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-left">
            <p className="text-[10px] uppercase tracking-wider text-white/25 mb-2">
              Sessão actual
            </p>
            <p className="text-sm text-white/70 truncate">{user.email}</p>
            {profile && (
              <p className="text-[11px] text-white/35 mt-1">
                Perfil: <span className="uppercase">{profile.role}</span>
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-white/70 text-sm font-medium transition"
          >
            <ArrowLeft size={15} />
            Voltar ao painel
          </Link>

          <button
            onClick={signOut}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-300 text-sm font-medium transition"
          >
            <LogOut size={15} />
            Terminar sessão
          </button>
        </div>

        <p className="text-[10px] text-white/20">
          Se acredita que isto é um erro, contacte{" "}
          <span className="text-white/40">
            businesserviceconsulting@gmail.com
          </span>
        </p>
      </div>
    </div>
  );
}