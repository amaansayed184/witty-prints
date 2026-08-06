import productService from '../../../services/product.service';

/**
 * Searches the products catalog based on a query by querying the backend API.
 * Case-insensitive matching across Name, Festival, Category, Subcategory, Theme, and Tags.
 *
 * @param {string} query - Keyword search term.
 * @returns {Promise<Array<object>>} Matching frontend-formatted products.
 */
export async function searchProducts(query) {
  const trimmedQuery = (query || '').trim().toLowerCase();
  if (trimmedQuery.length < 2) return [];

  try {
    return await productService.searchProducts(trimmedQuery);
  } catch (error) {
    console.error('Failed to execute search products API call', error);
    return [];
  }
}
