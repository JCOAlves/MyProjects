import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import environment from '../../environments/environment';
import type {
  Collaborator,
  MemberInput,
  Note,
  NoteInput,
  Profile,
  Project,
  ProjectInput,
  Task,
} from './models';

// ===== AJUSTE AQUI se o App.ts usar outros prefixos =====
const ROTAS = {
  auth: '',
  usuario: '/usuarios',
  projeto: '/projetos',
  tarefa: '/tarefas',
  anotacao: '/anotacoes',
};
// ===== Onde está o payload no JSON do RespostaHTTP =====
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const unwrap = (res: any): any => res?.dados ?? res?.data ?? res?.dado ?? res;

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function iso(value: unknown): string {
  const t = Date.parse(String(value));
  return new Date(Number.isFinite(t) ? t : Date.now()).toISOString();
}

function makeNickname(address: string): string {
  const letters = address
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .padEnd(6, 'x')
    .slice(0, 6);
  return letters + String(Math.floor(1000 + Math.random() * 9000));
}

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<Profile | null>(null);
  private readonly currentProjects = signal<Project[]>([]);
  readonly user = this.currentUser.asReadonly();
  readonly projects = this.currentProjects.asReadonly();
  readonly storageError = signal('');
  readonly demoMode = environment.demoMode;
  /** Resolve quando a sessão do servidor terminou de ser verificada (use em guards). */
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.restoreSession();
  }

  // ---------- Autenticação ----------

  async signIn(address: string, password: string): Promise<void> {
    const login = await this.request('POST', `${ROTAS.auth}/login`, {
      emailUsuario: address.trim().toLowerCase(),
      senhaUsuario: password,
    });
    let profile = this.toProfile(login);
    if (!profile) profile = this.toProfile(await this.request('GET', `${ROTAS.auth}/confirmLogin`));
    if (!profile) throw new Error('Resposta de login inesperada do servidor.');
    this.currentUser.set(profile);
    await this.loadProjects();
  }

  async signUp(name: string, address: string, password: string): Promise<void> {
    const emailUsuario = address.trim().toLowerCase();
    await this.request('POST', ROTAS.usuario, {
      nomeUsuario: name.trim(),
      nicknameUsuario: makeNickname(emailUsuario),
      emailUsuario,
      senhaUsuario: password,
    });
    await this.signIn(emailUsuario, password);
  }

  async signInWithGoogle(_idToken: string): Promise<void> {
    throw new Error('Login com Google ainda não está disponível no servidor.');
  }

  async startDemo(): Promise<void> {
    throw new Error('O modo de demonstração foi desativado.');
  }

  signOut(): void {
    void this.request('GET', `${ROTAS.auth}/logout`).catch(() => undefined);
    this.currentUser.set(null);
    this.currentProjects.set([]);
  }

  /** Local apenas: o PUT /usuario exige todos os campos (inclusive senha). */
  updateProfile(input: Pick<Profile, 'name' | 'email' | 'avatar'>): void {
    const user = this.currentUser();
    if (!user) throw new Error('Entre para alterar o perfil.');
    this.currentUser.set({ ...user, ...input });
  }

  // ---------- Projetos ----------

  async createProject(input: ProjectInput): Promise<Project> {
    const res = await this.request('POST', ROTAS.projeto, {
      nomeProjeto: input.title.trim(),
      descricaoProjeto: input.description ?? '',
      ID_usuario: this.requireUserId(),
    });
    await this.loadProjects();
    const newId = res?.['ID_projeto'] ?? Math.max(...this.currentProjects().map((p) => Number(p.id)));
    const project = this.currentProjects().find((p) => p.id === String(newId));
    if (!project) throw new Error('O projeto foi criado, mas não pôde ser carregado.');
    return project;
  }

  async updateProject(projectId: string, input: Partial<ProjectInput>): Promise<void> {
    const project = this.requireProject(projectId);
    await this.request('PUT', `${ROTAS.projeto}/${projectId}`, {
      nomeProjeto: (input.title ?? project.title).trim(),
      descricaoProjeto: input.description ?? project.description,
      ID_usuario: this.requireUserId(),
    });
    await this.loadProjects();
  }

  async deleteProject(projectId: string): Promise<void> {
    this.requireProject(projectId);
    await this.request('DELETE', `${ROTAS.projeto}/${projectId}`);
    this.currentProjects.update((list) => list.filter((p) => p.id !== projectId));
  }

  // ---------- Tarefas ----------

  async addTask(projectId: string, input: Omit<Task, 'id'>): Promise<void> {
    this.requireProject(projectId);
    await this.request('POST', ROTAS.tarefa, this.taskBody(input, projectId));
    await this.refreshProject(projectId);
  }

  async updateTask(projectId: string, taskId: string, input: Partial<Task>): Promise<void> {
    const task = this.requireProject(projectId).tasks.find((t) => t.id === taskId);
    if (!task) throw new Error('A tarefa não foi encontrada.');
    await this.request('PUT', `${ROTAS.tarefa}/${taskId}`, this.taskBody({ ...task, ...input }, projectId));
    await this.refreshProject(projectId);
  }

  async deleteTask(projectId: string, taskId: string): Promise<void> {
    this.requireProject(projectId);
    await this.request('DELETE', `${ROTAS.tarefa}/${taskId}`);
    await this.refreshProject(projectId);
  }

  // ---------- Anotações ----------

  async addNote(projectId: string, input: NoteInput): Promise<void> {
    this.requireProject(projectId);
    await this.request('POST', ROTAS.anotacao, this.noteBody(input, projectId));
    await this.refreshProject(projectId);
  }

  async updateNote(projectId: string, noteId: string, input: NoteInput): Promise<void> {
    this.requireProject(projectId);
    await this.request('PUT', `${ROTAS.anotacao}/${noteId}`, this.noteBody(input, projectId));
    await this.refreshProject(projectId);
  }

  async deleteNote(projectId: string, noteId: string): Promise<void> {
    this.requireProject(projectId);
    await this.request('DELETE', `${ROTAS.anotacao}/${noteId}`);
    await this.refreshProject(projectId);
  }

  // ---------- Colaboradores (ainda não integrados: falta ver o PermissaoController) ----------

  async addMember(_projectId: string, _input: MemberInput): Promise<void> {
    throw new Error('Colaboradores ainda não estão integrados com o servidor.');
  }

  async updateMember(_projectId: string, _memberId: string, _role: Collaborator['role']): Promise<void> {
    throw new Error('Colaboradores ainda não estão integrados com o servidor.');
  }

  async deleteMember(_projectId: string, _memberId: string): Promise<void> {
    throw new Error('Colaboradores ainda não estão integrados com o servidor.');
  }

  // ---------- Internos ----------

  private async restoreSession(): Promise<void> {
    try {
      const profile = this.toProfile(await this.request('GET', `${ROTAS.auth}/confirmLogin`));
      if (!profile) return;
      this.currentUser.set(profile);
      await this.loadProjects();
    } catch {
      this.currentUser.set(null);
    }
  }

  private async request(method: string, path: string, body?: unknown): Promise<Json> {
    try {
      const res = await firstValueFrom(
        this.http.request<unknown>(method, `${environment.apiUrl}${path}`, { body }),
      );
      return unwrap(res);
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 0) throw new ApiError('Não foi possível conectar ao servidor.', 0);
        const b = error.error;
        const message = b?.mensagem ?? b?.message ?? b?.msg ?? `Erro ${error.status} do servidor.`;
        throw new ApiError(String(message), error.status);
      }
      throw error;
    }
  }

  private async requestList(path: string): Promise<Json[]> {
    try {
      const data = await this.request('GET', path);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return [];
      throw error;
    }
  }

  private toProfile(data: Json | null | undefined): Profile | null {
    const u = data?.['usuario'] ?? data?.['user'] ?? data;
    const rawId = u?.['ID_usuario'] ?? u?.['id'] ?? u?.['ID'] ?? u?.['userId'];
    if (!u || rawId == null) return null;
    return {
      id: String(rawId),
      name: String(u['nomeUsuario'] ?? u['nome'] ?? u['name'] ?? 'Usuário'),
      email: String(u['emailUsuario'] ?? u['email'] ?? ''),
    };
  }

  private requireUserId(): number {
    const user = this.currentUser();
    if (!user) throw new Error('Entre para alterar os projetos.');
    return Number(user.id);
  }

  private requireProject(projectId: string): Project {
    const project = this.currentProjects().find((p) => p.id === projectId);
    if (!project) throw new Error('O projeto não foi encontrado.');
    return project;
  }

  private async loadProjects(): Promise<void> {
    const rows = await this.requestList(`${ROTAS.projeto}?ID_usuario=${this.requireUserId()}`);
    const projects = await Promise.all(rows.map((row) => this.buildProject(row)));
    this.currentProjects.set(projects);
  }

  private async refreshProject(projectId: string): Promise<void> {
    const [tasks, notes] = await this.fetchChildren(projectId);
    this.currentProjects.update((list) =>
      list.map((p) => (p.id === projectId ? { ...p, tasks, notes, updatedAt: new Date().toISOString() } : p)),
    );
  }

  private async fetchChildren(projectId: string): Promise<[Task[], Note[]]> {
    const [tarefas, anotacoes] = await Promise.all([
      this.requestList(`${ROTAS.tarefa}?projeto=${projectId}`),
      this.requestList(`${ROTAS.anotacao}?projeto=${projectId}`),
    ]);
    const tasks: Task[] = tarefas.map((t) => ({
      id: String(t['ID_tarefa']),
      title: String(t['nomeTarefa'] ?? ''),
      description: String(t['descricaoTarefa'] ?? ''),
      priority: 'medium',
      done: t['statusTarefa'] === 'Concluída',
      deadline: t['dataFim'] ? String(t['dataFim']).slice(0, 10) : '',
    }));
    const notes: Note[] = anotacoes.map((n) => ({
      id: String(n['ID_anotacao']),
      title: String(n['tituloAnotacao'] ?? ''),
      content: String(n['textoAnotacao'] ?? ''),
      updatedAt: iso(n['updatedAt'] ?? n['dataCriacao']),
    }));
    return [tasks, notes];
  }

  private async buildProject(row: Json): Promise<Project> {
    const id = String(row['ID_projeto']);
    const [tasks, notes] = await this.fetchChildren(id);
    return {
      id,
      title: String(row['nomeProjeto'] ?? ''),
      description: String(row['descricaoProjeto'] ?? ''),
      icon: 'folder', // não existe no banco ainda
      color: 'blue', // não existe no banco ainda
      createdAt: iso(row['createdAt'] ?? row['dataCriacao']),
      updatedAt: iso(row['updatedAt'] ?? row['dataAtualizacao'] ?? row['createdAt'] ?? row['dataCriacao']),
      tasks,
      notes,
      members: [],
    };
  }

  private taskBody(task: Omit<Task, 'id'>, projectId: string): Json {
    const body: Json = {
      nomeTarefa: task.title.trim(),
      descricaoTarefa: task.description ?? '',
      statusTarefa: task.done ? 'Concluída' : 'Não Iniciada',
      ID_projeto: Number(projectId),
    };
    if (task.deadline) body['dataFim'] = `${task.deadline} 23:59:59`;
    return body;
  }

  private noteBody(note: NoteInput, projectId: string): Json {
    return {
      tituloAnotacao: note.title.trim(),
      textoAnotacao: note.content,
      ID_projeto: Number(projectId),
    };
  }
}