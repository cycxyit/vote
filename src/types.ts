export interface ButtonConfig {
  name: string;
  color: string;
}

export interface Settings {
  id: string;
  title: string;
  buttons: ButtonConfig[];
  last_reset_at: string;
  is_active: boolean;
  start_time: string | null;
  end_time: string | null;
}

export interface Vote {
  id: number;
  button_name: string;
  created_at: string;
}
