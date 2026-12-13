export type WorkflowStatus = "selecting" | "retouching" | "delivered";

export interface Album {
  id: string;
  slug: string;
  title: string;
  client_name: string;
  drive_folder_url: string;
  drive_folder_id: string;
  edited_folder_url: string;
  edited_folder_id: string;
  source: "google_drive" | "demo";
  cover_photo_id: string | null;
  max_selections: number | null;
  is_locked: number;
  locked_at: string | null;
  locked_by: "client" | "photographer" | null;
  expires_at: string | null;
  shoot_date: string | null;
  is_public_portfolio: number;
  allow_download: number;
  workflow_status: WorkflowStatus;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AlbumWithStats extends Album {
  photo_count: number;
  edited_count: number;
  hearted_count: number;
  cover_photo: {
    id: string;
    drive_file_id: string;
    direct_url: string | null;
    filename: string;
  } | null;
}

export interface Photo {
  id: string;
  album_id: string;
  drive_file_id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  direct_url: string | null;
  category: "original" | "edited";
  is_hearted: number;
  hearted_at: string | null;
  sort_order: number;
}

export interface AppSettings {
  studio_name: string;
  studio_tagline: string;
  studio_bio: string;
  contact_phone: string;
  contact_zalo: string;
  contact_facebook: string;
  contact_instagram: string;
  has_drive_api_key: boolean;
  drive_api_key_preview: string;
  has_vercel_token: boolean;
  vercel_token_preview: string;
  using_default_password: boolean;
}

export interface PublicStudioProfile {
  studio_name: string;
  studio_tagline: string;
  studio_bio: string;
  contact_phone: string;
  contact_zalo: string;
  contact_facebook: string;
  contact_instagram: string;
}

export type ExportFormat =
  | "lightroom_comma"
  | "lightroom_no_ext"
  | "newline"
  | "windows_or";
