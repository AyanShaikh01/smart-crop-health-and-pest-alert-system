export type Severity = 'Low' | 'Medium' | 'High' | 'Unknown' | (string & {});

export interface AuthenticatedUser {
  id?: string;
  name?: string;
  email?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface Crop {
  id: string;
  crop_name?: string;
  variety?: string | null;
  location?: string | null;
  planting_date?: string | null;
  scan_count?: number;
  latest_condition?: string | null;
  recent_detections?: DetectionHistoryItem[];
  created_at?: string;
  [key: string]: unknown;
}

export interface RecentDetection {
  detection_id?: string;
  crop_id?: string;
  crop_name?: string;
  predicted_class?: string;
  confidence?: number;
  severity?: Severity;
  detected_at?: string;
  image_url?: string;
  status?: string;
}

export interface DashboardSummary {
  total_crops: number;
  total_scans: number;
  healthy_scans: number;
  issue_scans: number;
  total_alerts: number;
  unread_alerts: number;
  disease_breakdown: Record<string, number>;
  severity_breakdown: Record<string, number>;
  recent_detection: RecentDetection | null;
}

export interface ImageUploadResponse {
  id: string;
  crop_id: string;
  image_url?: string;
  public_id?: string;
  status?: string;
}

export interface TopPrediction {
  class_name: string;
  confidence: number;
}

export interface RuleRecommendation {
  title?: string;
  severity?: Severity;
  actions?: string[] | string;
  warning?: string | null;
  [key: string]: unknown;
}

export interface AIRecommendation {
  farmer_message?: string;
  explanation?: string;
  action_steps?: string[] | string;
  caution?: string | null;
  [key: string]: unknown;
}

export interface Recommendation {
  rule_engine?: RuleRecommendation | null;
  ai_enhanced?: AIRecommendation | null;
}

export interface Alert {
  id: string;
  crop_id?: string;
  image_id?: string;
  detection_id?: string;
  condition?: string;
  severity?: Severity;
  title?: string;
  message?: string;
  created_at?: string;
  is_read: boolean;
}

export interface DetectionHistoryItem {
  detection_id: string;
  crop_id?: string;
  image_id?: string;
  predicted_class?: string;
  confidence?: number;
  severity?: Severity;
  title?: string;
  rule_actions?: string[] | string;
  ai_message?: string | null;
  detected_at?: string;
  status?: string;
  image_url?: string;
}

export interface Prediction {
  detection_id: string;
  image_id: string;
  crop_id: string;
  predicted_class: string;
  confidence: number;
  top_predictions: TopPrediction[];
  severity?: Severity;
  recommendation?: Recommendation | null;
  alert_id?: string | null;
  status?: string;
  image_url?: string;
  detected_at?: string;
  created_at?: string;
  alert?: Alert | null;
  [key: string]: unknown;
  accepted?: boolean;
message?: string;
validation_confidence?: number;
}

export interface ApiMessage {
  message?: string;
  detail?: unknown;
}
