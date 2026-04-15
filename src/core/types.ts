export interface PaginationParams {
  cursor?: string;
  limit: number;
}

export interface PaginationMeta {
  limit: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: PaginationMeta;
}

export type ClientType = 'web' | 'mobile' | 'desktop' | 'unknown';

export interface UserPayload {
  id: string;
  email: string;
  role: 'user' | 'admin';
}
