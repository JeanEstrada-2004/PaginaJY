jQuery(document).ready(function ($) {
    "use strict";

    // Inicialización de tabs
    $(function () {
        $("#tabs").tabs();
    });

    // Animación de carga de página
    $("#preloader").animate({
        'opacity': '0'
    }, 1000, function () {
        setTimeout(function () {
            $("#preloader").css("visibility", "hidden").fadeOut();
        }, 50);
    });

    // Cambiar el encabezado y la imagen del logo al hacer scroll
    $(window).scroll(function () {
        var scroll = $(window).scrollTop();
        var box = $('.header-text').height();
        var header = $('header').height();
        var logo = $('#logo'); // Selecciona el logo por ID

        if (scroll >= box - header) {
            $("header").addClass("background-header");
            logo.attr('src', 'img/Fondo/LOGOJY_TRANPARENTE.png'); // Imagen cuando hace scroll
        } else {
            $("header").removeClass("background-header");
            logo.attr('src', 'img/Fondo/LOGOJY_TRANPARENTE.png'); // Imagen cuando está en la parte superior
        }
    });

    if ($('.owl-testimonials').length) {
        $('.owl-testimonials').owlCarousel({
            loop: true,
            nav: false,
            dots: true,
            items: 1,
            margin: 30,
            autoplay: false,
            smartSpeed: 700,
            autoplayTimeout: 6000,
            responsive: {
                0: {
                    items: 1,
                    margin: 0
                },
                460: {
                    items: 1,
                    margin: 0
                },
                576: {
                    items: 2,
                    margin: 20
                },
                992: {
                    items: 2,
                    margin: 30
                }
            }
        });
    }

    $(".Modern-Slider").slick({
        autoplay: true,
        autoplaySpeed: 5000,
        speed: 600,
        slidesToShow: 1,
        slidesToScroll: 1,
        pauseOnHover: false,
        dots: true,
        pauseOnDotsHover: true,
        cssEase: 'linear',
        // fade:true,
        draggable: false,
        prevArrow: '<button class="PrevArrow"></button>',
        nextArrow: '<button class="NextArrow"></button>',
    });


    $(".info_emprice").slick({
        autoplay: true,
        autoplaySpeed: 3000,
        speed: 600,
        slidesToShow: 1,
        slidesToScroll: 1,
        pauseOnHover: true,
        dots: true,
        pauseOnDotsHover: true,
        cssEase: 'linear',
        // fade:true,
        draggable: false,
        prevArrow: '<button class="PrevArrow"></button>',
        nextArrow: '<button class="NextArrow"></button>',
    });


    const cursor = document.querySelector('.custom-cursor');

    document.addEventListener('mousemove', (e) => {
        cursor.style.transform = `translate(${e.clientX - 25}px, ${e.clientY - 25}px)`;
    });


    document.addEventListener('DOMContentLoaded', function() {
        const serviceItems = document.querySelectorAll('.service-item');
    
        const checkVisibility = () => {
            serviceItems.forEach(item => {
                const itemTop = item.getBoundingClientRect().top;
                const itemBottom = item.getBoundingClientRect().bottom;
    
                // Si el elemento está en la vista
                if (itemTop < window.innerHeight && itemBottom > 0) {
                    item.classList.add('visible');
                }
            });
        };
    
        // Ejecutar al cargar la página y al hacer scroll
        window.addEventListener('scroll', checkVisibility);
        checkVisibility(); // Verificar visibilidad al cargar la página
    });
    
});



/* PARA EL BOTÓN DE WHATSAPP */
document.addEventListener("DOMContentLoaded", function () {
    const whatsappButton = document.getElementById("whatsapp-button");
    const whatsappChat = document.getElementById("whatsapp-chat");
    const closeChatButton = document.getElementById("close-chat");
    const whatsappLink = document.getElementById("whatsapp-link");
    
    const phoneNumber = "+5154718200"; // Número SIN el "+"
    const message = encodeURIComponent("Hola, estoy interesado en sus servicios.");

    // Enlace directo sin confirmación
    whatsappLink.href = `https://wa.me/${phoneNumber}?text=${message}`;

    whatsappButton.addEventListener("click", function () {
        whatsappChat.classList.toggle("hidden");
    });

    closeChatButton.addEventListener("click", function () {
        whatsappChat.classList.add("hidden");
    });
});

