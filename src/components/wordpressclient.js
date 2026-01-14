// src/components/wordpress-posts.js
class WordPressPosts {
  constructor(container) {
    this.container = container;
    this.grid = container.querySelector('#wp-posts-grid');
    this.loadMoreBtn = container.querySelector('#wp-load-more-btn');
    
    if (!this.grid || !this.loadMoreBtn) {
      console.warn('No se encontraron elementos necesarios para WordPressPosts');
      return;
    }
    
    this.config = {
      category: container.dataset.category || '',
      offset: parseInt(container.dataset.offset) || 0,
      postsPerLoad: parseInt(container.dataset.postsPerLoad) || 10,
      loadedCount: parseInt(container.dataset.loadedCount) || 0,
      apiBase: 'https://www.radioforever925.com/wp-json/wp/v2'
    };
    
    this.isLoading = false;
    this.allLoaded = false;
    
    this.init();
  }
  
  init() {
    this.loadMoreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      this.loadMorePosts();
    });
    
    this.setupInfiniteScroll();
    
    console.log('✅ WordPressPosts inicializado', this.config.category ? `con categoría: ${this.config.category}` : 'sin categoría');
  }
  
  setupInfiniteScroll() {
    let scrollTimer;
    
    const handleScroll = () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const windowBottom = window.innerHeight + window.scrollY;
        const pageHeight = document.documentElement.scrollHeight - 300;
        
        if (windowBottom >= pageHeight && !this.isLoading && !this.allLoaded) {
          this.loadMorePosts();
        }
      }, 250);
    };
    
    window.addEventListener('scroll', handleScroll);
  }
  
  async loadMorePosts() {
    if (this.isLoading || this.allLoaded) return;
    
    this.isLoading = true;
    this.showLoadingState();
    
    try {
      const nextOffset = this.config.offset + this.config.loadedCount;
      let apiUrl = `${this.config.apiBase}/posts?per_page=${this.config.postsPerLoad}&offset=${nextOffset}&_embed`;
      
      if (this.config.category) {
        apiUrl += `&categories=${this.config.category}`;
      }
      
      const response = await fetch(apiUrl);
      
      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }
      
      const newPosts = await response.json();
      
      if (newPosts.length < this.config.postsPerLoad) {
        this.allLoaded = true;
        this.showNoMorePosts();
      }
      
      if (newPosts.length > 0) {
        this.addPostsToGrid(newPosts);
        this.config.loadedCount += newPosts.length;
      }
      
    } catch (error) {
      console.error('❌ Error cargando posts:', error);
      this.showErrorState();
    } finally {
      this.isLoading = false;
      if (!this.allLoaded) {
        this.hideLoadingState();
      }
    }
  }
  
  addPostsToGrid(posts) {
    const fragment = document.createDocumentFragment();
    
    posts.forEach(post => {
      const postElement = this.createPostElement(post);
      fragment.appendChild(postElement);
    });
    
    this.grid.appendChild(fragment);
  }
  
  createPostElement(post) {
    const article = document.createElement('article');
    article.className = 'wp-post-card bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col h-full';
    
    let imageUrl = '';
    if (post._embedded?.['wp:featuredmedia']?.[0]?.source_url) {
      imageUrl = post._embedded['wp:featuredmedia'][0].source_url;
    }
    
    let excerpt = '';
    if (post.excerpt?.rendered) {
      const cleanText = post.excerpt.rendered.replace(/<[^>]*>/g, ' ');
      excerpt = cleanText.substring(0, 100) + '...';
    }
    
    let dateFormatted = '';
    if (post.date) {
      const d = new Date(post.date);
      dateFormatted = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getFullYear()}`;
    }
    
    const postSlug = post.slug || '';
    
    article.innerHTML = `
      <div 
        class="wp-post-image h-40 bg-gray-100 bg-cover bg-center relative"
        style="${imageUrl ? `background-image: url(${imageUrl})` : ''}"
      >
        ${dateFormatted ? `
          <div class="wp-post-date absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs font-medium px-2 py-1 rounded">
            ${dateFormatted}
          </div>
        ` : ''}
      </div>
      <div class="wp-post-content p-4 flex flex-col flex-grow">
        <h3 class="wp-post-title text-lg font-semibold text-gray-800 mb-2 line-clamp-2">
          ${post.title.rendered || ''}
        </h3>
        <p class="wp-post-excerpt text-gray-600 text-sm mb-4 flex-grow line-clamp-3">
          ${excerpt}
        </p>
        <a 
          href="/news/${postSlug}" 
          class="wp-post-link text-blue-600 hover:text-blue-800 font-medium text-sm hover:underline mt-auto"
        >
          Leer más →
        </a>
      </div>
    `;
    
    return article;
  }
  
  showLoadingState() {
    this.loadMoreBtn.innerHTML = `
      <span class="wp-load-icon animate-spin">⟳</span>
      <span class="wp-load-text">Cargando...</span>
    `;
    this.loadMoreBtn.disabled = true;
    this.loadMoreBtn.classList.add('opacity-70', 'cursor-wait');
    this.loadMoreBtn.classList.remove('hover:bg-blue-50');
  }
  
  hideLoadingState() {
    this.loadMoreBtn.innerHTML = `
      <span class="wp-load-icon">↓</span>
      <span class="wp-load-text">Cargar más posts</span>
    `;
    this.loadMoreBtn.disabled = false;
    this.loadMoreBtn.classList.remove('opacity-70', 'cursor-wait');
    this.loadMoreBtn.classList.add('hover:bg-blue-50');
  }
  
  showNoMorePosts() {
    this.loadMoreBtn.innerHTML = `
      <span class="wp-load-icon">✓</span>
      <span class="wp-load-text">No hay más posts</span>
    `;
    this.loadMoreBtn.disabled = true;
    this.loadMoreBtn.classList.remove('text-blue-600', 'hover:text-blue-800', 'hover:bg-blue-50');
    this.loadMoreBtn.classList.add('text-gray-500', 'cursor-default');
  }
  
  showErrorState() {
    const originalHTML = this.loadMoreBtn.innerHTML;
    
    this.loadMoreBtn.innerHTML = `
      <span class="wp-load-icon text-red-500">✗</span>
      <span class="wp-load-text text-red-500">Error, intenta de nuevo</span>
    `;
    
    setTimeout(() => {
      if (!this.allLoaded) {
        this.loadMoreBtn.innerHTML = originalHTML;
        this.loadMoreBtn.classList.remove('text-red-500');
      }
    }, 3000);
  }
}

function initAllWordPressPosts() {
  const containers = document.querySelectorAll('.wp-posts-container');
  
  containers.forEach(container => {
    try {
      new WordPressPosts(container);
    } catch (error) {
      console.error('Error inicializando WordPressPosts:', error);
    }
  });
  
  if (containers.length > 0) {
    console.log(`✅ Inicializados ${containers.length} componentes WordPressPosts`);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAllWordPressPosts);
} else {
  initAllWordPressPosts();
}

if (typeof window !== 'undefined') {
  window.WordPressPosts = WordPressPosts;
  window.initAllWordPressPosts = initAllWordPressPosts;
}