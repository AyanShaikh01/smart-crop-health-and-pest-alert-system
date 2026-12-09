export type OpenApiSchema = {
  $ref?: string;
  type?: string;
  format?: string;
  title?: string;
  description?: string;
  default?: unknown;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, OpenApiSchema>;
  items?: OpenApiSchema;
  allOf?: OpenApiSchema[];
  anyOf?: OpenApiSchema[];
  oneOf?: OpenApiSchema[];
  [key: string]: unknown;
};

export interface OpenApiRequestBody {
  content?: Record<string, { schema?: OpenApiSchema }>;
  required?: boolean;
}

export type OpenApiParameter = {
  name?: string;
  in?: string;
  required?: boolean;
  description?: string;
  schema?: OpenApiSchema;
};

export interface OpenApiOperation {
  operationId?: string;
  summary?: string;
  description?: string;
  requestBody?: OpenApiRequestBody;
  parameters?: OpenApiParameter[];
  responses?: Record<string, unknown>;
}

export interface OpenApiDocument {
  openapi?: string;
  paths?: Record<string, Record<string, OpenApiOperation | unknown>>;
  components?: { schemas?: Record<string, OpenApiSchema>; securitySchemes?: Record<string, unknown> };
}

export type AuthFieldKind = 'text' | 'email' | 'password' | 'number' | 'checkbox';
export type AuthFieldSource = 'body' | 'path' | 'query' | 'header';

export interface AuthField {
  name: string;
  label: string;
  kind: AuthFieldKind;
  source: AuthFieldSource;
  required: boolean;
  defaultValue?: string;
  description?: string;
}

export interface DiscoveredOperation {
  path: string;
  method: 'post' | 'get';
  contentType?: string;
  fields: AuthField[];
  operation: OpenApiOperation;
  schema?: OpenApiSchema;
}

export interface AuthContract {
  login: DiscoveredOperation | null;
  register: DiscoveredOperation | null;
  currentUser: DiscoveredOperation | null;
}
