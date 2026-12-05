import type { SyncPhotoInput } from "./db";

export interface DemoAlbumPreset {
  title: string;
  client_name: string;
  max_selections: number | null;
  photos: SyncPhotoInput[];
}

export const DEMO_ALBUM_PRESET: DemoAlbumPreset = {
  title: "Pre-Wedding Đà Lạt 26.11.2026",
  client_name: "Minh Anh & Quốc Bảo",
  max_selections: 6,
  photos: [
    {
      drive_file_id: "demo_img_001",
      filename: "IMG_2041.JPG",
      mime_type: "image/jpeg",
      width: 1600,
      height: 1067,
      direct_url:
        "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_002",
      filename: "IMG_2045.JPG",
      mime_type: "image/jpeg",
      width: 1200,
      height: 1600,
      direct_url:
        "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_003",
      filename: "IMG_2052.JPG",
      mime_type: "image/jpeg",
      width: 1600,
      height: 1067,
      direct_url:
        "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_004",
      filename: "IMG_2060.JPG",
      mime_type: "image/jpeg",
      width: 1200,
      height: 1600,
      direct_url:
        "https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_005",
      filename: "IMG_2068.JPG",
      mime_type: "image/jpeg",
      width: 1600,
      height: 1067,
      direct_url:
        "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_006",
      filename: "IMG_2074.JPG",
      mime_type: "image/jpeg",
      width: 1200,
      height: 1600,
      direct_url:
        "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_007",
      filename: "IMG_2081.JPG",
      mime_type: "image/jpeg",
      width: 1600,
      height: 1067,
      direct_url:
        "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_008",
      filename: "IMG_2089.JPG",
      mime_type: "image/jpeg",
      width: 1200,
      height: 1600,
      direct_url:
        "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_009",
      filename: "IMG_2095.JPG",
      mime_type: "image/jpeg",
      width: 1600,
      height: 1067,
      direct_url:
        "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_010",
      filename: "IMG_2103.JPG",
      mime_type: "image/jpeg",
      width: 1200,
      height: 1600,
      direct_url:
        "https://images.unsplash.com/photo-1525772764200-be829a350797?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_011",
      filename: "IMG_2110.JPG",
      mime_type: "image/jpeg",
      width: 1600,
      height: 1067,
      direct_url:
        "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1600&q=85",
    },
    {
      drive_file_id: "demo_img_012",
      filename: "IMG_2118.JPG",
      mime_type: "image/jpeg",
      width: 1200,
      height: 1600,
      direct_url:
        "https://images.unsplash.com/photo-1509927083803-4bd519298ac4?auto=format&fit=crop&w=1600&q=85",
    },
  ],
};
