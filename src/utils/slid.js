class AccordionSlider {
    constructor() {
        this.slides = document.querySelectorAll(".slide");
        this.prevBtn = document.querySelector(".nav-prev");
        this.nextBtn = document.querySelector(".nav-next");
        this.slideCounter = document.querySelector(".slide-counter");
        this.currentIndex = 0;
        this.totalSlides = this.slides.length;
        this.isAnimating = false;
        this.animationDelay = 800;

        this.init();
    }

    init() {
        // Activar el primer slide
        this.slides[0].classList.add("active");
        this.updateCounter();

        // Event listeners para clicks en slides
        this.slides.forEach((slide, index) => {
            slide.addEventListener("click", () => this.setActiveSlide(index));
            
            // Add button functionality
            const addBtn = slide.querySelector(".add-button");
            addBtn.addEventListener("click", (e) => {
                e.stopPropagation();    
                this.handleAddClick(index);
            });
        });

        // Event listeners para flechas de navegación
        this.prevBtn.addEventListener("click", () => this.previousSlide());
        this.nextBtn.addEventListener("click", () => this.nextSlide());

        // Navegación con teclado
        document.addEventListener("keydown", (e) => {
            if (e.key === "ArrowLeft") this.previousSlide();
            if (e.key === "ArrowRight") this.nextSlide();
            if (e.key === "Escape") this.deactivateAll();
        });

        // Navegación táctil para móviles
        this.setupTouchEvents();
    }

    setActiveSlide(index) {
        if (this.isAnimating || this.currentIndex === index) return;
        
        this.isAnimating = true;
        this.currentIndex = index;
        
        // Remover clase active de todos los slides
        this.slides.forEach(slide => {
            slide.classList.remove("active");
        });
        
        // Agregar clase active al slide seleccionado
        this.slides[index].classList.add("active");
        this.updateCounter();
        
        // Resetear flag de animación después del delay
        setTimeout(() => {
            this.isAnimating = false;
        }, this.animationDelay);
    }

    nextSlide() {
        if (this.isAnimating) return;
        
        const nextIndex = (this.currentIndex + 1) % this.totalSlides;
        this.setActiveSlide(nextIndex);
    }

    previousSlide() {
        if (this.isAnimating) return;
        
        const prevIndex = (this.currentIndex - 1 + this.totalSlides) % this.totalSlides;
        this.setActiveSlide(prevIndex);
    }

    deactivateAll() {
        this.slides.forEach(slide => {
            slide.classList.remove("active");
        });
        this.currentIndex = -1;
        this.updateCounter();
    }

    updateCounter() {
        if (this.currentIndex >= 0) {
            this.slideCounter.textContent = `${this.currentIndex + 1}/${this.totalSlides}`;
        } else {
            this.slideCounter.textContent = `-/${this.totalSlides}`;
        }
    }

    handleAddClick(index) {
        const carName = this.slides[index].querySelector(".car-name").textContent;
        alert(`✓ ${carName} added to favorites!`);
        
        // Animación de confirmación
        const addBtn = this.slides[index].querySelector(".add-button");
        addBtn.style.background = "#9fff6b";
        addBtn.style.transform = "scale(1.2)";
        
        setTimeout(() => {
            addBtn.style.background = "";
            addBtn.style.transform = "";
        }, 500);
    }

    setupTouchEvents() {
        let touchStartX = 0;
        let touchEndX = 0;
        
        this.slides.forEach(slide => {
            slide.addEventListener('touchstart', (e) => {
                touchStartX = e.changedTouches[0].screenX;
            }, {passive: true});
            
            slide.addEventListener('touchend', (e) => {
                touchEndX = e.changedTouches[0].screenX;
                this.handleSwipe(touchStartX, touchEndX);
            }, {passive: true});
        });
    }

    handleSwipe(startX, endX) {
        const swipeThreshold = 50;
        const diff = startX - endX;
        
        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0) {
                // Swipe izquierda - siguiente
                this.nextSlide();
            } else {
                // Swipe derecha - anterior
                this.previousSlide();
            }
        }
    }
}

// Inicializar el slider cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
    new AccordionSlider();
    
    // Auto-rotate opcional (comentar si no se desea)
    // setInterval(() => {
    //     const slider = document.querySelector('.accordion-slider');
    //     if (slider && !slider.matches(':hover')) {
    //         const nextBtn = document.querySelector('.nav-next');
    //         if (nextBtn) nextBtn.click();
    //     }
    // }, 5000);
});