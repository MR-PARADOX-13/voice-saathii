import type { ItemCategory } from '@/components/ItemIcon'

const KEYWORDS: [ItemCategory, RegExp][] = [
  ['grains', /\b(rice|chawal|chaawal|dal|daal|chana|rajma|wheat|gehu)\b/i],
  ['flour', /\b(aata|atta|maida|besan|flour)\b/i],
  ['oil', /\b(tel|oil|ghee|sarson)\b/i],
  ['milk', /\b(doodh|milk|dahi|paneer|curd)\b/i],
  ['biscuits', /\b(biscuit|parle|marie|cookie)\b/i],
  ['soap', /\b(soap|sabun|detergent|surf|powder|shampoo)\b/i],
  ['spices', /\b(masala|mirch|haldi|namak|salt|jeera|spice)\b/i],
  ['tea', /\b(chai|tea|coffee|patti)\b/i],
  ['snacks', /\b(maggi|chips|namkeen|kurkure|snack|noodle)\b/i],
]

export function guessCategory(itemName: string): ItemCategory {
  for (const [category, pattern] of KEYWORDS) {
    if (pattern.test(itemName)) return category
  }
  return 'other'
}
