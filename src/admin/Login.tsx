import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import { BSCLogoMark } from "../components/BSCLogo";
import { useTheme } from "../pages/landing/hooks";
import "../pages/landing/landing.css";
import "./admin.css";

const MSG: Record<string, string> = {
  "Invalid login credentials": "Email ou palavra-passe incorrectos.",
  "Email not confirmed": "Este email ainda não foi confirmado.",
};

export default function AdminLogin() {
  useTheme();
  const { user, profile, loading, signIn, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Link "esqueci-me da palavra-passe": o Supabase devolve o utilizador aqui com uma sessão de recuperação
  // Também serve para o convite (Supabase → "Invite user"): a pessoa define aqui a primeira palavra-passe
  const [recovery, setRecovery] = useState(() => /type=(recovery|invite)/.test(window.location.hash));
  const [newPass, setNewPass] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    document.title = "Entrar · Painel BSC";
  }, []);

  useEffect(() => {
    if (!recovery && !loading && user && profile) navigate(from.startsWith("/admin") ? from : "/admin", { replace: true });
  }, [recovery, loading, user, profile, from, navigate]);

  const saveNewPass = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (newPass.length < 10) {
      setErr("Use pelo menos 10 caracteres.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPass });
    setBusy(false);
    if (error) {
      setErr("Não foi possível guardar. Peça um novo link.");
      return;
    }
    setRecovery(false);
    navigate("/admin", { replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      const m = e instanceof Error ? e.message : "Não foi possível entrar.";
      setErr(MSG[m] ?? m);
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    setErr(null);
    if (!email.trim()) {
      setErr("Escreva o seu email primeiro.");
      return;
    }
    try {
      await resetPassword(email.trim());
      setInfo("Se o email existir, recebe um link para definir nova palavra-passe.");
    } catch {
      setErr("Não foi possível enviar o email agora.");
    }
  };

  return (
    <div className="bsc adm">
      <div className="adm-login">
        <aside className="adm-login-art">
          <span className="adm-login-ring" aria-hidden />
          <BSCLogoMark className="mark" title="BSC" />
          <div>
            <p className="t-eyebrow" style={{ color: "#ffb59e", margin: 0 }}>Business Services &amp; Consulting</p>
            <h1 style={{ marginTop: 16 }}>
              Painel
              <br />
              <em>administrativo</em>
            </h1>
            <p>Pedidos dos clientes, simulações, taxas dos bancos, conteúdo do site e equipa — num só lugar.</p>
          </div>
          <p className="t-small" style={{ color: "rgba(255,255,255,0.45)", margin: 0 }}>Acesso reservado à equipa BSC.</p>
        </aside>

        <main className="adm-login-form">
          {recovery ? (
            <form className="adm-login-card adm-enter" onSubmit={saveNewPass} noValidate>
              <div>
                <p className="t-eyebrow is-accent" style={{ margin: 0 }}>Acesso</p>
                <h2>Definir palavra-passe</h2>
                <p className="t-small" style={{ margin: 0 }}>Escolha uma palavra-passe com pelo menos 10 caracteres.</p>
              </div>
              <label className="adm-field">
                <span>Nova palavra-passe</span>
                <input className="adm-input" type="password" autoComplete="new-password" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
              </label>
              {err && <p className="adm-err">{err}</p>}
              <button className="bsc-btn bsc-btn--solid" disabled={busy}>
                {busy ? "A guardar…" : "Guardar e entrar"} <ArrowRight size={16} />
              </button>
            </form>
          ) : (
          <form className="adm-login-card adm-enter" onSubmit={submit} noValidate>
            <Link to="/" className="adm-back">
              <ArrowLeft size={14} /> Voltar ao site
            </Link>
            <div>
              <p className="t-eyebrow is-accent" style={{ margin: 0 }}>Entrar</p>
              <h2>Bem-vindo de volta</h2>
              <p className="t-small" style={{ margin: 0 }}>Use o email e a palavra-passe da sua conta.</p>
            </div>

            <label className="adm-field">
              <span>Email</span>
              <input className="adm-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@bsc.co.mz" />
            </label>

            <label className="adm-field">
              <span>Palavra-passe</span>
              <div className="adm-pass">
                <input className="adm-input" style={{ width: "100%", paddingRight: 46 }} type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Esconder palavra-passe" : "Mostrar palavra-passe"}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {err && <p className="adm-err">{err}</p>}
            {info && <p className="adm-note-inline">{info}</p>}

            <button className="bsc-btn bsc-btn--solid" disabled={busy || !email || !password}>
              {busy ? "A entrar…" : "Entrar"} <ArrowRight size={16} />
            </button>
            <button type="button" className="adm-btn is-ghost" onClick={forgot} style={{ justifySelf: "center" }}>
              Esqueci-me da palavra-passe
            </button>
          </form>
          )}
        </main>
      </div>
    </div>
  );
}
