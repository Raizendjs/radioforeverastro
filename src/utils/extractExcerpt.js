// extractExcerpt.js - Función para extraer extractos de HTML
export function extractExcerpt(html, maxLength = 100) {
    if (!html) return '';
    
    // Crear elemento temporal
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    // Obtener texto y limpiar
    let text = tempDiv.textContent || tempDiv.innerText || '';
    text = text.replace(/\s+/g, ' ').trim();
    
    // Acortar si es necesario
    if (text.length > maxLength) {
      text = text.substring(0, maxLength) + '...';
    }
    
    return text;
  }
  
  export function formatDate(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
  }