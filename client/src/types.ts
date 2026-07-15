export interface Dims {
  w?: number
  wMax?: number
  d?: number
  h?: number
  raw?: string
}

export interface Product {
  id: string
  source: 'IKEA API' | 'Google Shopping'
  retailer: string
  name: string
  description: string
  price: number
  currency: string
  url: string
  image: string
  contextImage: string | null
  rating: number | null
  ratingCount: number | null
  dims: Dims | null
  dimsSource: string | null
  materials: string[]
  colors: string[]
  styles: string[]
  delivery?: string | null
}

export interface SearchResponse {
  query: string
  live: boolean
  fetchedAt?: number
  tookMs: number
  sources: Record<string, number>
  errors?: string[]
  results: Product[]
}

export interface ApiStatus {
  providers: {
    ikea: { enabled: boolean; live: boolean }
    googleShopping: { enabled: boolean; live: boolean }
  }
  llm: { enabled: boolean; model: string | null }
}

export interface Filters {
  sources: string[] // 'ikea' | 'google'
  category: string
  keywords: string
  styles: string[]
  materials: string[]
  colors: string[]
  priceMin: string
  priceMax: string
  widthMin: string
  widthMax: string
}

export const CATEGORIES = [
  'Dining tables',
  'Dining chairs',
  'Sofas',
  'Armchairs',
  'Coffee tables',
  'Sideboards',
  'Floor lamps',
  'Pendant lights',
  'Curtains',
  'Rugs',
] as const

export const CATEGORY_QUERY: Record<string, string> = {
  'Dining tables': 'dining table',
  'Dining chairs': 'dining chair',
  Sofas: 'sofa',
  Armchairs: 'armchair',
  'Coffee tables': 'coffee table',
  Sideboards: 'sideboard',
  'Floor lamps': 'floor lamp',
  'Pendant lights': 'pendant light',
  Curtains: 'curtains',
  Rugs: 'area rug',
}

export const STYLE_OPTIONS = [
  'mid-century',
  'scandinavian',
  'modern',
  'minimalist',
  'industrial',
  'farmhouse',
  'traditional',
  'bohemian',
]

export const MATERIAL_OPTIONS = [
  'oak',
  'walnut',
  'ash',
  'pine',
  'rattan',
  'bamboo',
  'metal',
  'glass',
  'marble',
  'leather',
  'velvet',
  'linen',
]

export const COLOR_OPTIONS = [
  'white',
  'black',
  'natural',
  'beige',
  'gray',
  'brown',
  'green',
  'blue',
]
