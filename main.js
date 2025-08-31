// === SISTEMA OPTIMIZADO DE DELICIAS DULCES ===
// Versión optimizada para mejor rendimiento y funcionalidad completa

document.addEventListener('DOMContentLoaded', function() {
  'use strict';

  // === CONFIGURACIÓN GLOBAL ===
  const CONFIG = {
    whatsappNumber: '1234567890',
    saludo: '¡Hola! Soy Cliente Delicias Dulces, me gustaría hacer el siguiente pedido:',
    instruccion: '¿Me puedes confirmar el total y la fecha de entrega?'
  };

  // === CACHE DE ELEMENTOS DOM ===
  const DOM = {
    cart: document.getElementById('cart-float'),
    cartCount: document.getElementById('cart-count'),
    cartModal: document.getElementById('cart-modal'),
    cartItemsList: document.getElementById('cart-items-list'),
    productModal: document.getElementById('product-modal'),
    modalAddCartBtn: document.getElementById('modal-add-cart-btn'),
    modalCartCount: document.getElementById('modal-cart-count'),
    loadingScreen: document.getElementById('loading-screen'),
    scrollBtn: document.getElementById('scrollToTop')
  };

  // === ESTADO GLOBAL ===
  const STATE = {
    cart: [],
    currentProduct: null
  };

  // === FUNCIONES UTILITARIAS ===
  const Utils = {
    debounce: (func, wait) => {
      let timeout;
      return function executedFunction(...args) {
        const later = () => {
          clearTimeout(timeout);
          func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    },

    throttle: (func, limit) => {
      let inThrottle;
      return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
          func.apply(context, args);
          inThrottle = true;
          setTimeout(() => inThrottle = false, limit);
        }
      };
    },

    // Verificar compatibilidad del navegador
    isFirefox: () => navigator.userAgent.toLowerCase().indexOf('firefox') > -1,
    
    // Función para forzar reflow en Firefox
    forceReflow: (element) => {
      if (Utils.isFirefox()) {
        // Firefox necesita un reflow forzado para algunas animaciones
        void element.offsetHeight;
        void element.offsetWidth;
      }
    },

    // Función para aplicar estilos de manera compatible
    applyStyles: (element, styles) => {
      if (Utils.isFirefox()) {
        // En Firefox, aplicar estilos uno por uno para mejor compatibilidad
        Object.keys(styles).forEach(property => {
          element.style[property] = styles[property];
        });
      } else {
        // En otros navegadores, usar Object.assign
        Object.assign(element.style, styles);
      }
    }
  };

  // === SISTEMA DE CARRITO ===
  const Cart = {
    add: function(product, price, btn) {
      const found = STATE.cart.find(item => item.name === product && item.price === price);
      if (found) {
        found.qty += 1;
      } else {
        STATE.cart.push({ name: product, qty: 1, price });
      }
      this.updateUI();
      this.showFeedback(btn);
      this.pulseFloat();
    },

    remove: function(index) {
      STATE.cart.splice(index, 1);
      this.updateUI();
    },

    updateQty: function(index, action) {
      if (action === 'plus') {
        STATE.cart[index].qty += 1;
      } else if (action === 'minus' && STATE.cart[index].qty > 1) {
        STATE.cart[index].qty -= 1;
      }
      this.updateUI();
    },

    updateUI: function() {
      const total = STATE.cart.reduce((sum, item) => sum + item.qty, 0);
      DOM.cartCount.textContent = total;
      
      if (total > 0) {
        DOM.cart.classList.add('cart-has-items');
      } else {
        DOM.cart.classList.remove('cart-has-items');
      }

      // Actualizar contador del modal si está abierto
      if (DOM.productModal.classList.contains('show')) {
        this.updateModalCount();
      }
    },

    showFeedback: function(btn) {
      btn.classList.add('cart-added');
      setTimeout(() => btn.classList.remove('cart-added'), 700);
    },

    pulseFloat: function() {
      DOM.cart.classList.remove('pulse');
      // Usar la función de reflow optimizada para Firefox
      Utils.forceReflow(DOM.cart);
      DOM.cart.classList.add('pulse');
    },

    updateModalCount: function() {
      if (!DOM.modalAddCartBtn || !DOM.modalCartCount) return;
      
      const name = document.getElementById('modal-product-title')?.textContent?.trim();
      const price = parseFloat(document.getElementById('modal-price')?.textContent?.match(/\d+[\.,]?\d*/)?.[0]?.replace(',', '.')) || 0;
      
      const found = STATE.cart.find(item => item.name === name && item.price === price);
      
      if (found && found.qty > 0) {
        DOM.modalCartCount.textContent = found.qty;
        DOM.modalCartCount.style.display = 'inline-block';
      } else {
        DOM.modalCartCount.textContent = '0';
        DOM.modalCartCount.style.display = 'none';
      }
    },

    render: function() {
      DOM.cartItemsList.innerHTML = '';
      
      if (STATE.cart.length === 0) {
        DOM.cartItemsList.innerHTML = '<li style="text-align:center;color:#aaa;">Tu carrito está vacío</li>';
        return;
      }

      STATE.cart.forEach((item, idx) => {
        const li = document.createElement('li');
        li.innerHTML = `
          <span>${item.name} <strong>x${item.qty}</strong> <span style='color:#aaa;font-size:0.98em;'>( $${(item.price*item.qty).toFixed(2)} )</span></span>
          <div style='display:flex;align-items:center;gap:0.3em;'>
            <button class='cart-qty-btn' data-idx='${idx}' data-action='minus' title='Restar'>-</button>
            <button class='cart-qty-btn' data-idx='${idx}' data-action='plus' title='Sumar'>+</button>
            <button class='cart-item-remove' title='Quitar' data-idx='${idx}'><i class='fas fa-trash'></i></button>
          </div>
        `;
        DOM.cartItemsList.appendChild(li);
      });

      this.addCartItemListeners();
      this.renderTotal();
    },

    addCartItemListeners: function() {
      DOM.cartItemsList.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', function() {
          const idx = parseInt(this.getAttribute('data-idx'));
          Cart.remove(idx);
        });
      });

      DOM.cartItemsList.querySelectorAll('.cart-qty-btn').forEach(btn => {
        btn.addEventListener('click', function() {
          const idx = parseInt(this.getAttribute('data-idx'));
          const action = this.getAttribute('data-action');
          Cart.updateQty(idx, action);
        });
      });
    },

    renderTotal: function() {
      let total = STATE.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      let totalDiv = document.getElementById('cart-modal-total');
      
      if (!totalDiv) {
        totalDiv = document.createElement('div');
        totalDiv.id = 'cart-modal-total';
        totalDiv.style = 'width:100%;text-align:right;font-weight:bold;font-size:1.13rem;color:#fda085;margin-top:0.7em;';
        DOM.cartItemsList.parentNode.insertBefore(totalDiv, DOM.cartItemsList.nextSibling);
      }
      
      totalDiv.textContent = STATE.cart.length ? `Total estimado: $${total.toFixed(2)}` : '';
    },

    sendToWhatsApp: function() {
      if (STATE.cart.length === 0) return;
      
      let msg = `${CONFIG.saludo}\n\n`;
      STATE.cart.forEach(item => {
        msg += `- ${item.name} x${item.qty} ($${(item.price*item.qty).toFixed(2)})\n`;
      });
      
      let total = STATE.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      msg += `\nTotal estimado: $${total.toFixed(2)}\n`;
      msg += `\n${CONFIG.instruccion}`;
      
      const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank');
      DOM.cartModal.classList.remove('show');
    }
  };

  // === SISTEMA DE MODALES ===
  const Modal = {
    open: function(productName) {
      const product = productData[productName] || planData[productName];
      if (!product) return;
      
      STATE.currentProduct = productName;
      const isPlan = !!planData[productName];
      
      // Actualizar contenido del modal
      document.getElementById('modal-product-title').textContent = product.title;
      document.getElementById('modal-product-description').innerHTML = this.createScrollIndicator() + product.description;
      document.getElementById('modal-prep-time').textContent = product.prepTime;
      document.getElementById('modal-servings').textContent = product.servings;
      document.getElementById('modal-ingredients').textContent = product.ingredients;
      document.getElementById('modal-price').textContent = product.price;
      document.getElementById('product-video').src = product.video;
      
      // Actualizar botón de compra
      const buyBtn = document.getElementById('modal-buy-btn');
      buyBtn.innerHTML = `<i class="fab fa-whatsapp"></i> ${isPlan ? 'Lo quiero' : 'Comprar Ahora'}`;
      
      // Actualizar botón del carrito
      const addCartBtn = document.getElementById('modal-add-cart-btn');
      addCartBtn.setAttribute('data-product', product.title);
      addCartBtn.setAttribute('data-price', product.price.replace(/[^\d.,]/g, ''));
      
      // Mostrar modal
      DOM.productModal.classList.add('show');
      document.body.style.overflow = 'hidden';
      
      // Actualizar contador del carrito
      Cart.updateModalCount();
    },

    close: function() {
      DOM.productModal.classList.remove('show');
      document.body.style.overflow = '';
      
      const video = document.getElementById('product-video');
      if (video) {
        video.pause();
        video.currentTime = 0;
      }
      
      STATE.currentProduct = null;
    },

    createScrollIndicator: function() {
      return `
        <div style="
          background: linear-gradient(90deg, #fffbe6 0%, #fda08522 100%);
          color: #fda085;
          font-size: 0.98em;
          margin-bottom: 0.6em;
          border-radius: 14px;
          padding: 0.35em 0.7em 0.25em 0.7em;
          text-align: center;
          box-shadow: 0 1px 4px rgba(253,160,133,0.10);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.1em;
        ">
          <span style="font-size:1.3em; animation: bounceDown 1.2s infinite alternate; display:inline-block;">
            <i class='fas fa-arrow-down'></i>
          </span>
          <span style="font-weight:bold; letter-spacing:0.5px; font-size:0.98em;">Desliza para ver más detalles</span>
        </div>
      `;
    }
  };

  // === SISTEMA DE CARRUSELES ===
  const Carousel = {
    init: function() {
      document.querySelectorAll('.carousel-container').forEach(container => {
        const track = container.querySelector('.carousel-track');
  const cards = Array.from(track.children);
        const btnLeft = container.querySelector('.carousel-btn.left');
        const btnRight = container.querySelector('.carousel-btn.right');
        
  let position = 0;
        let cardWidth = cards[0].offsetWidth + 32;
  let visibleCards = Math.floor(track.parentElement.offsetWidth / cardWidth);
  let autoScroll;

        // Duplicar productos para efecto infinito
  if (cards.length < 6) {
    cards.forEach(card => {
      const clone = card.cloneNode(true);
      track.appendChild(clone);
    });
  }

        const moveCarousel = (dir = 1) => {
    position += dir;
    const total = track.children.length;
    if (position < 0) {
      position = total - visibleCards;
    } else if (position > total - visibleCards) {
      position = 0;
    }
    track.style.transform = `translateX(-${position * cardWidth}px)`;
        };

        const updateCardWidth = () => {
          cardWidth = cards[0].offsetWidth + 32;
          visibleCards = Math.floor(track.parentElement.offsetWidth / cardWidth);
        };

        const startAutoScroll = () => {
    autoScroll = setInterval(() => moveCarousel(1), 2500);
        };

        const stopAutoScroll = () => {
    clearInterval(autoScroll);
        };

        // Event listeners
        btnLeft.addEventListener('click', () => moveCarousel(-1));
        btnRight.addEventListener('click', () => moveCarousel(1));
        
  track.addEventListener('mouseenter', stopAutoScroll);
  track.addEventListener('mouseleave', startAutoScroll);
  btnLeft.addEventListener('mouseenter', stopAutoScroll);
  btnRight.addEventListener('mouseenter', stopAutoScroll);
  btnLeft.addEventListener('mouseleave', startAutoScroll);
  btnRight.addEventListener('mouseleave', startAutoScroll);

        // Resize handler optimizado
        const handleResize = Utils.debounce(() => {
    updateCardWidth();
    moveCarousel(0);
        }, 250);

        window.addEventListener('resize', handleResize);

        // Inicializar
  updateCardWidth();
  moveCarousel(0);
  startAutoScroll();
      });
    }
  };

  // === SISTEMA DE ANIMACIONES ===
  const Animation = {
    init: function() {
      // Observer para secciones
      const sectionObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.animationDelay = '0.1s';
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });

      document.querySelectorAll('.section-animate').forEach(section => {
        sectionObserver.observe(section);
      });

      // Observer para tarjetas sociales
      const socialObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.18 });

      document.querySelectorAll('.scroll-animate').forEach(card => {
        socialObserver.observe(card);
      });
    }
  };

  // === SISTEMA DE SCROLL ===
  const Scroll = {
    init: function() {
      const handleScroll = Utils.throttle(() => {
        if (window.scrollY > 300) {
          DOM.scrollBtn.classList.add('show');
        } else {
          DOM.scrollBtn.classList.remove('show');
        }
      }, 100);

      window.addEventListener('scroll', handleScroll);

      DOM.scrollBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  };

  // === SISTEMA DE FORMULARIOS ===
  const Form = {
    init: function() {
const form = document.querySelector('form[action*="formspree.io"]');
      if (!form) return;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        const originalButtonText = submitButton.innerHTML;
        
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
        
        try {
          const formData = new FormData(form);
            const response = await fetch(form.action, {
                method: 'POST',
                body: formData,
            headers: { 'Accept': 'application/json' }
            });
          
            if (response.ok) {
            this.showMessage('¡Mensaje enviado con éxito!', 'success');
            form.reset();
            } else {
            this.showMessage('Hubo un error al enviar tu mensaje.', 'error');
            }
        } catch (error) {
          this.showMessage('Hubo un error al enviar tu mensaje.', 'error');
        } finally {
          submitButton.disabled = false;
          submitButton.innerHTML = originalButtonText;
        }
      });
    },

    showMessage: function(message, type) {
      const messageEl = document.createElement('div');
      messageEl.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 50%;
        transform: translateX(-50%);
        background-color: ${type === 'success' ? '#4CAF50' : '#f44336'};
        color: white;
        padding: 15px 30px;
        border-radius: 50px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: fadeInUp 0.5s ease-out;
      `;
      messageEl.innerHTML = `<i class="fas fa-${type === 'success' ? 'check' : 'times'}-circle"></i> ${message}`;
      
      document.body.appendChild(messageEl);
      
        setTimeout(() => {
        messageEl.style.animation = 'fadeOut 0.5s ease-out';
        setTimeout(() => messageEl.remove(), 500);
        }, 3000);
    }
  };

  // === SISTEMA DE LOADING SCREEN ===
  const Loading = {
    show: function(whatsappUrl, productName) {
      const loadingTitle = DOM.loadingScreen.querySelector('h2');
      const loadingMessage = DOM.loadingScreen.querySelector('p');
      
  if (productName) {
    loadingTitle.textContent = `¡Gracias por elegir ${productName}!`;
    loadingMessage.textContent = `Estamos preparando tu ${productName} con mucho amor...`;
  }
  
      DOM.loadingScreen.classList.add('show');
  
  setTimeout(() => {
    window.open(whatsappUrl, '_blank');
        DOM.loadingScreen.classList.remove('show');
      }, 1000);
    }
  };

  // === SISTEMA DE EVENT LISTENERS ===
  const Events = {
    init: function() {
      // Botones de agregar al carrito (excluyendo el del modal)
      document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        if (btn.id === 'modal-add-cart-btn') return;
        
        btn.addEventListener('click', function(e) {
          e.preventDefault();
          
          const product = this.getAttribute('data-product');
          const price = parseFloat(this.getAttribute('data-price')) || 0;
          
          if (product && price > 0) {
            Cart.add(product, price, this);
          }
        });
      });

      // Botón del modal para agregar al carrito
      if (DOM.modalAddCartBtn) {
        DOM.modalAddCartBtn.addEventListener('click', function(e) {
          e.preventDefault();
          
          const product = this.getAttribute('data-product');
          const price = parseFloat(this.getAttribute('data-price')) || 0;
          
          if (product && price > 0) {
            Cart.add(product, price, this);
          }
        });
      }

      // Botón de compra del modal
      const modalBuyBtn = document.getElementById('modal-buy-btn');
      if (modalBuyBtn) {
        modalBuyBtn.addEventListener('click', function(e) {
          e.preventDefault();
          
          if (STATE.currentProduct) {
            const isPlan = !!planData[STATE.currentProduct];
            const productType = isPlan ? 'plan' : 'producto';
            const personalizedMessage = Events.createWhatsAppMessage(STATE.currentProduct, productType);
            const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${personalizedMessage}`;
            Loading.show(whatsappUrl, STATE.currentProduct);
            Modal.close();
          }
        });
      }

      // Imágenes de productos para abrir modal
      document.querySelectorAll('.product-image-container').forEach(container => {
        container.addEventListener('click', function() {
          const productCard = this.closest('.product-card');
          const titleElement = productCard.querySelector('h3');
          if (titleElement) {
            let productName = '';
            titleElement.childNodes.forEach(node => {
              if (node.nodeType === Node.TEXT_NODE) {
                productName += node.textContent;
              }
            });
            productName = productName.trim();
            Modal.open(productName);
          }
        });
      });

      // Imágenes de planes para abrir modal
      document.querySelectorAll('.plan-image-container').forEach(container => {
        container.addEventListener('click', function() {
          const planCard = this.closest('.plan-card');
          const titleElement = planCard.querySelector('h3');
          if (titleElement) {
            const planName = titleElement.textContent.trim();
            Modal.open(planName);
          }
        });
      });

      // Botones de compra WhatsApp
      document.querySelectorAll('.buy-whatsapp').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      
      const productCard = this.closest('.product-card, .plan-card');
      let productName = '';
      let productType = 'producto';
      
      if (productCard) {
        const titleElement = productCard.querySelector('h3');
        if (titleElement) {
          productName = titleElement.textContent.trim();
          productType = productCard.classList.contains('plan-card') ? 'plan' : 'producto';
        }
      }
      
          const personalizedMessage = Events.createWhatsAppMessage(productName, productType);
          const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${personalizedMessage}`;
      
          Loading.show(whatsappUrl, productName);
    });
  });

      // Carrito flotante
      DOM.cart.addEventListener('click', function(e) {
        e.preventDefault();
        Cart.render();
        DOM.cartModal.classList.add('show');
      });

      // Cerrar modal del carrito
      const cartModalClose = document.getElementById('cart-modal-close');
      if (cartModalClose) {
        cartModalClose.addEventListener('click', () => {
          DOM.cartModal.classList.remove('show');
        });
      }

      // Overlay del modal del carrito
      const cartModalOverlay = DOM.cartModal.querySelector('.cart-modal-overlay');
      if (cartModalOverlay) {
        cartModalOverlay.addEventListener('click', () => {
          DOM.cartModal.classList.remove('show');
        });
      }

      // Enviar pedido por WhatsApp
      const cartModalSend = document.getElementById('cart-modal-send');
      if (cartModalSend) {
        cartModalSend.addEventListener('click', Cart.sendToWhatsApp.bind(Cart));
      }

      // Botón ir al inicio en modal del carrito
      const cartModalHomeBtn = document.getElementById('cart-modal-home-btn');
      if (cartModalHomeBtn) {
        cartModalHomeBtn.addEventListener('click', function() {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (DOM.cartModal.classList.contains('show')) {
            DOM.cartModal.classList.remove('show');
          }
        });
      }

      // Cerrar modal de producto
      const modalClose = document.getElementById('modal-close');
      if (modalClose) {
        modalClose.addEventListener('click', Modal.close.bind(Modal));
      }

      const modalOverlay = document.querySelector('.modal-overlay');
      if (modalOverlay) {
        modalOverlay.addEventListener('click', Modal.close.bind(Modal));
      }

      // Tecla Escape para cerrar modales
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
          if (DOM.productModal.classList.contains('show')) {
            Modal.close();
          }
          if (DOM.cartModal.classList.contains('show')) {
            DOM.cartModal.classList.remove('show');
          }
        }
      });
    },

    createWhatsAppMessage: function(productName, productType = 'producto') {
      const baseMessage = `Hola! 👋 Me interesa comprar ${productType === 'plan' ? 'el' : 'un'} ${productName} de Delicias Dulces. ¿Podrías darme más información sobre precios y disponibilidad? 🍰✨`;
      return encodeURIComponent(baseMessage);
    }
  };

  // === DATOS DE PRODUCTOS Y PLANES ===
const productData = {
  'Cheesecake': {
    title: 'Cheesecake Artesanal',
    description: 'Nuestro cheesecake es una obra maestra de la repostería. Preparado con queso crema premium, huevos frescos y una base de galletas caseras. La textura es suave y cremosa, con un sabor equilibrado que no es demasiado dulce. Perfecto para cualquier ocasión especial.',
    prepTime: '24 horas',
    servings: '8-10 personas',
    ingredients: 'Queso crema, huevos, azúcar, galletas, mantequilla, vainilla',
    price: '$18.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4'
  },
  'Brownie': {
    title: 'Brownie de Chocolate Intenso',
    description: 'Un brownie que te transportará al paraíso del chocolate. Preparado con chocolate negro de alta calidad, mantequilla y huevos frescos. La textura es perfecta: crujiente por fuera y suave por dentro, con trozos de chocolate que se derriten en tu boca.',
    prepTime: '2 horas',
    servings: '6-8 personas',
    ingredients: 'Chocolate negro, mantequilla, huevos, azúcar, harina, nueces',
    price: '$12.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4'
  },
  'Tarta de Frutas': {
    title: 'Tarta de Frutas Frescas',
    description: 'Una tarta colorida y refrescante con las mejores frutas de temporada. La base es una masa quebrada casera, rellena con crema pastelera ligera y decorada con frutas frescas. Cada bocado es una explosión de sabores naturales.',
    prepTime: '4 horas',
    servings: '10-12 personas',
    ingredients: 'Frutas frescas, crema pastelera, masa quebrada, gelatina',
    price: '$22.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_3mb.mp4'
  },
  'Cupcakes': {
    title: 'Cupcakes Decorados',
    description: 'Mini pastelitos individuales decorados con mucho amor y creatividad. Disponibles en diferentes sabores: vainilla, chocolate, fresa y limón. Cada cupcake viene con un frosting casero y decoraciones únicas.',
    prepTime: '3 horas',
    servings: '12 cupcakes',
    ingredients: 'Harina, azúcar, huevos, mantequilla, leche, frosting',
    price: '$15.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_4mb.mp4'
    },
    'Macarons': {
      title: 'Macarons Franceses',
      description: 'Delicados, coloridos y rellenos de sabor. Hechos con harina de almendra y rellenos de crema de mantequilla.',
      prepTime: '5 horas',
      servings: '12 unidades',
      ingredients: 'Harina de almendra, azúcar, claras, colorante, crema de mantequilla',
      price: '$22.99',
      video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_9mb.mp4'
    },
    'Alfajores': {
      title: 'Alfajores Artesanales',
      description: 'Clásicos alfajores rellenos de dulce de leche y cubiertos de chocolate. Perfectos para acompañar el café o regalar.',
      prepTime: '2 horas',
      servings: '10 unidades',
      ingredients: 'Harina, maicena, manteca, azúcar, dulce de leche, chocolate',
      price: '$14.99',
      video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_10mb.mp4'
    },
    'Tiramisú': {
      title: 'Tiramisú Clásico',
      description: 'Postre italiano con capas de bizcocho empapado en café, crema de mascarpone y cacao. Un clásico irresistible.',
      prepTime: '4 horas',
      servings: '8 porciones',
      ingredients: 'Bizcochos, café, mascarpone, huevos, azúcar, cacao',
      price: '$26.99',
      video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_11mb.mp4'
    },
    'Lemon Pie': {
      title: 'Lemon Pie',
      description: 'Base crocante, crema de limón y merengue suave. Refrescante y perfecto para los amantes de los cítricos.',
      prepTime: '3 horas',
      servings: '8-10 porciones',
      ingredients: 'Harina, manteca, azúcar, limón, huevos, merengue',
      price: '$18.99',
      video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_12mb.mp4'
    },
    'Chocotorta': {
      title: 'Chocotorta',
      description: 'Clásico argentino con dulce de leche y galletas de chocolate. Sin horno y con mucho sabor.',
      prepTime: '2 horas',
      servings: '10 porciones',
      ingredients: 'Galletas de chocolate, dulce de leche, queso crema, café',
      price: '$21.99',
      video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_13mb.mp4'
    },
    'Red Velvet': {
      title: 'Red Velvet Cake',
      description: 'Bizcocho rojo aterciopelado con crema de queso. Esponjoso, vistoso y delicioso.',
      prepTime: '4 horas',
      servings: '8-10 porciones',
      ingredients: 'Harina, cacao, azúcar, huevos, colorante rojo, queso crema',
      price: '$23.99',
      video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_14mb.mp4'
    }
  };

const planData = {
  'Plan Cumpleaños': {
    title: 'Plan Cumpleaños Especial',
    description: 'El plan perfecto para celebrar el cumpleaños de tus seres queridos. Incluye 2 tortas decoradas personalmente según tus preferencias y 24 cupcakes con diferentes sabores y decoraciones. Ideal para fiestas de 20-30 personas. Incluye velas y decoraciones adicionales.',
    prepTime: '48 horas',
    servings: '20-30 personas',
    ingredients: '2 tortas + 24 cupcakes + decoraciones',
    price: '$49.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_5mb.mp4'
  },
  'Plan Verano': {
    title: 'Plan Verano Refrescante',
    description: 'Disfruta del verano con nuestros helados artesanales y tartas refrescantes. El plan incluye 3 helados de diferentes sabores (fresa, chocolate y vainilla) más una tarta de frutas frescas. Perfecto para días calurosos y reuniones familiares.',
    prepTime: '6 horas',
    servings: '8-12 personas',
    ingredients: '3 helados artesanales + 1 tarta de frutas',
    price: '$29.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_6mb.mp4'
  },
  'Promoción Semana': {
    title: 'Promoción Semanal - 2x1 en Brownies',
    description: 'Todos los viernes disfruta de nuestra promoción especial: 2x1 en brownies de chocolate. Una oferta imperdible para los amantes del chocolate. Los brownies son frescos, húmedos y con trozos de chocolate. Perfecto para compartir o disfrutar solo.',
    prepTime: '2 horas',
    servings: '2 brownies',
    ingredients: 'Chocolate negro, mantequilla, huevos, azúcar, harina',
    price: '$9.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_7mb.mp4'
  },
  'Plan Café y Dulce': {
    title: 'Plan Café y Dulce',
    description: 'La combinación perfecta: café de especialidad con nuestros pasteles caseros. Incluye 2 cafés gourmet (americano, espresso o cappuccino) y 2 porciones generosas de pastel del día. Ideal para reuniones de trabajo o tardes con amigos.',
    prepTime: '1 hora',
    servings: '2 personas',
    ingredients: '2 cafés + 2 porciones de pastel',
    price: '$14.99',
    video: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_8mb.mp4'
  }
};

  // === INICIALIZACIÓN DE TODOS LOS SISTEMAS ===
  const init = () => {
    Carousel.init();
    Animation.init();
    Scroll.init();
    Form.init();
    Events.init();
    
    // Inicializar contador del carrito
    Cart.updateUI();
  };

  // Inicializar todo cuando el DOM esté listo
  init();
  
  // === INICIALIZACIÓN ESPECÍFICA PARA FIREFOX ===
  if (Utils.isFirefox()) {
    // Aplicar estilos específicos para Firefox después de la carga
    setTimeout(() => {
      // Forzar reflow en todos los botones para asegurar que se muestren correctamente
      document.querySelectorAll('.add-to-cart-btn, .buy-whatsapp, .carousel-btn').forEach(btn => {
        Utils.forceReflow(btn);
      });
      
      // Asegurar que los iconos se muestren correctamente
      document.querySelectorAll('.add-to-cart-btn i, .buy-whatsapp i, .carousel-btn i').forEach(icon => {
        icon.style.display = 'inline-block';
        icon.style.verticalAlign = 'middle';
        icon.style.lineHeight = '1';
      });
      
      console.log('Firefox optimizations applied');
    }, 100);
  }
});

// === ANIMACIONES DE PARTÍCULAS OPTIMIZADAS ===
(function() {
  'use strict';
  
  // Solo ejecutar si el canvas existe
  const canvas = document.getElementById('hero-ballpit');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  let balls = [];
  const count = 18;
  const icons = ['🍰','🧁','🍩','🍪','🍫','🍦','🥧','🍬','🍮','🍯'];

  function resize() {
    const parent = canvas.closest('.hero') || canvas.parentElement;
    w = parent.offsetWidth;
    h = parent.offsetHeight;
    canvas.width = w;
    canvas.height = h;
  }

  function Ball() {
    this.r = 22 + Math.random() * 18;
    this.x = Math.random() * (w - 2*this.r) + this.r;
    this.y = Math.random() * (h - 2*this.r) + this.r;
    this.dx = (Math.random() - 0.5) * 1.2;
    this.dy = (Math.random() - 0.5) * 1.2;
    this.icon = icons[Math.floor(Math.random() * icons.length)];
    this.ang = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * 0.01;
  }

  Ball.prototype.draw = function() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.ang);
    ctx.font = `${this.r}px serif`;
    ctx.globalAlpha = 0.85;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#fffbe6';
    ctx.shadowBlur = 8;
    ctx.fillText(this.icon, 0, 0);
    ctx.restore();
  };

  Ball.prototype.update = function() {
    this.x += this.dx;
    this.y += this.dy;
    this.ang += this.spin;
    if (this.x < this.r || this.x > w - this.r) this.dx *= -1;
    if (this.y < this.r || this.y > h - this.r) this.dy *= -1;
  };

  function animate() {
    ctx.clearRect(0, 0, w, h);
    for (let b of balls) {
      b.update();
      b.draw();
    }
    requestAnimationFrame(animate);
  }

  // Inicializar
  resize();
  balls = Array.from({length: count}, () => new Ball());
  animate();

  // Resize handler optimizado
  const debouncedResize = (function() {
    let timeout;
    return function() {
      clearTimeout(timeout);
      timeout = setTimeout(resize, 100);
    };
  })();

  window.addEventListener('resize', debouncedResize);
})();
