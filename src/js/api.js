const PB_URL = 'http://127.0.0.1:8090';

class PocketBaseClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
    this.authToken = localStorage.getItem('pbtoken') || null;
  }
  async request(path, options = {}) {
    const headers = { ...options.headers };
    if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    if (this.authToken) headers['Authorization'] = `Bearer ${this.authToken}`;
    const res = await fetch(`${this.baseURL}${path}`, { ...options, headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : {};
  }
  collection(name) {
    const base = `/api/collections/${name}/records`;
    return {
      getFullList: async (params = {}) => {
        let all = [];
        let page = 1;
        while (true) {
          const qs = new URLSearchParams({ ...params, page, perPage: 200 }).toString();
          const res = await this.request(`${base}?${qs}`);
          all = all.concat(res.items || []);
          if (res.page >= res.totalPages) break;
          page++;
        }
        return all;
      },
      getOne: async (id) => this.request(`${base}/${id}`),
      create: async (data) => {
        const isForm = data instanceof FormData;
        return this.request(base, { method: 'POST', body: isForm ? data : JSON.stringify(data) });
      },
      update: async (id, data) => {
        const isForm = data instanceof FormData;
        return this.request(`${base}/${id}`, { method: 'PATCH', body: isForm ? data : JSON.stringify(data) });
      },
      delete: async (id) => this.request(`${base}/${id}`, { method: 'DELETE' })
    };
  }
  getFileUrl(record, filename) {
    const col = record.collectionId || record.collectionName || '';
    return `${this.baseURL}/api/files/${col}/${record.id}/${filename}`;
  }
  async authWithPassword(login, password) {
    const result = await this.request('/api/collections/users/auth-with-password', {
      method: 'POST',
      body: JSON.stringify({ identity: login, password })
    });
    this.authToken = result.token;
    localStorage.setItem('pbtoken', result.token);
    return result;
  }
  logout() {
    this.authToken = null;
    localStorage.removeItem('pbtoken');
  }
}

export const pb = new PocketBaseClient(PB_URL);
window.pb = pb;