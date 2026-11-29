/**
 * Project Management System for Brick Studio 3D
 * Handles multi-project storage, auto-save, thumbnail snapshots, cloning, and export/import.
 */

const STORAGE_KEY_PROJECTS = 'brick_studio_projects_v2';
const STORAGE_KEY_CURRENT_ID = 'brick_studio_current_project_id';

export class ProjectManager {
  constructor() {
    this.projects = [];
    this.currentProjectId = null;
    this.init();
  }

  init() {
    this.loadProjects();
    this.migrateOldData();

    // Set or validate current project ID
    const savedCurrentId = localStorage.getItem(STORAGE_KEY_CURRENT_ID);
    if (savedCurrentId && this.projects.some(p => p.id === savedCurrentId)) {
      this.currentProjectId = savedCurrentId;
    } else if (this.projects.length > 0) {
      this.currentProjectId = this.projects[0].id;
      localStorage.setItem(STORAGE_KEY_CURRENT_ID, this.currentProjectId);
    } else {
      // Create initial project
      const initial = this.createProject('나의 첫 번째 레고 작품', []);
      this.currentProjectId = initial.id;
    }
  }

  loadProjects() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROJECTS);
      if (raw) {
        this.projects = JSON.parse(raw);
      } else {
        this.projects = [];
      }
    } catch (e) {
      console.warn('Failed to load projects from storage:', e);
      this.projects = [];
    }
  }

  saveProjects() {
    try {
      localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(this.projects));
      if (this.currentProjectId) {
        localStorage.setItem(STORAGE_KEY_CURRENT_ID, this.currentProjectId);
      }
    } catch (e) {
      console.error('Failed to save projects:', e);
    }
  }

  migrateOldData() {
    try {
      const oldModel = localStorage.getItem('brick_studio_saved_model');
      if (oldModel && this.projects.length === 0) {
        const parsedBricks = JSON.parse(oldModel);
        if (Array.isArray(parsedBricks) && parsedBricks.length > 0) {
          this.createProject('이전 작업 복원 프로젝트', parsedBricks);
        }
      }
    } catch (e) {
      console.warn('Migration error:', e);
    }
  }

  getAllProjects() {
    return [...this.projects].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  getCurrentProjectId() {
    return this.currentProjectId;
  }

  getCurrentProject() {
    return this.projects.find(p => p.id === this.currentProjectId) || null;
  }

  setCurrentProjectId(id) {
    if (this.projects.some(p => p.id === id)) {
      this.currentProjectId = id;
      localStorage.setItem(STORAGE_KEY_CURRENT_ID, id);
      return true;
    }
    return false;
  }

  createProject(name = '새로운 레고 프로젝트', bricks = [], thumbnail = '') {
    const id = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const now = Date.now();
    const newProject = {
      id,
      name: name.trim() || '이름 없는 프로젝트',
      createdAt: now,
      updatedAt: now,
      brickCount: bricks.length,
      thumbnail: thumbnail || '',
      bricks: bricks
    };

    this.projects.unshift(newProject);
    this.currentProjectId = id;
    this.saveProjects();
    return newProject;
  }

  saveCurrentProject(bricks, thumbnail = null) {
    const current = this.getCurrentProject();
    if (!current) {
      return this.createProject('내 레고 프로젝트', bricks, thumbnail);
    }

    current.bricks = bricks;
    current.brickCount = bricks.length;
    current.updatedAt = Date.now();
    if (thumbnail) {
      current.thumbnail = thumbnail;
    }

    this.saveProjects();
    return current;
  }

  saveAsNewProject(newName, bricks, thumbnail = null) {
    return this.createProject(newName, bricks, thumbnail);
  }

  duplicateProject(projectId) {
    const original = this.projects.find(p => p.id === projectId);
    if (!original) return null;

    const copyName = `${original.name} (복사본)`;
    return this.createProject(copyName, JSON.parse(JSON.stringify(original.bricks)), original.thumbnail);
  }

  renameProject(projectId, newName) {
    const project = this.projects.find(p => p.id === projectId);
    if (!project) return false;

    project.name = (newName || '').trim() || '이름 없는 프로젝트';
    project.updatedAt = Date.now();
    this.saveProjects();
    return true;
  }

  deleteProject(projectId) {
    const idx = this.projects.findIndex(p => p.id === projectId);
    if (idx === -1) return false;

    this.projects.splice(idx, 1);

    if (this.currentProjectId === projectId) {
      if (this.projects.length > 0) {
        this.currentProjectId = this.projects[0].id;
      } else {
        const empty = this.createProject('새로운 레고 프로젝트', []);
        this.currentProjectId = empty.id;
      }
    }

    this.saveProjects();
    return true;
  }

  exportProjectJSON(projectId) {
    const project = this.projects.find(p => p.id === projectId) || this.getCurrentProject();
    if (!project) return null;

    const exportData = {
      app: 'BrickStudio3D',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      project: {
        id: project.id,
        name: project.name,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        brickCount: project.brickCount,
        bricks: project.bricks
      }
    };

    return JSON.stringify(exportData, null, 2);
  }

  importProjectJSON(jsonString) {
    const data = JSON.parse(jsonString);
    let name = '가져온 레고 프로젝트';
    let bricks = [];

    // Support both new v2 schema and old raw schema
    if (data.project && Array.isArray(data.project.bricks)) {
      name = data.project.name ? `[가져옴] ${data.project.name}` : name;
      bricks = data.project.bricks;
    } else if (data.bricks && Array.isArray(data.bricks)) {
      bricks = data.bricks;
    } else if (Array.isArray(data)) {
      bricks = data;
    } else {
      throw new Error('인식할 수 없는 레고 프로젝트 데이터 형식입니다.');
    }

    return this.createProject(name, bricks);
  }
}

export const projectManager = new ProjectManager();
