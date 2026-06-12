// ============ GitHub Gist 云存档(私有 gist,PAT 只需 gist 权限) ============
const API = 'https://api.github.com/gists';
const FILE = 'mogu-save.json';
const DESC = 'mogu-quest-save';

const headers = (token) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'Content-Type': 'application/json',
});

// 找到(或新建)存档 gist,返回 gistId
export async function ensureGist(token) {
  const res = await fetch(`${API}?per_page=100`, { headers: headers(token) });
  if (!res.ok) throw new Error(`GitHub API ${res.status}:Token 无效或没有 gist 权限`);
  const list = await res.json();
  const found = Array.isArray(list) && list.find((g) => g.description === DESC);
  if (found) return found.id;
  const created = await fetch(API, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ description: DESC, public: false, files: { [FILE]: { content: '{}' } } }),
  });
  if (!created.ok) throw new Error(`创建存档 gist 失败 (${created.status})`);
  const g = await created.json();
  return g.id;
}

export async function pullSave(token, gistId) {
  const res = await fetch(`${API}/${gistId}`, { headers: headers(token) });
  if (!res.ok) throw new Error(`拉取存档失败 (${res.status})`);
  const g = await res.json();
  const f = g.files?.[FILE];
  if (!f) return null;
  let content = f.content;
  if (f.truncated && f.raw_url) {
    const raw = await fetch(f.raw_url);
    content = await raw.text();
  }
  try { return JSON.parse(content); } catch { return null; }
}

export async function pushSave(token, gistId, data) {
  const res = await fetch(`${API}/${gistId}`, {
    method: 'PATCH',
    headers: headers(token),
    body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(data) } } }),
  });
  if (!res.ok) throw new Error(`推送存档失败 (${res.status})`);
  return true;
}
