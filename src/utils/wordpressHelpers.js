

// URL base de la API
const API_BASE_URL = 'https://www.radioforever925.com/wp-json/wp/v2';

// Cache en memoria con expiración (5 minutos)
const cache = {
  categories: {
    data: null,
    timestamp: 0,
    ttl: 5 * 60 * 1000 // 5 minutos
  },
  articles: new Map(),
  articlesByCategory: new Map()
};

// Función para verificar si el cache está expirado
function isCacheValid(cacheKey, ttl = 5 * 60 * 1000) {
  const now = Date.now();
  const cacheEntry = cache[cacheKey];
  return cacheEntry && (now - cacheEntry.timestamp) < ttl;
}

// Función para hacer fetch con cache
async function fetchWithCache(url, cacheKey, ttl = 5 * 60 * 1000) {
  // Si tenemos cache válido, lo usamos
  if (cache[cacheKey] && isCacheValid(cacheKey, ttl)) {
    console.log(`Usando cache para: ${cacheKey}`);
    return cache[cacheKey].data;
  }

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Actualizar cache
    cache[cacheKey] = {
      data: data,
      timestamp: Date.now(),
      ttl: ttl
    };
    
    return data;
  } catch (error) {
    console.error(`Error en fetchWithCache (${url}):`, error);
    
    // Si hay error pero tenemos cache (aunque expirado), lo usamos como fallback
    if (cache[cacheKey]?.data) {
      console.log(`Usando cache expirado como fallback para: ${cacheKey}`);
      return cache[cacheKey].data;
    }
    
    throw error;
  }
}

// Función para obtener categorías con cache
async function getCategories() {
  const cacheKey = 'categories';
  const url = `${API_BASE_URL}/categories?per_page=100`;
  
  return await fetchWithCache(url, cacheKey, 10 * 60 * 1000); // 10 minutos para categorías
}

// Función para obtener el ID de la categoría (optimizada)
async function getCategoryIdByName(categoryName) {
  try {
    if (!categoryName) return null;
    
    const categories = await getCategories();
    const foundCategory = categories.find(cat => 
      cat.name.toLowerCase() === categoryName.toLowerCase()
    );
    
    return foundCategory ? foundCategory.id : null;
  } catch (error) {
    console.error('Error en getCategoryIdByName:', error);
    return null;
  }
}

// Función para obtener múltiples artículos con cache y prefetch
async function getArticles(category = "", perPage = 5) {
  try {
    const cacheKey = category ? `articles-${category}-${perPage}` : `articles-all-${perPage}`;
    
    // Verificar cache primero
    if (cache.articles.has(cacheKey)) {
      const cached = cache.articles.get(cacheKey);
      if (Date.now() - cached.timestamp < 5 * 60 * 1000) {
        console.log(`Cache hit para: ${cacheKey}`);
        return cached.data;
      }
    }
    
    let url = `${API_BASE_URL}/posts?_embed&per_page=${perPage}&orderby=date&order=desc`;
    
    if (category) {
      const categoryId = await getCategoryIdByName(category);
      if (categoryId) {
        url += `&categories=${categoryId}`;
      }
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error('Error en la respuesta de la API');
    }
    
    const posts = await response.json();
    
    // Actualizar cache
    cache.articles.set(cacheKey, {
      data: Array.isArray(posts) ? posts : [],
      timestamp: Date.now()
    });
    
    return posts;
  } catch (error) {
    console.error('Error en getArticles:', error);
    
    // Intentar usar cache expirado como fallback
    const cacheKey = category ? `articles-${category}-${perPage}` : `articles-all-${perPage}`;
    if (cache.articles.has(cacheKey)) {
      console.log(`Usando cache expirado como fallback para: ${cacheKey}`);
      return cache.articles.get(cacheKey).data;
    }
    
    return [];
  }
}

