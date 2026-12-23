import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  Trash2,
  Users,
  X,
  XCircle,
  CalendarClock,
  Mail,
  Phone,
  BadgeCheck,
  ClipboardList,
  LogOut,
  Lock,
} from "lucide-react";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const TOKEN_STORAGE_KEY = "odontoagenda_jwt_token";
const PERFIL_STORAGE_KEY = "odontoagenda_perfil";

// Tipos compatíveis com seus DTOs Java
interface Dentista {
  id: number;
  nome: string;
  email: string;
  cro: string;
  telefone: string;
  ativo: boolean;
}

interface Paciente {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  telefone: string;
  dataNascimento: string;
}

interface Procedimento {
  id: number;
  nome: string;
  descricao: string;
  duracaoMinutos: number;
  preco: number;
}

interface HorarioDisponivel {
  inicio: string;
  fim: string;
}

interface Agendamento {
  id: number;
  dentistaId?: number;
  nomeDentista?: string;
  dentistaNome?: string;
  dentista?: { id: number; nome: string };
  pacienteId?: number;
  nomePaciente?: string;
  pacienteNome?: string;
  paciente?: { id: number; nome: string };
  dataHoraInicio: string;
  dataHoraFim?: string;
  status: string;
  valorTotal?: number;
  observacoes?: string;
  procedimentos?: Array<string | { id?: number; nome: string; preco?: number }>;
}

type Aba = "agenda" | "pacientes" | "procedimentos" | "dentistas" | "colaboradores" | "faturamento";

// Máscaras e limites de entrada
function mascaraCPF(valor: string) {
  const numeros = valor.replace(/\D/g, "").slice(0, 11);
  return numeros
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function mascaraTelefone(valor: string) {
  const numeros = valor.replace(/\D/g, "").slice(0, 11);
  if (numeros.length <= 10) {
    return numeros
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d{1,4})$/, "$1-$2");
  }
  return numeros
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
}

function mascaraCRO(valor: string) {
  return valor
    .toUpperCase()
    .replace(/[^A-Z0-9-\s]/g, "")
    .slice(0, 15);
}

// Helpers de formatação
function formatarMoeda(valor?: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor || 0);
}

