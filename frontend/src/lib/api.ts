const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface GraphNode {
  id: string;
  label: 'Company' | 'Person' | 'Jurisdiction' | string;
  properties: Record<string, any>;
}

export interface GraphLink {
  source: string;
  target: string;
  type: 'OWNS' | 'DIRECTOR_OF' | 'LOCATED_IN' | string;
  properties: Record<string, any>;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface Stats {
  node_count: number;
  relationship_count: number;
  company_count: number;
  person_count: number;
  pep_count: number;
  tax_haven_count: number;
}

export interface SearchResult {
  id: string;
  name: string;
  label: string;
  risk_score?: number;
  is_pep?: boolean;
  country?: string;
  nationality?: string;
}

export interface HealthStatus {
  connected: boolean;
  message: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorJson = await response.json();
      if (errorJson?.detail) {
        errorMessage = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
      }
    } catch {
      // Ignore json parse error and keep status text
    }
    throw new Error(errorMessage);
  }

  return response.json() as Promise<T>;
}

export const api = {
  checkHealth: () => request<HealthStatus>('/api/health'),
  getStats: () => request<Stats>('/api/stats'),
  search: (q: string) => request<SearchResult[]>(`/api/search?q=${encodeURIComponent(q)}`),
  getEntityNeighborhood: (id: string) => request<GraphData>(`/api/entity/${encodeURIComponent(id)}`),
  getUBOChain: (companyId: string) => request<GraphData>(`/api/ubo/${encodeURIComponent(companyId)}`),
  getCircularLoops: (companyId?: string) => 
    companyId 
      ? request<GraphData>(`/api/circular/${encodeURIComponent(companyId)}`)
      : request<GraphData>('/api/circular-all'),
  getSharedDirectors: () => request<GraphData>('/api/shared-directors'),
  getTaxHavens: () => request<GraphData>('/api/tax-havens'),
  getShortestPath: (startId: string, endId: string) => 
    request<GraphData>('/api/shortest-path', {
      method: 'POST',
      body: JSON.stringify({ start_id: startId, end_id: endId }),
    }),
};
