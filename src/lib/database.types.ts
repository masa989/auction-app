// Supabase の public スキーマから生成した型です。
// テーブルを変更したら、Claude に「型を再生成して」と伝えてください。

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      bids: {
        Row: {
          amount: number;
          bidder_id: string;
          created_at: string;
          id: string;
          item_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          bidder_id: string;
          created_at?: string;
          id?: string;
          item_id: string;
        };
        Update: {
          amount?: number;
          bidder_id?: string;
          created_at?: string;
          id?: string;
          item_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bids_bidder_id_fkey";
            columns: ["bidder_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bids_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
        };
        Update: {
          id?: never;
          name?: string;
        };
        Relationships: [];
      };
      item_images: {
        Row: {
          created_at: string;
          id: string;
          item_id: string;
          path: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          item_id: string;
          path: string;
          position?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          item_id?: string;
          path?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "item_images_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      items: {
        Row: {
          bid_count: number;
          bid_increment: number;
          category_id: number | null;
          created_at: string;
          current_price: number;
          description: string;
          end_at: string;
          highest_bidder_id: string | null;
          id: string;
          seller_id: string;
          start_price: number;
          status: string;
          title: string;
          winner_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          bid_count?: number;
          bid_increment?: number;
          category_id?: number | null;
          created_at?: string;
          current_price: number;
          description?: string;
          end_at: string;
          highest_bidder_id?: string | null;
          id?: string;
          seller_id: string;
          start_price: number;
          status?: string;
          title: string;
          winner_id?: string | null;
        };
        Update: {
          bid_count?: number;
          bid_increment?: number;
          category_id?: number | null;
          created_at?: string;
          current_price?: number;
          description?: string;
          end_at?: string;
          highest_bidder_id?: string | null;
          id?: string;
          seller_id?: string;
          start_price?: number;
          status?: string;
          title?: string;
          winner_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "items_highest_bidder_id_fkey";
            columns: ["highest_bidder_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "items_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "items_winner_id_fkey";
            columns: ["winner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          amount: number | null;
          created_at: string;
          id: string;
          item_id: string;
          read_at: string | null;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number | null;
          created_at?: string;
          id?: string;
          item_id: string;
          read_at?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          amount?: number | null;
          created_at?: string;
          id?: string;
          item_id?: string;
          read_at?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      close_ended_items: { Args: Record<PropertyKey, never>; Returns: number };
      server_now: { Args: Record<PropertyKey, never>; Returns: string };
      place_bid: {
        Args: { p_amount: number; p_item_id: string };
        Returns: {
          bid_count: number;
          bid_increment: number;
          category_id: number | null;
          created_at: string;
          current_price: number;
          description: string;
          end_at: string;
          highest_bidder_id: string | null;
          id: string;
          seller_id: string;
          start_price: number;
          status: string;
          title: string;
          winner_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "items";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

// よく使う型の短縮形
type PublicTables = Database["public"]["Tables"];

export type Profile = PublicTables["profiles"]["Row"];
export type Category = PublicTables["categories"]["Row"];
export type Item = PublicTables["items"]["Row"];
export type ItemImage = PublicTables["item_images"]["Row"];
export type Bid = PublicTables["bids"]["Row"];