function formatarDataHora(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatarDataBR(isoDate?: string) {
  if (!isoDate) return "-";
  const [ano, mes, dia] = isoDate.split("-");
  if (!ano || !mes || !dia) return isoDate;
  return `${dia}/${mes}/${ano}`;
}

function extrairMensagemErro(texto: string, status: number) {
  try {
    const json = JSON.parse(texto);
    if (json.message) return json.message;
    if (json.erro) return json.erro;
    if (json.error) return json.error;
    if (json.errors && Array.isArray(json.errors)) {
      return json.errors.map((e: any) => e.defaultMessage || e.message || e).join(" | ");
    }
    if (typeof json === "object") {
      const vals = Object.values(json).filter((v) => typeof v === "string");
      if (vals.length) return vals.join(" | ");
    }
  } catch {
    // texto simples
  }
  if (status === 401 || status === 403) {
    return "Sessão expirada ou sem permissão. Faça login novamente.";
  }
  return texto || `Erro HTTP ${status}`;
}

function extrairTokenDaResposta(texto: string): string | null {
  if (!texto) return null;
  try {
    const json = JSON.parse(texto);
    if (typeof json === "string") return json;
    return (
      json.token ||
      json.accessToken ||
      json.jwt ||
      json.data?.token ||
      json.data?.accessToken ||
      null
    );
  } catch {
    const limpo = texto.replace(/^"|"$/g, "").trim();
    return limpo || null;
  }
}

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [perfil, setPerfil] = useState<string | null>(() =>
    localStorage.getItem(PERFIL_STORAGE_KEY)
  );
  const podeEditar = perfil === "ADMIN";
  const podeConcluir = perfil === "ADMIN" || perfil === "DENTISTA";
  const podeAgendar = perfil === "ADMIN" || perfil === "RECEPCIONISTA";
  const [modoAuth, setModoAuth] = useState<"login" | "registrar">("login");
  const [authForm, setAuthForm] = useState({
    nome: "",
    email: "",
    senha: "",
  });
  const [enviandoAuth, setEnviandoAuth] = useState(false);

  const [aba, setAba] = useState<Aba>("agenda");
  const [apiOnline, setApiOnline] = useState(true);
  const [carregando, setCarregando] = useState(false);

  // Dados do backend
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [dentistas, setDentistas] = useState<Dentista[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [colaboradores, setColaboradores] = useState<any[]>([]);
  const [colabForm, setColabForm] = useState({ nome: "", email: "", senha: "", perfil: "RECEPCIONISTA" });

  // Filtros Agenda
  const [buscaAgenda, setBuscaAgenda] = useState("");
  const [filtroDentista, setFiltroDentista] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("");
  const [buscaPaciente, setBuscaPaciente] = useState("");

  // Toast
  const [toast, setToast] = useState<{ tipo: "success" | "error"; msg: string } | null>(null);

  // Modal Novo Agendamento
  const [modalAgendamento, setModalAgendamento] = useState(false);
  const [novoAgDentistaId, setNovoAgDentistaId] = useState("");
  const [novoAgPacienteId, setNovoAgPacienteId] = useState("");
  const [novoAgData, setNovoAgData] = useState(() => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    return amanha.toISOString().split("T")[0];
  });
  const [novoAgProcs, setNovoAgProcs] = useState<number[]>([]);
  const [horariosLivres, setHorariosLivres] = useState<HorarioDisponivel[]>([]);
  const [buscandoHorarios, setBuscandoHorarios] = useState(false);
  const [horarioSelecionado, setHorarioSelecionado] = useState("");
  const [novoAgObs, setNovoAgObs] = useState("");

  // Modal Remarcar
  const [agendamentoRemarcar, setAgendamentoRemarcar] = useState<Agendamento | null>(null);
  const [novaDataHoraRemarcar, setNovaDataHoraRemarcar] = useState("");
  const [obsRemarcar, setObsRemarcar] = useState("");

  // Modal Paciente (Criar / Editar)
  const [modalPaciente, setModalPaciente] = useState(false);
  const [pacienteEditandoId, setPacienteEditandoId] = useState<number | null>(null);
  const [pacForm, setPacForm] = useState({
    nome: "",
    email: "",
    cpf: "",
    telefone: "",
    dataNascimento: "",
  });

  // Modal Procedimento
  const [modalProcedimento, setModalProcedimento] = useState(false);
  const [procForm, setProcForm] = useState({
    nome: "",
    descricao: "",
    duracaoMinutos: "30",
    preco: "",
  });

  // Modal Dentista
  const [modalDentista, setModalDentista] = useState(false);
  const [dentForm, setDentForm] = useState({
    nome: "",
    email: "",
    cro: "",
    telefone: "",
  });

  function mostrarToast(tipo: "success" | "error", msg: string) {
    setToast({ tipo, msg });
    setTimeout(() => setToast(null), 4500);
  }

  function fazerLogout(mensagem?: string) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(PERFIL_STORAGE_KEY);
    setPerfil(null);
    setToken(null);
    setAgendamentos([]);
    setPacientes([]);
    setDentistas([]);
    setProcedimentos([]);
    if (mensagem) {
      mostrarToast("error", mensagem);
    }
  }

  async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options?.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
    const text = await res.text();

    if (res.status === 401 || res.status === 403) {
      fazerLogout("Sessão inválida ou expirada. Faça login novamente.");
      throw new Error(extrairMensagemErro(text, res.status));
    }

    if (!res.ok) {
      throw new Error(extrairMensagemErro(text, res.status));
    }
    return text ? (JSON.parse(text) as T) : (undefined as unknown as T);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnviandoAuth(true);
    try {
      if (modoAuth === "registrar") {
        await fetch(`${API_URL}/auth/registrar`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nome: authForm.nome.trim(),
            email: authForm.email.trim(),
            senha: authForm.senha,
          }),
        }).then(async (res) => {
          const txt = await res.text();
          if (!res.ok) throw new Error(extrairMensagemErro(txt, res.status));
        });
        mostrarToast("success", "Conta criada! Agora faça login.");
        setModoAuth("login");
        setAuthForm((prev) => ({ ...prev, senha: "" }));
      } else {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: authForm.email.trim(),
            senha: authForm.senha,
          }),
        });
        const txt = await res.text();
        if (!res.ok) {
          throw new Error(extrairMensagemErro(txt, res.status));
        }
        const jwt = extrairTokenDaResposta(txt);
        if (!jwt) {
          throw new Error("Login realizado, mas nenhum token foi retornado pelo servidor.");
        }
        localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
        setToken(jwt);
        try {
          const dados = JSON.parse(txt);
          const perfilUsuario = dados.usuario?.perfil || null;
          if (perfilUsuario) {
            localStorage.setItem(PERFIL_STORAGE_KEY, perfilUsuario);
            setPerfil(perfilUsuario);
          }
        } catch {}
        setAuthForm((prev) => ({ ...prev, senha: "" }));
        mostrarToast("success", "Autenticado com sucesso!");
      }
    } catch (err: any) {
      mostrarToast("error", err.message || "Falha na autenticação.");
    } finally {
      setEnviandoAuth(false);
    }
  }

  async function carregarTudo() {
    if (!token) return;
    setCarregando(true);
    try {
      const [ags, pacs, dents, procs] = await Promise.all([
        apiFetch<Agendamento[]>("/agendamentos"),
        apiFetch<Paciente[]>("/pacientes"),
        apiFetch<Dentista[]>("/dentistas").catch(() => []),
        apiFetch<Procedimento[]>("/procedimentos").catch(() => []),
      ]);
      setAgendamentos(ags);
      setPacientes(pacs);
      setDentistas(dents);
      setProcedimentos(procs);
      if (perfil === "ADMIN") {
        apiFetch<any[]>("/usuarios").then(setColaboradores).catch(() => {});
      }
      setApiOnline(true);
    } catch (err: any) {
      setApiOnline(false);
      mostrarToast("error", err.message || "Não foi possível conectar ao backend.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (token) {
      carregarTudo();
    }
  }, [token]);

  // Busca automática de horários livres quando dentista, data ou procedimentos mudam
  useEffect(() => {
    if (!token || !modalAgendamento || !novoAgDentistaId || !novoAgData) {
      setHorariosLivres([]);
      return;
    }

    async function carregarHorarios() {
      setBuscandoHorarios(true);
      setHorarioSelecionado("");
      try {
        const params = new URLSearchParams({
          dentistaId: novoAgDentistaId,
          data: novoAgData,
        });
        novoAgProcs.forEach((id) => params.append("procedimentosIds", String(id)));
        const slots = await apiFetch<HorarioDisponivel[]>(
          `/agendamentos/horarios-livres?${params.toString()}`
        );
        setHorariosLivres(slots);
      } catch (err: any) {
        setHorariosLivres([]);
        mostrarToast("error", err.message || "Erro ao buscar horários livres.");
      } finally {
        setBuscandoHorarios(false);
      }
    }

    carregarHorarios();
  }, [token, modalAgendamento, novoAgDentistaId, novoAgData, novoAgProcs]);

  // Helpers para ler nomes independente do formato do AgendamentoResponse
  const getNomePaciente = (ag: Agendamento) =>
    ag.nomePaciente || ag.pacienteNome || ag.paciente?.nome || `Paciente #${ag.pacienteId ?? "?"}`;

  const getNomeDentista = (ag: Agendamento) =>
    ag.nomeDentista || ag.dentistaNome || ag.dentista?.nome || `Dentista #${ag.dentistaId ?? "?"}`;

  const getDentistaId = (ag: Agendamento) => ag.dentistaId ?? ag.dentista?.id;

  // Métricas do Dashboard
  const metricas = useMemo(() => {
    const ativos = agendamentos.filter((a) => a.status !== "CANCELADO");
    const confirmados = agendamentos.filter((a) => a.status === "CONFIRMADO").length;
    const concluidos = agendamentos.filter((a) => a.status === "CONCLUIDO").length;
    const receita = ativos.reduce((acc, a) => acc + (Number(a.valorTotal) || 0), 0);
    return {
      total: agendamentos.length,
      confirmados,
      concluidos,
      receita,
    };
  }, [agendamentos]);

  // Lista filtrada de agendamentos
  const agendamentosFiltrados = useMemo(() => {
    return agendamentos
      .filter((ag) => {
        if (filtroDentista && String(getDentistaId(ag)) !== filtroDentista) return false;
        if (filtroStatus && ag.status !== filtroStatus) return false;
        if (buscaAgenda.trim()) {
          const termo = buscaAgenda.toLowerCase();
          const pac = getNomePaciente(ag).toLowerCase();
          const dent = getNomeDentista(ag).toLowerCase();
          const procs = (ag.procedimentos || [])
            .map((p) => (typeof p === "string" ? p : p.nome))
            .join(" ")
            .toLowerCase();
          if (!pac.includes(termo) && !dent.includes(termo) && !procs.includes(termo)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => new Date(a.dataHoraInicio).getTime() - new Date(b.dataHoraInicio).getTime());
  }, [agendamentos, filtroDentista, filtroStatus, buscaAgenda]);

  // Lista filtrada de pacientes
  const pacientesFiltrados = useMemo(() => {
    if (!buscaPaciente.trim()) return pacientes;
    const termo = buscaPaciente.toLowerCase();
    return pacientes.filter(
      (p) =>
        p.nome.toLowerCase().includes(termo) ||
        p.cpf.includes(termo) ||
        p.email.toLowerCase().includes(termo)
    );
  }, [pacientes, buscaPaciente]);

  // Totais do formulário de Novo Agendamento
  const resumoNovoAgendamento = useMemo(() => {
    const selecionados = procedimentos.filter((p) => novoAgProcs.includes(p.id));
    return {
      duracao: selecionados.reduce((acc, p) => acc + p.duracaoMinutos, 0),
      preco: selecionados.reduce((acc, p) => acc + Number(p.preco), 0),
    };
  }, [procedimentos, novoAgProcs]);

  // Ações de Agendamento
  async function alterarStatusAgendamento(id: number, acao: "confirmar" | "concluir" | "cancelar") {
    if (acao === "cancelar" && !window.confirm("Tem certeza que deseja cancelar este atendimento?")) return;
    try {
      await apiFetch(`/agendamentos/${id}/${acao}`, { method: "PATCH" });
      mostrarToast("success", `Agendamento #${id} atualizado com sucesso!`);
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  async function salvarNovoAgendamento(e: React.FormEvent) {
    e.preventDefault();
    if (!novoAgDentistaId || !novoAgPacienteId || !novoAgData || !horarioSelecionado) {
      mostrarToast("error", "Preencha dentista, paciente, data e selecione um horário livre.");
      return;
    }
    if (novoAgProcs.length === 0) {
      mostrarToast("error", "Selecione pelo menos um procedimento.");
      return;
    }

    const horaLimpa = horarioSelecionado.length === 5 ? `${horarioSelecionado}:00` : horarioSelecionado;
    const payload = {
      dentistaId: Number(novoAgDentistaId),
      pacienteId: Number(novoAgPacienteId),
      dataHoraInicio: `${novoAgData}T${horaLimpa}`,
      procedimentosIds: novoAgProcs,
      observacoes: novoAgObs.trim() || null,
    };

    try {
      await apiFetch("/agendamentos", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      mostrarToast("success", "Agendamento criado com sucesso!");
      setModalAgendamento(false);
      setNovoAgProcs([]);
      setHorarioSelecionado("");
      setNovoAgObs("");
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  async function salvarRemarcacao(e: React.FormEvent) {
    e.preventDefault();
    if (!agendamentoRemarcar || !novaDataHoraRemarcar) return;

    const dataFormatada =
      novaDataHoraRemarcar.length === 16 ? `${novaDataHoraRemarcar}:00` : novaDataHoraRemarcar;

    try {
      await apiFetch(`/agendamentos/${agendamentoRemarcar.id}/remarcar`, {
        method: "PATCH",
        body: JSON.stringify({
          novaDataHoraInicio: dataFormatada,
          observacoes: obsRemarcar.trim() || null,
        }),
      });
      mostrarToast("success", "Agendamento remarcado com sucesso!");
      setAgendamentoRemarcar(null);
      setNovaDataHoraRemarcar("");
      setObsRemarcar("");
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  // Ações de Paciente
  function abrirNovoPaciente() {
    setPacienteEditandoId(null);
    setPacForm({ nome: "", email: "", cpf: "", telefone: "", dataNascimento: "" });
    setModalPaciente(true);
  }

  function abrirEditarPaciente(p: Paciente) {
    setPacienteEditandoId(p.id);
    setPacForm({
      nome: p.nome,
      email: p.email,
      cpf: mascaraCPF(p.cpf),
      telefone: mascaraTelefone(p.telefone),
      dataNascimento: p.dataNascimento,
    });
    setModalPaciente(true);
  }

  async function salvarPaciente(e: React.FormEvent) {
    e.preventDefault();

    const cpfDigitos = pacForm.cpf.replace(/\D/g, "");
    const telDigitos = pacForm.telefone.replace(/\D/g, "");

    if (cpfDigitos.length !== 11) {
      mostrarToast("error", "O CPF deve conter exatamente 11 dígitos.");
      return;
    }
    if (telDigitos.length < 10) {
      mostrarToast("error", "Informe um telefone válido com DDD (10 ou 11 dígitos).");
      return;
    }

    try {
      if (pacienteEditandoId) {
        await apiFetch(`/pacientes/${pacienteEditandoId}`, {
          method: "PUT",
          body: JSON.stringify(pacForm),
        });
        mostrarToast("success", "Paciente atualizado com sucesso!");
      } else {
        await apiFetch("/pacientes", {
          method: "POST",
          body: JSON.stringify(pacForm),
        });
        mostrarToast("success", "Paciente cadastrado com sucesso!");
      }
      setModalPaciente(false);
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  async function excluirPaciente(id: number, nome: string) {
    if (!window.confirm(`Deseja realmente excluir o paciente "${nome}"?`)) return;
    try {
      await apiFetch(`/pacientes/${id}`, { method: "DELETE" });
      mostrarToast("success", "Paciente excluído com sucesso!");
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  // Ações de Procedimento
  async function salvarProcedimento(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/procedimentos", {
        method: "POST",
        body: JSON.stringify({
          nome: procForm.nome,
          descricao: procForm.descricao,
          duracaoMinutos: Number(procForm.duracaoMinutos),
          preco: Number(procForm.preco),
        }),
      });
      mostrarToast("success", "Procedimento cadastrado com sucesso!");
      setModalProcedimento(false);
      setProcForm({ nome: "", descricao: "", duracaoMinutos: "30", preco: "" });
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  // Ações de Dentista
  async function salvarDentista(e: React.FormEvent) {
    e.preventDefault();

    const telDigitos = dentForm.telefone.replace(/\D/g, "");
    if (dentForm.cro.trim().length < 4) {
      mostrarToast("error", "Informe um CRO válido (mínimo 4 caracteres).");
      return;
    }
    if (telDigitos.length < 10) {
      mostrarToast("error", "Informe um telefone válido com DDD (10 ou 11 dígitos).");
      return;
    }

    try {
      await apiFetch("/dentistas", {
        method: "POST",
        body: JSON.stringify(dentForm),
      });
      mostrarToast("success", "Dentista cadastrado com sucesso!");
      setModalDentista(false);
      setDentForm({ nome: "", email: "", cro: "", telefone: "" });
      carregarTudo();
    } catch (err: any) {
      mostrarToast("error", err.message);
    }
  }

  function toggleProcedimento(id: number) {
    setNovoAgProcs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  if (!token) {
    return (
      <div className="login-screen">
        <div className="panel login-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Sparkles size={22} color="#0284c7" />
            <h2 style={{ margin: 0, fontSize: "1.35rem" }}>OdontoAgenda</h2>
          </div>
          <p style={{ color: "#64748b", fontSize: "0.9rem", marginBottom: 20 }}>
            {modoAuth === "login"
              ? "Entre com sua conta para acessar a agenda da clínica."
              : "Crie uma nova conta de acesso para a clínica."}
          </p>

          <form onSubmit={handleAuthSubmit}>
            {modoAuth === "registrar" && (
              <div className="form-group">
                <label>Nome *</label>
                <input
                  className="input"
                  placeholder="Seu nome"
                  value={authForm.nome}
                  onChange={(e) => setAuthForm({ ...authForm, nome: e.target.value })}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>E-mail *</label>
              <input
                type="email"
                className="input"
                placeholder="usuario@clinica.com"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Senha *</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={authForm.senha}
                onChange={(e) => setAuthForm({ ...authForm, senha: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
              disabled={enviandoAuth}
            >
              <Lock size={16} />
              {enviandoAuth
                ? "Aguarde..."
                : modoAuth === "login"
                ? "Entrar"
                : "Cadastrar Usuário"}
            </button>
          </form>

          <div style={{ marginTop: 16, textAlign: "center" }}>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() =>
                setModoAuth((m) => (m === "login" ? "registrar" : "login"))
              }
            >
              {modoAuth === "login"
                ? "Não tem conta? Registrar"
                : "Já tem conta? Fazer login"}
            </button>
          </div>
        </div>
        {toast && <div className={`toast ${toast.tipo}`}>{toast.msg}</div>}
      </div>
    );
  }

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <h1>OdontoAgenda</h1>
            <span>Gestão Odontológica</span>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${aba === "agenda" ? "active" : ""}`}
            onClick={() => setAba("agenda")}
          >
            <Calendar size={19} />
            Agenda & Dashboard
          </button>
          <button
            className={`nav-item ${aba === "pacientes" ? "active" : ""}`}
            onClick={() => setAba("pacientes")}
          >
            <Users size={19} />
            Pacientes ({pacientes.length})
          </button>
          <button
            className={`nav-item ${aba === "procedimentos" ? "active" : ""}`}
            onClick={() => setAba("procedimentos")}
          >
            <ClipboardList size={19} />
            Procedimentos ({procedimentos.length})
          </button>
          <button
            className={`nav-item ${aba === "dentistas" ? "active" : ""}`}
            onClick={() => setAba("dentistas")}
          >
            <Stethoscope size={19} />
            Dentistas ({dentistas.length})
          </button>
          {podeEditar && (
            <>
              <button
                className={`nav-item ${aba === "colaboradores" ? "active" : ""}`}
                onClick={() => setAba("colaboradores")}
              >
                <Users size={19} />
                Colaboradores
              </button>
              <button
                className={`nav-item ${aba === "faturamento" ? "active" : ""}`}
                onClick={() => setAba("faturamento")}
              >
                <DollarSign size={19} />
                Faturamento
              </button>
            </>
          )}
        </nav>

        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            style={{ width: "100%", justifyContent: "center" }}
            onClick={() => fazerLogout()}
          >
            <LogOut size={15} />
            Sair
          </button>

          <div className="api-status">
            <span className={`status-dot ${apiOnline ? "" : "offline"}`} />
            <div>
              <div style={{ fontWeight: 600, color: "#fff" }}>
                {apiOnline ? "Spring Boot Online" : "API Offline"}
              </div>
              <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>localhost:8080</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="main-content">
        {/* ABA 1: AGENDA & DASHBOARD */}
        {aba === "agenda" && (
          <>
            <div className="topbar">
              <div>
                <h2>Agenda da Clínica</h2>
                <p>Acompanhe consultas, confirme horários e gerencie o fluxo de atendimento.</p>
              </div>
              <div className="topbar-actions">
                <button className="btn btn-secondary" onClick={carregarTudo} disabled={carregando}>
                  <RefreshCw size={16} />
                  Atualizar
                </button>
                {podeAgendar && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setModalAgendamento(true);
                    if (dentistas.length && !novoAgDentistaId) {
                      setNovoAgDentistaId(String(dentistas[0].id));
                    }
                    if (pacientes.length && !novoAgPacienteId) {
                      setNovoAgPacienteId(String(pacientes[0].id));
                    }
                  }}
                >
                  <Plus size={17} />
                  Novo Agendamento
                </button>
                )}
              </div>
            </div>

            {/* KPIs */}
            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-info">
                  <span>Total de Consultas</span>
                  <strong>{metricas.total}</strong>
                </div>
                <div className="kpi-icon" style={{ background: "#e0f2fe", color: "#0284c7" }}>
                  <Calendar size={22} />
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-info">
                  <span>Confirmadas</span>
                  <strong>{metricas.confirmados}</strong>
                </div>
                <div className="kpi-icon" style={{ background: "#d1fae5", color: "#059669" }}>
                  <CheckCircle2 size={22} />
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-info">
                  <span>Concluídas</span>
                  <strong>{metricas.concluidos}</strong>
                </div>
                <div className="kpi-icon" style={{ background: "#ede9fe", color: "#7c3aed" }}>
                  <BadgeCheck size={22} />
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-info">
                  <span>Receita Prevista</span>
                  <strong>{formatarMoeda(metricas.receita)}</strong>
                </div>
                <div className="kpi-icon" style={{ background: "#fef3c7", color: "#d97706" }}>
                  <DollarSign size={22} />
                </div>
              </div>
            </div>

            {/* Tabela de Agendamentos */}
            <div className="panel">
              <div className="panel-header">
                <div className="filters-row">
                  <div className="input-icon-wrap">
                    <Search size={16} />
                    <input
                      className="input"
                      placeholder="Buscar paciente, dentista ou procedimento..."
                      value={buscaAgenda}
                      onChange={(e) => setBuscaAgenda(e.target.value)}
                    />
                  </div>
                  <select
                    className="select filter-select"
                    value={filtroDentista}
                    onChange={(e) => setFiltroDentista(e.target.value)}
                  >
                    <option value="">Todos os Dentistas</option>
                    {dentistas.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nome}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select filter-select"
                    value={filtroStatus}
                    onChange={(e) => setFiltroStatus(e.target.value)}
                  >
                    <option value="">Todos os Status</option>
                    <option value="AGENDADO">Agendado</option>
                    <option value="CONFIRMADO">Confirmado</option>
                    <option value="CONCLUIDO">Concluído</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>
                </div>
              </div>

              <div className="table-wrap">
                {agendamentosFiltrados.length === 0 ? (
                  <div className="empty-state">
                    Nenhum agendamento encontrado com os filtros atuais.
                  </div>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Data / Horário</th>
                        <th>Paciente</th>
                        <th>Dentista</th>
                        <th>Procedimentos</th>
                        <th>Valor</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {agendamentosFiltrados.map((ag, idx) => {
                        const dia = new Date(ag.dataHoraInicio).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
                        const diaAnterior = idx > 0 ? new Date(agendamentosFiltrados[idx - 1].dataHoraInicio).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }) : "";
                        return (
                        <>
                        {dia !== diaAnterior && (
                          <tr key={`dia-${dia}`} className="day-row"><td colSpan={7}>{dia}</td></tr>
                        )}
                        <tr key={ag.id}>
                          <td>
                            <div className="cell-main">{formatarDataHora(ag.dataHoraInicio)}</div>
                            {ag.observacoes && <div className="cell-sub">{ag.observacoes}</div>}
                          </td>
                          <td>
                            <div className="cell-main">{getNomePaciente(ag)}</div>
                          </td>
                          <td>{getNomeDentista(ag)}</td>
                          <td>
                            {(ag.procedimentos || []).map((proc, idx) => (
                              <span key={idx} className="tag-proc">
                                {typeof proc === "string" ? proc : proc.nome}
                              </span>
                            ))}
                          </td>
                          <td className="cell-main">{formatarMoeda(ag.valorTotal)}</td>
                          <td>
                            <span className={`badge badge-${ag.status}`}>{ag.status}</span>
                          </td>
                          <td>
                            <div className="actions-cell">
                              {podeAgendar && ag.status === "AGENDADO" && (
                                <button
                                  className="btn btn-sm btn-success-soft"
                                  title="Confirmar consulta"
                                  onClick={() => alterarStatusAgendamento(ag.id, "confirmar")}
                                >
                                  <CheckCircle2 size={14} /> Confirmar
                                </button>
                              )}
                              {podeConcluir && (ag.status === "AGENDADO" || ag.status === "CONFIRMADO") && (
                                  <button
                                    className="btn btn-sm btn-purple-soft"
                                    title="Concluir atendimento"
                                    onClick={() => alterarStatusAgendamento(ag.id, "concluir")}
                                  >
                                    <BadgeCheck size={14} /> Concluir
                                  </button>
                              )}
                              {podeAgendar && (ag.status === "AGENDADO" || ag.status === "CONFIRMADO") && (
                                <>
                                  <button
                                    className="btn btn-sm btn-warning-soft"
                                    title="Remarcar"
                                    onClick={() => {
                                      setAgendamentoRemarcar(ag);
                                      setNovaDataHoraRemarcar(ag.dataHoraInicio.slice(0, 16));
                                      setObsRemarcar(ag.observacoes || "");
                                    }}
                                  >
                                    <CalendarClock size={14} />
                                  </button>
                                  <button
                                    className="btn btn-sm btn-danger-soft"
                                    title="Cancelar"
                                    onClick={() => alterarStatusAgendamento(ag.id, "cancelar")}
                                  >
                                    <XCircle size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                        </>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        )}

        {/* ABA 2: PACIENTES */}
        {aba === "pacientes" && (
          <>
            <div className="topbar">
              <div>
                <h2>Pacientes</h2>
                <p>Cadastre, edite e consulte o histórico de pacientes da clínica.</p>
              </div>
              <div className="topbar-actions">
                {podeAgendar && (<button className="btn btn-primary" onClick={abrirNovoPaciente}>
                  <Plus size={17} />
                  Novo Paciente
                </button>)}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <div className="input-icon-wrap">
                  <Search size={16} />
                  <input
                    className="input"
                    placeholder="Buscar por nome, CPF ou e-mail..."
                    value={buscaPaciente}
                    onChange={(e) => setBuscaPaciente(e.target.value)}
                  />
                </div>
              </div>
              <div className="table-wrap">
                {pacientesFiltrados.length === 0 ? (
                  <div className="empty-state">Nenhum paciente cadastrado.</div>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Nome</th>
                        <th>CPF</th>
                        <th>Contato</th>
                        <th>Nascimento</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pacientesFiltrados.map((p) => (
                        <tr key={p.id}>
                          <td className="cell-main">{p.nome}</td>
                          <td>{p.cpf}</td>
                          <td>
                            <div>{p.telefone}</div>
                            <div className="cell-sub">{p.email}</div>
                          </td>
                          <td>{formatarDataBR(p.dataNascimento)}</td>
                          <td>
                            <div className="actions-cell">
                              {podeAgendar && (<>
                              <button
                                className="btn btn-sm btn-secondary"
                                onClick={() => abrirEditarPaciente(p)}
                              >
                                <Edit3 size={14} /> Editar
                              </button>
                              {podeEditar && (
                              <button
                                className="btn btn-sm btn-danger-soft"
                                onClick={() => excluirPaciente(p.id, p.nome)}
                              >
                                <Trash2 size={14} />
                              </button>
                              )}
                              </>)}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        )}

        {/* ABA 3: PROCEDIMENTOS */}
        {aba === "procedimentos" && (
          <>
            <div className="topbar">
              <div>
                <h2>Procedimentos Odontológicos</h2>
                <p>Catálogo de serviços com duração estimada e valores.</p>
              </div>
              <div className="topbar-actions">
                {podeEditar && (<button className="btn btn-primary" onClick={() => setModalProcedimento(true)}>
                  <Plus size={17} />
                  Novo Procedimento
                </button>)}
              </div>
            </div>

            <div className="cards-grid">
              {procedimentos.map((proc) => (
                <div key={proc.id} className="entity-card">
                  <div className="entity-card-head">
                    <h3>{proc.nome}</h3>
                    <span className="badge badge-AGENDADO">{formatarMoeda(proc.preco)}</span>
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "#64748b" }}>
                    {proc.descricao || "Sem descrição adicional."}
                  </p>
                  <div className="entity-meta" style={{ marginTop: "auto", paddingTop: 8 }}>
                    <div>
                      <Clock size={15} /> Duração: <strong>{proc.duracaoMinutos} min</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ABA 4: DENTISTAS */}
        {aba === "dentistas" && (
          <>
            <div className="topbar">
              <div>
                <h2>Equipe de Dentistas</h2>
                <p>Profissionais cadastrados e disponíveis para atendimento.</p>
              </div>
              <div className="topbar-actions">
                {podeEditar && (<button className="btn btn-primary" onClick={() => setModalDentista(true)}>
                  <Plus size={17} />
                  Novo Dentista
                </button>)}
              </div>
            </div>

            <div className="cards-grid">
              {dentistas.map((d) => (
                <div key={d.id} className="entity-card">
                  <div className="entity-card-head">
                    <div>
                      <h3>{d.nome}</h3>
                      <span style={{ fontSize: "0.8rem", color: "#64748b" }}>CRO: {d.cro}</span>
                    </div>
                    <span className={`badge ${d.ativo ? "badge-CONFIRMADO" : "badge-CANCELADO"}`}>
                      {d.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <div className="entity-meta" style={{ marginTop: 6 }}>
                    <div>
                      <Mail size={15} /> {d.email}
                    </div>
                    <div>
                      <Phone size={15} /> {d.telefone}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {/* ABA 5: COLABORADORES (só ADMIN) */}
        {aba === "colaboradores" && podeEditar && (
          <>
            <div className="topbar">
              <div>
                <h2>Colaboradores</h2>
                <p>Usuários com acesso ao sistema e seus perfis.</p>
              </div>
            </div>
            <div className="panel" style={{ padding: 20, marginBottom: 16 }}>
              <h3 style={{ marginBottom: 12 }}>Adicionar colaborador</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiFetch("/usuarios", { method: "POST", body: JSON.stringify(colabForm) });
                    mostrarToast("success", "Colaborador criado!");
                    setColabForm({ nome: "", email: "", senha: "", perfil: "RECEPCIONISTA" });
                    setColaboradores(await apiFetch<any[]>("/usuarios"));
                  } catch (err: any) {
                    mostrarToast("error", err.message || "Erro ao criar colaborador.");
                  }
                }}
                style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr auto", gap: 10 }}
              >
                <input className="input" placeholder="Nome" required value={colabForm.nome} onChange={(e) => setColabForm({ ...colabForm, nome: e.target.value })} />
                <input className="input" type="email" placeholder="E-mail" required value={colabForm.email} onChange={(e) => setColabForm({ ...colabForm, email: e.target.value })} />
                <input className="input" type="password" placeholder="Senha (mín. 6)" required value={colabForm.senha} onChange={(e) => setColabForm({ ...colabForm, senha: e.target.value })} />
                <select className="input" value={colabForm.perfil} onChange={(e) => setColabForm({ ...colabForm, perfil: e.target.value })}>
                  <option value="RECEPCIONISTA">Recepcionista</option>
                  <option value="DENTISTA">Dentista</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                <button className="btn btn-primary" type="submit"><Plus size={16} /> Adicionar</button>
              </form>
            </div>
            <div className="panel">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th></tr></thead>
                  <tbody>
                    {colaboradores.map((c) => (
                      <tr key={c.id}>
                        <td className="cell-main">{c.nome}</td>
                        <td>{c.email}</td>
                        <td><span className="badge badge-AGENDADO">{c.perfil}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ABA 6: FATURAMENTO (só ADMIN) */}
        {aba === "faturamento" && podeEditar && (
          <>
            <div className="topbar">
              <div>
                <h2>Faturamento Detalhado</h2>
                <p>Valores dos agendamentos por status, dentista e procedimento.</p>
              </div>
            </div>
            {(() => {
              const concluidos = agendamentos.filter((a) => a.status === "CONCLUIDO");
              const total = (lista: Agendamento[]) => lista.reduce((s, a) => s + (a.valorTotal || 0), 0);
              const porDentista = new Map<string, Agendamento[]>();
              const porStatus = new Map<string, Agendamento[]>();
              agendamentos.forEach((a) => {
                const d = a.nomeDentista || a.dentistaNome || a.dentista?.nome || "Sem dentista";
                porDentista.set(d, [...(porDentista.get(d) || []), a]);
                porStatus.set(a.status, [...(porStatus.get(a.status) || []), a]);
              });
              return (
                <>
                  <div className="kpi-grid">
                    <div className="kpi-card"><div className="kpi-info"><span>Faturado (concluídos)</span><strong>{formatarMoeda(total(concluidos))}</strong></div></div>
                    <div className="kpi-card"><div className="kpi-info"><span>Agendado/Confirmado</span><strong>{formatarMoeda(total(agendamentos.filter((a) => a.status === "AGENDADO" || a.status === "CONFIRMADO")))}</strong></div></div>
                    <div className="kpi-card"><div className="kpi-info"><span>Total geral</span><strong>{formatarMoeda(total(agendamentos))}</strong></div></div>
                    <div className="kpi-card"><div className="kpi-info"><span>Consultas concluídas</span><strong>{concluidos.length}</strong></div></div>
                  </div>
                  <div className="panel" style={{ marginBottom: 16 }}>
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Dentista</th><th>Consultas</th><th>Concluídas</th><th>Faturado</th></tr></thead>
                        <tbody>
                          {[...porDentista.entries()].map(([nome, lista]) => (
                            <tr key={nome}>
                              <td className="cell-main">{nome}</td>
                              <td>{lista.length}</td>
                              <td>{lista.filter((a) => a.status === "CONCLUIDO").length}</td>
                              <td>{formatarMoeda(total(lista.filter((a) => a.status === "CONCLUIDO")))}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="panel">
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Status</th><th>Quantidade</th><th>Valor</th></tr></thead>
                        <tbody>
                          {[...porStatus.entries()].map(([status, lista]) => (
                            <tr key={status}>
                              <td><span className={`badge badge-${status}`}>{status}</span></td>
                              <td>{lista.length}</td>
                              <td>{formatarMoeda(total(lista))}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              );
            })()}
          </>
        )}
      </main>

      {/* MODAL: NOVO AGENDAMENTO */}
      {modalAgendamento && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3>Novo Agendamento</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setModalAgendamento(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={salvarNovoAgendamento}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Paciente *</label>
                    <select
                      className="select"
                      value={novoAgPacienteId}
                      onChange={(e) => setNovoAgPacienteId(e.target.value)}
                      required
                    >
                      <option value="">Selecione...</option>
                      {pacientes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Dentista *</label>
                    <select
                      className="select"
                      value={novoAgDentistaId}
                      onChange={(e) => setNovoAgDentistaId(e.target.value)}
                      required
                    >
                      <option value="">Selecione...</option>
                      {dentistas
                        .filter((d) => d.ativo)
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.nome} ({d.cro})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Procedimentos * (clique para selecionar)</label>
                  <div className="proc-selector">
                    {procedimentos.map((proc) => {
                      const selecionado = novoAgProcs.includes(proc.id);
                      return (
                        <div
                          key={proc.id}
                          className={`proc-option ${selecionado ? "selected" : ""}`}
                          onClick={() => toggleProcedimento(proc.id)}
                        >
                          <div>
                            <div style={{ fontWeight: 600, fontSize: "0.86rem" }}>{proc.nome}</div>
                            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                              {proc.duracaoMinutos} min
                            </div>
                          </div>
                          <strong style={{ fontSize: "0.84rem" }}>
                            {formatarMoeda(proc.preco)}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {novoAgProcs.length > 0 && (
                  <div className="summary-box">
                    <span>
                      Duração total: <strong>{resumoNovoAgendamento.duracao} min</strong>
                    </span>
                    <span>
                      Valor estimado: <strong>{formatarMoeda(resumoNovoAgendamento.preco)}</strong>
                    </span>
                  </div>
                )}

                <div className="form-group">
                  <label>Data da Consulta *</label>
                  <input
                    type="date"
                    className="input"
                    value={novoAgData}
                    onChange={(e) => setNovoAgData(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>
                    Horários Livres {buscandoHorarios ? "(buscando no servidor...)" : "*"}
                  </label>
                  {horariosLivres.length > 0 ? (
                    <div className="slots-grid">
                      {horariosLivres.map((slot, i) => {
                        const inicioCurto = slot.inicio.slice(0, 5);
                        const fimCurto = slot.fim.slice(0, 5);
                        return (
                          <button
                            type="button"
                            key={i}
                            className={`slot-btn ${
                              horarioSelecionado === slot.inicio ? "selected" : ""
                            }`}
                            onClick={() => setHorarioSelecionado(slot.inicio)}
                          >
                            {inicioCurto} - {fimCurto}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: "0.84rem", color: "#64748b" }}>
                      {buscandoHorarios
                        ? "Consultando disponibilidade..."
                        : "Nenhum horário livre retornado para esta data/dentista."}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>Observações (opcional)</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    maxLength={500}
                    placeholder="Ex: Paciente relatou sensibilidade no molar superior..."
                    value={novoAgObs}
                    onChange={(e) => setNovoAgObs(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalAgendamento(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar Agendamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REMARCAR */}
      {agendamentoRemarcar && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3>Remarcar Consulta #{agendamentoRemarcar.id}</h3>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setAgendamentoRemarcar(null)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={salvarRemarcacao}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nova Data e Hora *</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={novaDataHoraRemarcar}
                    onChange={(e) => setNovaDataHoraRemarcar(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Observações</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={obsRemarcar}
                    onChange={(e) => setObsRemarcar(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setAgendamentoRemarcar(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar Remarcação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PACIENTE */}
      {modalPaciente && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3>{pacienteEditandoId ? "Editar Paciente" : "Novo Paciente"}</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setModalPaciente(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={salvarPaciente}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nome Completo *</label>
                  <input
                    className="input"
                    maxLength={100}
                    value={pacForm.nome}
                    onChange={(e) => setPacForm({ ...pacForm, nome: e.target.value })}
                    required
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label>CPF * (11 dígitos)</label>
                    <input
                      className="input"
                      placeholder="000.000.000-00"
                      maxLength={14}
                      inputMode="numeric"
                      value={pacForm.cpf}
                      onChange={(e) => setPacForm({ ...pacForm, cpf: mascaraCPF(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Data de Nascimento *</label>
                    <input
                      type="date"
                      className="input"
                      value={pacForm.dataNascimento}
                      onChange={(e) => setPacForm({ ...pacForm, dataNascimento: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label>E-mail *</label>
                    <input
                      type="email"
                      className="input"
                      maxLength={120}
                      value={pacForm.email}
                      onChange={(e) => setPacForm({ ...pacForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Telefone * (DDD + número)</label>
                    <input
                      className="input"
                      placeholder="(61) 99999-9999"
                      maxLength={15}
                      inputMode="numeric"
                      value={pacForm.telefone}
                      onChange={(e) =>
                        setPacForm({ ...pacForm, telefone: mascaraTelefone(e.target.value) })
                      }
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalPaciente(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar Paciente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PROCEDIMENTO */}
      {modalProcedimento && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Novo Procedimento</h3>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setModalProcedimento(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={salvarProcedimento}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nome do Procedimento *</label>
                  <input
                    className="input"
                    placeholder="Ex: Clareamento Dental"
                    maxLength={100}
                    value={procForm.nome}
                    onChange={(e) => setProcForm({ ...procForm, nome: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Descrição</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    maxLength={255}
                    value={procForm.descricao}
                    onChange={(e) => setProcForm({ ...procForm, descricao: e.target.value })}
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Duração (minutos) *</label>
                    <input
                      type="number"
                      min={5}
                      className="input"
                      value={procForm.duracaoMinutos}
                      onChange={(e) => setProcForm({ ...procForm, duracaoMinutos: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Preço (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="input"
                      placeholder="150.00"
                      value={procForm.preco}
                      onChange={(e) => setProcForm({ ...procForm, preco: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalProcedimento(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Cadastrar Procedimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DENTISTA */}
      {modalDentista && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>Novo Dentista</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setModalDentista(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={salvarDentista}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nome Completo *</label>
                  <input
                    className="input"
                    placeholder="Ex: Dra. Mariana Costa"
                    maxLength={100}
                    value={dentForm.nome}
                    onChange={(e) => setDentForm({ ...dentForm, nome: e.target.value })}
                    required
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label>CRO * (máx. 15 caracteres)</label>
                    <input
                      className="input"
                      placeholder="Ex: CRO-DF 12345"
                      maxLength={15}
                      value={dentForm.cro}
                      onChange={(e) => setDentForm({ ...dentForm, cro: mascaraCRO(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Telefone * (DDD + número)</label>
                    <input
                      className="input"
                      placeholder="(61) 99999-9999"
                      maxLength={15}
                      inputMode="numeric"
                      value={dentForm.telefone}
                      onChange={(e) =>
                        setDentForm({ ...dentForm, telefone: mascaraTelefone(e.target.value) })
                      }
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>E-mail *</label>
                  <input
                    type="email"
                    className="input"
                    placeholder="dentista@clinica.com"
                    maxLength={120}
                    value={dentForm.email}
                    onChange={(e) => setDentForm({ ...dentForm, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalDentista(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Cadastrar Dentista
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST DE NOTIFICAÇÃO */}
      {toast && <div className={`toast ${toast.tipo}`}>{toast.msg}</div>}
    </div>
  );
}