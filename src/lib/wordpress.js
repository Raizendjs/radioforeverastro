const WP_API = 'https://www.radioforever925.com/wp-json/wp/v2';
const MAX_POSTS = 100; // Máximo de posts que quieres obtener
const PER_PAGE = 100; // Máximo permitido por la API de WordPress (puedes probar con 100)

export async function getPosts(totalPosts = MAX_POSTS) {
  try {
    let allPosts = [];
    let page = 1;
    let totalPages = 1;

    // Continuar obteniendo posts hasta alcanzar el total deseado
    while (allPosts.length < totalPosts && page <= totalPages) {
      const res = await fetch(
        `${WP_API}/posts?_embed&per_page=${PER_PAGE}&page=${page}`
      );
      
      if (!res.ok) {
        console.log('WordPress API response not OK');
        break;
      }

      // Obtener el número total de páginas desde los headers
      const totalPagesHeader = res.headers.get('X-WP-TotalPages');
      if (totalPagesHeader) {
        totalPages = parseInt(totalPagesHeader);
      }

      const data = await res.json();
      
      if (!Array.isArray(data) || data.length === 0) {
        break;
      }

      allPosts = [...allPosts, ...data];
      page++;

      // Si no hay más posts, salir del bucle
      if (data.length < PER_PAGE) {
        break;
      }

      // Pequeña pausa para no saturar el servidor (opcional)
      if (page % 3 === 0) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    // Limitar al número exacto de posts solicitados
    return allPosts.slice(0, totalPosts);
  } catch (error) {
    console.error('Error fetching posts:', error);
    return [];
  }
}

export async function getPostBySlug(slug) {
  try {
    const res = await fetch(
      `${WP_API}/posts?_embed&slug=${slug}`
    );
    if (!res.ok) return null;
    
    const posts = await res.json();
    return posts && posts.length > 0 ? posts[0] : null;
  } catch (error) {
    console.error('Error fetching post by slug:', error);
    return null;
  }
}

export async function getAllSlugs() {
  try {
    // Obtener todos los slugs de los 500 posts
    const posts = await getPosts(MAX_POSTS);
    
    if (!Array.isArray(posts)) return [];
    
    return posts
      .filter(post => post?.slug && typeof post.slug === 'string')
      .map(post => ({ 
        slug: post.slug 
      }));
  } catch (error) {
    console.error('Error getting all slugs:', error);
    return [];
  }
}

// Función adicional para obtener posts por categoría con paginación
export async function getPostsByCategory(categoryId, limit = MAX_POSTS) {
  try {
    let allPosts = [];
    let page = 1;
    
    while (allPosts.length < limit) {
      const res = await fetch(
        `${WP_API}/posts?_embed&categories=${categoryId}&per_page=${PER_PAGE}&page=${page}`
      );
      
      if (!res.ok) break;
      
      const data = await res.json();
      
      if (!Array.isArray(data) || data.length === 0) {
        break;
      }
      
      allPosts = [...allPosts, ...data];
      page++;
      
      if (data.length < PER_PAGE) {
        break;
      }
    }
    
    return allPosts.slice(0, limit);
  } catch (error) {
    console.error('Error fetching posts by category:', error);
    return [];
  }
}