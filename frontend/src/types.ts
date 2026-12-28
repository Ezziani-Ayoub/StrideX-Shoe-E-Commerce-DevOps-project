export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  image_url: string;
}

export type GenderFilter = 'all' | 'men' | 'women';

export interface Product {
  id: number;
  slug: string;
  name: string;
  brand: string;
  gender: 'men' | 'women' | 'unisex' | string;
  description: string;
  price: number;
  sizes: string;
  color: string;
  stock: number;
  image_url: string;
  rating: number;
  category_id: number;
  category: Category;
}

export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

export interface OrderResponse {
  id: number;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  status: string;
  message: string;
}
