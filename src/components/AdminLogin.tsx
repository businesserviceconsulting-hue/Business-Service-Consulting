import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Lock, Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { signIn, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from =
    (location.state as { from?: { pathname: string } } | null)?.from
      ?.pathname || "/admin";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Preencha o email e a palavra-passe.");
      return;
    }

    setLoading(true);

    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Credenciais inválidas. Tente novamente.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    setError("");

    if (!email.trim()) {
      setError("Introduza o email para recuperar a palavra-passe.");
      return;
    }

    try {
      await resetPassword(email.trim());
      setError(""); // limpa
      alert("Email de recuperação enviado. Verifique a sua caixa de entrada.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Não foi possível enviar o email.";
      setError(message);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b12] text-white flex items-center justify-center px-4 relative overflow-hidden">

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-orange-500/10 blur-[140px]" />
        <div className="absolute bottom-0 -left-40 w-[450px] h-[450px] rounded-full bg-purple-500/5 blur-[140px]" />
      </div>

      <div className="relative w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-white/35 hover:text-white/70 transition mb-6"
        >
          <ArrowLeft size={14} />
          Voltar ao site
        </Link>

        <div className="rounded-3xl border border-white/[0.08] bg-[#0d141f]/90 backdrop-blur-2xl p-8 shadow-2xl shadow-black/60">

          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-950/40">
              <Lock className="w-7 h-7 text-white" />
            </div>
          </div>

          <div className="text-center mb-8 space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Portal Executivo
            </h1>
            <p className="text-xs text-white/35">
              BSC — Business Services & Consulting
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div className="space-y-2">
              <label
                htmlFor="admin-email"
                className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bsc.example"
                autoComplete="username"
                autoFocus
                required
                className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.07] text-sm text-white placeholder:text-white/20 outline-none focus:border-orange-500/40 focus:ring-2 focus:ring-orange-500/5 transition"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40"
                >
                  Palavra-passe
                </label>
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-[10px] text-white/30 hover:text-orange-400 transition"
                >
                  Esqueci-me
                </button>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full px-4 py-3 pr-11 rounded-xl bg-white/[0.03] border border-white/[0.07] text-sm text-white placeholder:text-white/20 outline-none focus:border-orange-500/40 focus:ring-2 focus:ring-orange-500/5 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? "Ocultar palavra-passe"
                      : "Mostrar palavra-passe"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-white/30 hover:text-white/60 transition"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs leading-relaxed"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-950/30 inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  A entrar…
                </>
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          <p className="text-[10px] text-white/20 text-center mt-6 leading-relaxed">
            Acesso restrito. Todas as tentativas são registadas.
          </p>
        </div>
      </div>
    </div>
  );
}