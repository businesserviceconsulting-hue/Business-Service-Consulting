import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import { CASES } from "../pages/landing/data";
import { Empty, PageHead, Toast, fmtDate } from "./shared";

interface CaseRow {
  id: string;
  title: string;
  description: string;
  tag: string | null;
  image_url: string | null;
  published: boolean;
  created_at: string;
}
interface StudyRow {
  id: string;
  title: string;
  excerpt: string | null;
  content: string;
  published: boolean;
  created_at: string;
}

type Tab = "cases" | "studies";

export default function Content() {
  const [tab, setTab] = useState<Tab>("cases");
  const [cases, setCases] = useState<CaseRow[] | null>(null);
  const [studies, setStudies] = useState<StudyRow[] | null>(null);
  const [editCase, setEditCase] = useState<Partial<CaseRow> | null>(null);
  const [editStudy, setEditStudy] = useState<Partial<StudyRow> | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind?: "ok" | "err" } | null>(null);

  const load = useCallback(async () => {
    const [c, s] = await Promise.all([
      supabase.from("cases").select("id, title, description, tag, image_url, published, created_at").order("created_at", { ascending: false }),
      supabase.from("studies").select("id, title, excerpt, content, published, created_at").order("created_at", { ascending: false }),
    ]);
    setCases((c.data as CaseRow[]) ?? []);
    setStudies((s.data as StudyRow[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const togglePub = async (table: "cases" | "studies", id: string, published: boolean) => {
    const { error } = await supabase.from(table).update({ published }).eq("id", id);
    if (error) return setToast({ msg: "Não foi possível alterar.", kind: "err" });
    if (table === "cases") setCases((l) => (l ?? []).map((x) => (x.id === id ? { ...x, published } : x)));
    else setStudies((l) => (l ?? []).map((x) => (x.id === id ? { ...x, published } : x)));
    setToast({ msg: published ? "Publicado no site." : "Escondido do site." });
  };

  const remove = async (table: "cases" | "studies", id: string, title: string) => {
    if (!window.confirm(`Apagar “${title}”?`)) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return setToast({ msg: "Não foi possível apagar.", kind: "err" });
    if (table === "cases") setCases((l) => (l ?? []).filter((x) => x.id !== id));
    else setStudies((l) => (l ?? []).filter((x) => x.id !== id));
    setToast({ msg: "Apagado." });
  };

  // Copia os casos que hoje estão fixos no código para a base de dados, para poderem ser editados
  const importDefaults = async () => {
    const rows = CASES.map((c) => ({
      title: c.title,
      description: c.desc,
      tag: c.tag,
      image_url: typeof c.image === "string" && c.image.startsWith("https://") ? c.image : null,
      published: true,
    }));
    const { error } = await supabase.from("cases").insert(rows);
    if (error) return setToast({ msg: "Não foi possível importar.", kind: "err" });
    setToast({ msg: "Casos actuais importados — já pode editá-los." });
    load();
  };

  const pubCases = (cases ?? []).filter((c) => c.published).length;

  return (
    <div className="adm-enter">
      <PageHead eyebrow="Site" title="Conteúdo">
        {tab === "cases" ? (
          <button className="adm-btn is-primary" onClick={() => setEditCase({ published: true })}>
            <Plus /> Novo caso
          </button>
        ) : (
          <button className="adm-btn is-primary" onClick={() => setEditStudy({ published: true })}>
            <Plus /> Novo artigo
          </button>
        )}
      </PageHead>

      <div className="adm-tabs">
        <button className={tab === "cases" ? "is-active" : ""} onClick={() => setTab("cases")}>
          Casos reais <span style={{ opacity: 0.6, marginLeft: 4 }}>{cases?.length ?? 0}</span>
        </button>
        <button className={tab === "studies" ? "is-active" : ""} onClick={() => setTab("studies")}>
          Artigos e estudos <span style={{ opacity: 0.6, marginLeft: 4 }}>{studies?.length ?? 0}</span>
        </button>
      </div>

      {tab === "cases" && (
        <>
          <p className="adm-note-inline" style={{ marginBottom: 16 }}>
            {pubCases > 0
              ? `O site mostra os ${pubCases} caso(s) publicado(s) aqui, na secção “Casos reais”.`
              : "Sem casos publicados aqui, o site mostra os casos de exemplo que vêm no código."}
          </p>
          {!cases ? (
            <div className="adm-loading">A carregar…</div>
          ) : cases.length === 0 ? (
            <section className="adm-box">
              <Empty title="Ainda não há casos na base de dados">
                <p style={{ margin: "0 0 14px" }}>Pode importar os {CASES.length} casos que o site mostra hoje e editá-los a partir daí.</p>
                <button className="adm-btn" onClick={importDefaults}>Importar casos actuais</button>
              </Empty>
            </section>
          ) : (
            <div className="adm-grid adm-cards">
              {cases.map((c) => (
                <article key={c.id} className="adm-ccard" style={{ opacity: c.published ? 1 : 0.6 }}>
                  <div className="adm-ccard-img" style={c.image_url ? { backgroundImage: `url("${c.image_url.replace(/"/g, "")}")` } : undefined}>
                    {c.tag && <span className="adm-tag no-dot">{c.tag}</span>}
                  </div>
                  <div className="adm-ccard-body">
                    <h3>{c.title}</h3>
                    <p>{c.description}</p>
                  </div>
                  <div className="adm-ccard-foot">
                    <span className={`adm-tag ${c.published ? "is-converted" : "is-closed"}`}>{c.published ? "Publicado" : "Rascunho"}</span>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button className="adm-btn is-ghost is-sm" title={c.published ? "Esconder" : "Publicar"} onClick={() => togglePub("cases", c.id, !c.published)}>
                        {c.published ? <EyeOff /> : <Eye />}
                      </button>
                      <button className="adm-btn is-ghost is-sm" title="Editar" onClick={() => setEditCase(c)}>
                        <Pencil />
                      </button>
                      <button className="adm-btn is-ghost is-sm" title="Apagar" onClick={() => remove("cases", c.id, c.title)}>
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "studies" && (
        <section className="adm-box">
          {!studies ? (
            <div className="adm-loading">A carregar…</div>
          ) : studies.length === 0 ? (
            <Empty title="Ainda não há artigos">Escreva guias e estudos (ex.: “Como funciona a taxa de esforço”). Os publicados aparecem no site.</Empty>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Estado</th>
                    <th className="num adm-hide-sm">Criado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {studies.map((s) => (
                    <tr key={s.id} onClick={() => setEditStudy(s)}>
                      <td>
                        <span className="adm-name">{s.title}</span>
                        <span className="adm-sub">{s.excerpt || s.content.slice(0, 110)}</span>
                      </td>
                      <td>
                        <span className={`adm-tag ${s.published ? "is-converted" : "is-closed"}`}>{s.published ? "Publicado" : "Rascunho"}</span>
                      </td>
                      <td className="num t-small adm-hide-sm">{fmtDate(s.created_at, false)}</td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <button className="adm-btn is-ghost is-sm" title={s.published ? "Esconder" : "Publicar"} onClick={() => togglePub("studies", s.id, !s.published)}>
                          {s.published ? <EyeOff /> : <Eye />}
                        </button>
                        <button className="adm-btn is-ghost is-sm" title="Apagar" onClick={() => remove("studies", s.id, s.title)}>
                          <Trash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {editCase && (
        <CaseForm
          value={editCase}
          onClose={() => setEditCase(null)}
          onSaved={(row, isNew) => {
            setCases((l) => (isNew ? [row, ...(l ?? [])] : (l ?? []).map((x) => (x.id === row.id ? row : x))));
            setEditCase(null);
            setToast({ msg: "Caso guardado." });
          }}
          onError={(msg) => setToast({ msg, kind: "err" })}
        />
      )}
      {editStudy && (
        <StudyForm
          value={editStudy}
          onClose={() => setEditStudy(null)}
          onSaved={(row, isNew) => {
            setStudies((l) => (isNew ? [row, ...(l ?? [])] : (l ?? []).map((x) => (x.id === row.id ? row : x))));
            setEditStudy(null);
            setToast({ msg: "Artigo guardado." });
          }}
          onError={(msg) => setToast({ msg, kind: "err" })}
        />
      )}

      {toast && <Toast msg={toast.msg} kind={toast.kind} onDone={() => setToast(null)} />}
    </div>
  );
}

function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="adm-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="adm-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="adm-modal-head">
          <h2>{title}</h2>
          <button className="adm-btn is-ghost is-sm" onClick={onClose} aria-label="Fechar">
            <X />
          </button>
        </div>
        {children}
        <div className="adm-modal-foot">{footer}</div>
      </div>
    </div>
  );
}

function CaseForm({ value, onClose, onSaved, onError }: { value: Partial<CaseRow>; onClose: () => void; onSaved: (r: CaseRow, isNew: boolean) => void; onError: (m: string) => void }) {
  const [f, setF] = useState({
    title: value.title ?? "",
    description: value.description ?? "",
    tag: value.tag ?? "",
    image_url: value.image_url ?? "",
    published: value.published ?? true,
  });
  const [busy, setBusy] = useState(false);
  const urlOk = !f.image_url || /^https:\/\/\S+$/i.test(f.image_url);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.title.trim().length < 2 || !f.description.trim() || !urlOk) return;
    setBusy(true);
    const payload = { title: f.title.trim(), description: f.description.trim(), tag: f.tag.trim() || null, image_url: f.image_url.trim() || null, published: f.published };
    const q = value.id ? supabase.from("cases").update(payload).eq("id", value.id) : supabase.from("cases").insert(payload);
    const { data, error } = await q.select("id, title, description, tag, image_url, published, created_at").single();
    setBusy(false);
    if (error || !data) return onError("Não foi possível guardar o caso.");
    onSaved(data as CaseRow, !value.id);
  };

  return (
    <Modal
      title={value.id ? "Editar caso" : "Novo caso"}
      onClose={onClose}
      footer={
        <>
          <button className="adm-btn is-ghost" onClick={onClose}>Cancelar</button>
          <button className="adm-btn is-primary" form="case-form" disabled={busy || f.title.trim().length < 2 || !f.description.trim() || !urlOk}>
            {busy ? "A guardar…" : "Guardar"}
          </button>
        </>
      }
    >
      <form id="case-form" className="adm-modal-body adm-form" onSubmit={submit}>
        <div className="adm-form-row">
          <label className="adm-field">
            <span>Área</span>
            <input className="adm-input" value={f.tag} maxLength={60} placeholder="Ex.: Crédito Bancário" onChange={(e) => setF({ ...f, tag: e.target.value })} />
          </label>
          <label className="adm-field" style={{ alignContent: "end" }}>
            <span>Visibilidade</span>
            <span className="adm-check" style={{ height: 40 }}>
              <input type="checkbox" className="adm-switch" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />
              {f.published ? "Publicado no site" : "Rascunho"}
            </span>
          </label>
        </div>
        <label className="adm-field">
          <span>Título</span>
          <input className="adm-input" required value={f.title} maxLength={200} placeholder="Ex.: Professora com crédito aprovado em 10 dias" onChange={(e) => setF({ ...f, title: e.target.value })} />
        </label>
        <label className="adm-field">
          <span>Descrição</span>
          <textarea className="adm-textarea" required rows={5} value={f.description} maxLength={5000} placeholder="Situação do cliente, o que a BSC fez e o resultado. Sem nomes nem dados pessoais." onChange={(e) => setF({ ...f, description: e.target.value })} />
          <small>{f.description.length}/5000 · Não inclua nomes ou dados que identifiquem o cliente.</small>
        </label>
        <label className="adm-field">
          <span>Imagem (link https)</span>
          <input className="adm-input" value={f.image_url} maxLength={600} placeholder="https://…" onChange={(e) => setF({ ...f, image_url: e.target.value })} />
          {!urlOk && <small style={{ color: "#f87171" }}>Use um link que comece por https://</small>}
        </label>
        {f.image_url && urlOk && <div className="adm-ccard-img" style={{ borderRadius: 12, backgroundImage: `url("${f.image_url.replace(/"/g, "")}")` }} />}
      </form>
    </Modal>
  );
}

function StudyForm({ value, onClose, onSaved, onError }: { value: Partial<StudyRow>; onClose: () => void; onSaved: (r: StudyRow, isNew: boolean) => void; onError: (m: string) => void }) {
  const [f, setF] = useState({ title: value.title ?? "", excerpt: value.excerpt ?? "", content: value.content ?? "", published: value.published ?? true });
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.title.trim().length < 2 || !f.content.trim()) return;
    setBusy(true);
    const payload = { title: f.title.trim(), excerpt: f.excerpt.trim() || null, content: f.content.trim(), published: f.published };
    const q = value.id ? supabase.from("studies").update(payload).eq("id", value.id) : supabase.from("studies").insert(payload);
    const { data, error } = await q.select("id, title, excerpt, content, published, created_at").single();
    setBusy(false);
    if (error || !data) return onError("Não foi possível guardar o artigo.");
    onSaved(data as StudyRow, !value.id);
  };

  return (
    <Modal
      title={value.id ? "Editar artigo" : "Novo artigo"}
      onClose={onClose}
      footer={
        <>
          <button className="adm-btn is-ghost" onClick={onClose}>Cancelar</button>
          <button className="adm-btn is-primary" form="study-form" disabled={busy || f.title.trim().length < 2 || !f.content.trim()}>
            {busy ? "A guardar…" : "Guardar"}
          </button>
        </>
      }
    >
      <form id="study-form" className="adm-modal-body adm-form" onSubmit={submit}>
        <label className="adm-field">
          <span>Título</span>
          <input className="adm-input" required value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </label>
        <label className="adm-field">
          <span>Resumo</span>
          <textarea className="adm-textarea" rows={2} style={{ minHeight: 60 }} value={f.excerpt} maxLength={400} placeholder="Uma ou duas frases que aparecem no cartão do site." onChange={(e) => setF({ ...f, excerpt: e.target.value })} />
        </label>
        <label className="adm-field">
          <span>Texto</span>
          <textarea className="adm-textarea" required rows={12} value={f.content} maxLength={50000} placeholder="Separe os parágrafos com uma linha em branco." onChange={(e) => setF({ ...f, content: e.target.value })} />
          <small>{f.content.length.toLocaleString("pt-PT")}/50 000</small>
        </label>
        <span className="adm-check">
          <input type="checkbox" className="adm-switch" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />
          {f.published ? "Publicado no site" : "Rascunho"}
        </span>
      </form>
    </Modal>
  );
}
