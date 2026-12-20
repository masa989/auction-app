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
      admins: {
        Row: {
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          user_id: string;
        };
        Update: {
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      announcement_seen: {
        Row: {
          seen_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          seen_at?: string;
          user_id: string;
        };
        Update: {
          seen_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcement_seen_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      announcements: {
        Row: {
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
          pinned: boolean;
          published_at: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          pinned?: boolean;
          published_at?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          pinned?: boolean;
          published_at?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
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
          relisted_to: string | null;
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
          relisted_to?: string | null;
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
          relisted_to?: string | null;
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
          {
            foreignKeyName: "items_relisted_to_fkey";
            columns: ["relisted_to"];
            isOneToOne: false;
            referencedRelation: "items";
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
          transaction_id: string | null;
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
          transaction_id?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          amount?: number | null;
          created_at?: string;
          id?: string;
          item_id?: string;
          read_at?: string | null;
          transaction_id?: string | null;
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
            foreignKeyName: "notifications_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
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
      ratings: {
        Row: {
          comment: string;
          created_at: string;
          id: string;
          ratee_id: string;
          rater_id: string;
          rating: string;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string;
          created_at?: string;
          id?: string;
          ratee_id: string;
          rater_id: string;
          rating: string;
          transaction_id: string;
        };
        Update: {
          comment?: string;
          created_at?: string;
          id?: string;
          ratee_id?: string;
          rater_id?: string;
          rating?: string;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ratings_ratee_id_fkey";
            columns: ["ratee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ratings_rater_id_fkey";
            columns: ["rater_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ratings_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      transaction_messages: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          kind: string;
          sender_id: string | null;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          kind?: string;
          sender_id?: string | null;
          transaction_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          sender_id?: string | null;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transaction_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transaction_messages_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          address_provided_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          buyer_id: string;
          carrier: string | null;
          created_at: string;
          id: string;
          item_id: string;
          received_at: string | null;
          seller_id: string;
          ship_address: string | null;
          ship_name: string | null;
          ship_phone: string | null;
          ship_postal_code: string | null;
          shipped_at: string | null;
          status: string;
          tracking_number: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_provided_at?: string | null;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          buyer_id: string;
          carrier?: string | null;
          created_at?: string;
          id?: string;
          item_id: string;
          received_at?: string | null;
          seller_id: string;
          ship_address?: string | null;
          ship_name?: string | null;
          ship_phone?: string | null;
          ship_postal_code?: string | null;
          shipped_at?: string | null;
          status?: string;
          tracking_number?: string | null;
        };
        Update: {
          address_provided_at?: string | null;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          buyer_id?: string;
          carrier?: string | null;
          created_at?: string;
          id?: string;
          item_id?: string;
          received_at?: string | null;
          seller_id?: string;
          ship_address?: string | null;
          ship_name?: string | null;
          ship_phone?: string | null;
          ship_postal_code?: string | null;
          shipped_at?: string | null;
          status?: string;
          tracking_number?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_cancelled_by_fkey";
            columns: ["cancelled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: true;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      close_ended_items: { Args: Record<PropertyKey, never>; Returns: number };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_announcements_seen: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      unread_announcement_count: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      cancel_transaction: {
        Args: { p_reason: string; p_transaction_id: string };
        Returns: undefined;
      };
      rating_summary: {
        Args: { p_user_id: string };
        Returns: { good: number; normal: number; bad: number }[];
      };
      submit_rating: {
        Args: { p_comment: string; p_rating: string; p_transaction_id: string };
        Returns: undefined;
      };
      mark_received: { Args: { p_transaction_id: string }; Returns: undefined };
      mark_shipped: {
        Args: {
          p_carrier: string;
          p_tracking_number: string;
          p_transaction_id: string;
        };
        Returns: undefined;
      };
      submit_shipping_address: {
        Args: {
          p_address: string;
          p_name: string;
          p_phone: string;
          p_postal_code: string;
          p_transaction_id: string;
        };
        Returns: undefined;
      };
      relist_item: {
        Args: { p_item_id: string; p_minutes: number };
        Returns: string;
      };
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
