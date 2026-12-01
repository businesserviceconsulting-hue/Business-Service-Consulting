import { useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { Empty, PageHead, ROLE_LABEL, Toast, fmtDate, useTeam, type TeamMember } from "./shared";

const ROLE_HELP: Record<TeamMember["role"], string> = {
  admin: "Tudo: pedidos, taxas, conteúdo e equipa.",
  editor: "Gere o conteúdo do site e consulta os pedidos.",
  promoter: "Vê e trata só os pedidos atribuídos a si.",
};

const projectRef = (() => {
  try {
    return new URL(import.meta.env.VITE_SUPABASE_URL).hostname.split(".")[0];
  } catch {
    return "";
  }
})();

export default function Team() {
  const { profile } = useAuth();
  const { team, loading, reload } = useTeam();
  const [toast, setToast] = useState<{ msg: string; kind?: "ok" | "err" } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const update = async (m: TeamMember, values: Partial<TeamMember>, ok: string) => {
    setBusyId(m.id);
    const { error } = await supabase.from("profiles").update(values).eq("id", m.id);
    setBusyId(null);
    if (error) return setToast({ msg: "Não foi possível guardar.", kind: "err" });
    setToast({ msg: ok });
    reload();
  };

  const pending = team.filter((t) => !t.active);
  const activeAdmins = team.filter((t) => t.active && t.role === "admin").length;

  return (
    <div className="adm-enter">
      <PageHead eyebrow="Administração" title="Equipa e acessos">
        <button className="adm-btn" onClick={reload}>
          <RefreshCw /> Actualizar
        </button>
        {projectRef && (
          <a className="adm-btn is-primary" href={`https://supabase.com/dashboard/project/${projectRef}/auth/users`} target="_blank" rel="noreferrer">
            <ExternalLink /> Adicionar pessoa
          </a>
        )}
      </PageHead>

      <p className="adm-note-inline" style={{ marginBottom: 16 }}>
        Para dar acesso a alguém: em <b>Adicionar pessoa</b> crie o utilizador com o email dele (Authentication → Add user). A conta aparece aqui como <b>inactiva</b> — escolha o perfil e active-a. Ninguém entra no painel sem ser activado por um administrador.
      </p>

      {pending.length > 0 && (
        <p className="adm-err" style={{ marginBottom: 16, color: "var(--text)", background: "color-mix(in srgb, var(--red) 12%, transparent)" }}>
          {pending.length} conta(s) à espera de activação.
        </p>
      )}

      <section className="adm-box">
        {loading ? (
          <div className="adm-loading">A carregar…</div>
        ) : team.length === 0 ? (
          <Empty title="Sem contas">Crie a primeira no Supabase.</Empty>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Pessoa</th>
                  <th>Perfil</th>
                  <th>Acesso</th>
                  <th className="num adm-hide-sm">Desde</th>
                </tr>
              </thead>
              <tbody>
                {team.map((m) => {
                  const me = m.id === profile?.id;
                  const lastAdmin = m.role === "admin" && m.active && activeAdmins <= 1;
                  return (
                    <tr key={m.id} style={{ cursor: "default", opacity: busyId === m.id ? 0.5 : 1 }}>
                      <td>
                        <NameCell m={m} me={me} onSave={(full_name) => update(m, { full_name }, "Nome actualizado.")} />
                        <span className="adm-sub">{m.email}</span>
                      </td>
                      <td>
                        <select
                          className="adm-select"
                          value={m.role}
                          disabled={me || busyId === m.id}
                          title={me ? "Não pode alterar o seu próprio perfil" : ROLE_HELP[m.role]}
                          onChange={(e) => update(m, { role: e.target.value as TeamMember["role"] }, "Perfil actualizado.")}
                        >
                          {(Object.keys(ROLE_LABEL) as TeamMember["role"][]).map((r) => (
                            <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                          ))}
                        </select>
                        <span className="adm-sub adm-hide-sm">{ROLE_HELP[m.role]}</span>
                      </td>
                      <td>
                        <label className="adm-check" title={me ? "Não pode desactivar a sua própria conta" : lastAdmin ? "Tem de haver pelo menos um administrador activo" : undefined}>
                          <input
                            type="checkbox"
                            className="adm-switch"
                            checked={m.active}
                            disabled={me || lastAdmin || busyId === m.id}
                            onChange={(e) => update(m, { active: e.target.checked }, e.target.checked ? "Conta activada." : "Acesso retirado.")}
                          />
                          {m.active ? "Activo" : <b style={{ color: "var(--orange)" }}>Inactivo</b>}
                        </label>
                      </td>
                      <td className="num t-small adm-hide-sm">{fmtDate(m.created_at, false)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toast && <Toast msg={toast.msg} kind={toast.kind} onDone={() => setToast(null)} />}
    </div>
  );
}

function NameCell({ m, me, onSave }: { m: TeamMember; me: boolean; onSave: (v: string) => void }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(m.full_name ?? "");
  if (!edit)
    return (
      <button className="adm-name" style={{ textAlign: "left" }} onClick={() => setEdit(true)} title="Editar nome">
        {m.full_name || <span className="t-subtle">Sem nome</span>}
        {me && <span className="adm-tag no-dot" style={{ marginLeft: 8, height: 20 }}>Você</span>}
      </button>
    );
  return (
    <form
      style={{ display: "flex", gap: 6 }}
      onSubmit={(e) => {
        e.preventDefault();
        setEdit(false);
        if (v.trim() !== (m.full_name ?? "")) onSave(v.trim());
      }}
    >
      <input className="adm-input" autoFocus value={v} maxLength={120} onChange={(e) => setV(e.target.value)} onBlur={(e) => e.currentTarget.form?.requestSubmit()} style={{ height: 32 }} />
    </form>
  );
}