// Función para obtener artículos con offset (optimizada con prefetch)
async function getArticlesWithOffset(category = "", offset = 0, perPage = 5) {
  try {
    const cacheKey = category ? 
      `articles-offset-${category}-${offset}-${perPage}` : 
      `articles-offset-all-${offset}-${perPage}`;
    
    // Verificar cache
    if (cache.articles.has(cacheKey)) {
      const cached = cache.articles.get(cacheKey);
      if (Date.now() - cached.timestamp < 5 * 60 * 1000) {
        console.log(`Cache hit para offset: ${cacheKey}`);
        return cached.data;
      }
    }
    
    // Usamos una estrategia más inteligente: pedir solo lo necesario
    let baseUrl = `${API_BASE_URL}/posts?_embed&orderby=date&order=desc`;
    
    if (category) {
      const categoryId = await getCategoryIdByName(category);
      if (categoryId) {
        baseUrl += `&categories=${categoryId}`;
      }
    }
    
    // WordPress permite hasta 100 posts por página
    const pageSize = 100;
    const page = Math.floor(offset / pageSize) + 1;
    const startIndex = offset % pageSize;
    
    const url = `${baseUrl}&page=${page}&per_page=${pageSize}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error('Error en la respuesta de la API');
    }
    
    const posts = await response.json();
    
    // Aplicar el offset y limitar
    const slicedPosts = posts.slice(startIndex, startIndex + perPage);
    const result = Array.isArray(slicedPosts) ? slicedPosts : [];
    
    // Actualizar cache
    cache.articles.set(cacheKey, {
      data: result,
      timestamp: Date.now()
    });
    
    return result;
  } catch (error) {
    console.error('Error en getArticlesWithOffset:', error);
    
    // Fallback a cache
    const cacheKey = category ? 
      `articles-offset-${category}-${offset}-${perPage}` : 
      `articles-offset-all-${offset}-${perPage}`;
    
    if (cache.articles.has(cacheKey)) {
      console.log(`Usando cache expirado como fallback para offset: ${cacheKey}`);
      return cache.articles.get(cacheKey).data;
    }
    
    return [];
  }
}

// Función para obtener un artículo por slug (con cache)
async function getArticleBySlug(slug) {
  try {
    const cacheKey = `article-${slug}`;
    
    // Verificar cache
    if (cache.articles.has(cacheKey)) {
      const cached = cache.articles.get(cacheKey);
      if (Date.now() - cached.timestamp < 10 * 60 * 1000) { // 10 minutos para artículos individuales
        return cached.data;
      }
    }
    
    const response = await fetch(`${API_BASE_URL}/posts?slug=${slug}&_embed`);
    
    if (!response.ok) {
      throw new Error('Error al cargar el artículo');
    }
    
    const posts = await response.json();
    const article = posts[0] || null;
    
    // Actualizar cache
    if (article) {
      cache.articles.set(cacheKey, {
        data: article,
        timestamp: Date.now()
      });
    }
    
    return article;
  } catch (error) {
    console.error('Error en getArticleBySlug:', error);
    return null;
  }
}

// Función para formatear la fecha completa (ligera y optimizada)
function formatDate(dateString) {
  try {
    if (!dateString) return 'Fecha no disponible';
    
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      return 'Fecha no disponible';
    }
    
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    
    return date.toLocaleDateString('es-ES', options);
  } catch (error) {
    return 'Fecha no disponible';
  }
}

// Función para precargar datos (mejora la experiencia)
async function preloadData(category = "", perPage = 10) {
  try {
    // Pre-cargar categorías
    await getCategories();
    
    // Pre-cargar artículos
    await getArticles(category, perPage);
    
    return true;
  } catch (error) {
    console.error('Error en preloadData:', error);
    return false;
  }
}

// Exportar funciones
export { 
  getCategoryIdByName, 
  getArticles, 
  getArticlesWithOffset,
  getArticleBySlug, 
  formatDate,
  preloadData,
  getCategories
};