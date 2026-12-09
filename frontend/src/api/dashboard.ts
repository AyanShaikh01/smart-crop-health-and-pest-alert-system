import type { DashboardSummary, RecentDetection } from '../types/models';
import { apiClient } from './client';

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function number(value: unknown): number {
  const result = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(result) ? result : 0;
}

function countMap(value: unknown): Record<string, number> {
  const source = asRecord(value);
  if (!source) return {};
  return Object.fromEntries(Object.entries(source).map(([key, count]) => [key, number(count)]));
}

function normalize(value: unknown): DashboardSummary {
  const root = asRecord(value);
  const data = asRecord(root?.data) ?? root ?? {};
  const recent = asRecord(data.recent_detection ?? data.recentDetection);
  return {
    total_crops: number(data.total_crops),
    total_scans: number(data.total_scans),
    healthy_scans: number(data.healthy_scans),
    issue_scans: number(data.issue_scans),
    total_alerts: number(data.total_alerts),
    unread_alerts: number(data.unread_alerts),
    disease_breakdown: countMap(data.disease_breakdown),
    severity_breakdown: countMap(data.severity_breakdown),
    recent_detection: recent as RecentDetection | null,
  };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response = await apiClient.get<unknown>('/api/v1/dashboard/summary');
  return normalize(response.data);
}
